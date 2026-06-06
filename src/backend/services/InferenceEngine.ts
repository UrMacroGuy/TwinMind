import type { Memory, Project, TwinProfile, Insight } from '../../shared/types'
import type { MemoryRepository } from '../repositories/MemoryRepository'
import type { TwinRepository } from '../repositories/TwinRepository'
import type { ProjectRepository } from '../repositories/ProjectRepository'
import { EmbeddingService } from './EmbeddingService'
import { PersonalityEngine } from './PersonalityEngine'
import { BlindSpotDetector } from './BlindSpotDetector'
import { EvidenceLinker } from './EvidenceLinker'
import { AIAnalyzer } from './AIAnalyzer'
import { MIN_MEMORIES_FOR_INFERENCE } from '../../shared/constants'
import { v4 as uuid } from 'uuid'

export class InferenceEngine {
  private embedder: EmbeddingService
  private personality: PersonalityEngine
  private blindSpots: BlindSpotDetector
  private evidenceLinker: EvidenceLinker
  private rebuildTimer: ReturnType<typeof setTimeout> | null = null
  private aiAnalyzer: AIAnalyzer | null = null

  constructor(
    private memRepo: MemoryRepository,
    private twinRepo: TwinRepository,
    private projectRepo: ProjectRepository,
    aiAnalyzer?: AIAnalyzer
  ) {
    this.embedder = new EmbeddingService()
    this.personality = new PersonalityEngine()
    this.evidenceLinker = new EvidenceLinker()
    this.blindSpots = new BlindSpotDetector(this.evidenceLinker)
    if (aiAnalyzer) this.aiAnalyzer = aiAnalyzer
  }

  /** Called by the main process after reading the API key from safeStorage. */
  setAIAnalyzer(analyzer: AIAnalyzer): void {
    this.aiAnalyzer = analyzer
  }

  get embeddingService(): EmbeddingService {
    return this.embedder
  }

  scheduleRecompute(): void {
    if (this.rebuildTimer) clearTimeout(this.rebuildTimer)
    this.rebuildTimer = setTimeout(() => this.recompute(), 2000)
  }

  async recompute(): Promise<TwinProfile> {
    const memories = this.memRepo.findAll()
    const projects = this.projectRepo.findAll()

    // Rebuild embedding index
    this.embedder.buildFromMemories(memories)

    // Update embeddings for memories that don't have them
    const noEmbedding = memories.filter(m => !m.embedding || m.embedding.length === 0)
    noEmbedding.forEach(m => {
      const emb = this.embedder.embed(m.content)
      if (emb.length > 0) this.memRepo.updateEmbedding(m.id, emb)
    })

    if (memories.length < MIN_MEMORIES_FOR_INFERENCE) {
      return this.twinRepo.get()
    }

    const traits = this.personality.analyzeTraits(memories)
    const motivationDrivers = this.personality.inferMotivationDrivers(memories)
    const detectedBlindSpots = this.blindSpots.detectBlindSpots(memories, projects)
    const behaviorPatterns = this.blindSpots.extractBehaviorPatterns(memories, projects)

    const growthScore = this.calculateGrowthScore(memories, traits)
    const confidence = this.calculateOverallConfidence(memories, traits, motivationDrivers)

    // Calculate how many unique memories actually contributed to the profile
    const usedMemoryIds = new Set<string>()
    Object.values(traits).forEach(trait => {
      trait.topEvidenceIds.forEach((id: string) => usedMemoryIds.add(id))
    })
    motivationDrivers.forEach(driver => {
      driver.evidenceIds.forEach(id => usedMemoryIds.add(id))
    })
    detectedBlindSpots.forEach(spot => {
      spot.evidenceIds.forEach(id => usedMemoryIds.add(id))
    })

    // AI-enrich blind spot descriptions if available (async, best-effort)
    let finalBlindSpots = detectedBlindSpots
    if (this.aiAnalyzer?.isConfigured() && detectedBlindSpots.length > 0) {
      try {
        finalBlindSpots = await this.aiAnalyzer.enrichBlindSpots(detectedBlindSpots, memories)
      } catch {
        // Keep statistical descriptions — no crash
      }
    }

    const profile = this.twinRepo.save({
      personalityTraits: traits,
      behaviorPatterns,
      motivationDrivers,
      blindSpots: finalBlindSpots,
      growthScore,
      evidenceCount: usedMemoryIds.size, // Count only memories actually used in inference
      confidence,
      updatedAt: Date.now()
    })

    return profile
  }

  /** AI-powered insights with statistical fallback. Always call the async version from handlers. */
  async generateInsightsAsync(profile: TwinProfile, memories: Memory[]): Promise<Insight[]> {
    if (this.aiAnalyzer?.isConfigured()) {
      try {
        return await this.aiAnalyzer.generateInsights(profile, memories)
      } catch (err) {
        console.warn('[InferenceEngine] AI insights failed, falling back to template:', err)
      }
    }
    return this.generateInsights(profile, memories)
  }

  /**
   * Compute template insights then enrich the top 3 by confidence with NVIDIA AI.
   * Falls back to template-only results if NVIDIA fails.
   */
  async computeInsights(profile: TwinProfile, memories: Memory[]): Promise<Insight[]> {
    const base = this.generateInsights(profile, memories)
    return this.enrichInsightsWithAI(base, memories, profile)
  }

  /**
   * Generate AI insights from scratch and return them.
   * Falls back to the pre-computed template insights if AI is unavailable or fails.
   */
  async enrichInsightsWithAI(insights: Insight[], memories: Memory[], profile: TwinProfile): Promise<Insight[]> {
    if (!this.aiAnalyzer?.isConfigured()) return insights
    try {
      return await this.aiAnalyzer.generateInsights(profile, memories)
    } catch (err) {
      console.warn('[InferenceEngine] AI insight generation failed, keeping local insights:', err)
      return insights
    }
  }

  generateInsights(profile: TwinProfile, memories: Memory[]): Insight[] {
    const insights: Insight[] = []
    const now = Date.now()
    const recent7d = memories.filter(m => m.createdAt > now - 7 * 24 * 60 * 60 * 1000)
    const recent30d = memories.filter(m => m.createdAt > now - 30 * 24 * 60 * 60 * 1000)

    // 1. Clearest personality signal with a real memory quote
    const traits = profile.personalityTraits
    const traitEntries = Object.entries(traits) as Array<[string, typeof traits.analyticalVsImpulsive]>
    const highConfidenceTraits = traitEntries
      .filter(([, t]) => t.confidence > 0.35)
      .sort((a, b) => b[1].confidence - a[1].confidence)

    if (highConfidenceTraits.length > 0) {
      const [key, trait] = highConfidenceTraits[0]
      const evidenceMems = memories.filter(m => trait.topEvidenceIds.includes(m.id)).slice(0, 2)
      const quote = evidenceMems.length > 0
        ? ` From your own entries: "${evidenceMems[0].content}"`
        : ''
      insights.push({
        id: uuid(),
        title: 'Your Clearest Signal',
        body: this.traitInsightBody(key, trait.value) + quote,
        type: 'strength',
        confidence: trait.confidence,
        evidenceIds: trait.topEvidenceIds,
        createdAt: now
      })
    }

    // 2. Intention vs Execution gap — concrete ratios from real data
    const goalMems = memories.filter(m => m.type === 'goal')
    // BUG FIX: previously counted ALL reflection/habit memories as "completions",
    // massively inflating the execution ratio. Now only count memories whose content
    // explicitly signals a completed outcome.
    const completionMems = memories.filter(m =>
      /\b(complet|finish|finished|shipped|done|achieved|accomplished|launched|closed|resolved|delivered)\b/i.test(m.content)
    )
    if (goalMems.length >= 2) {
      const ratio = completionMems.length / Math.max(goalMems.length, 1)
      let body: string
      if (ratio > 1.2) {
        body = `You've logged ${goalMems.length} goals and ${completionMems.length} completion or reflection entries — a strong execution ratio. You're not just setting intentions; you're closing the loop.`
      } else if (ratio > 0.6) {
        const gap = Math.round((1 - Math.min(ratio, 1)) * 100)
        body = `${goalMems.length} goals logged, ${completionMems.length} execution signals tracked — a ${gap}% gap between intention and follow-through. Not alarming, but there's a lever here worth pulling.`
      } else {
        const topGoal = goalMems[goalMems.length - 1]
        body = `${goalMems.length} goals, ${completionMems.length} completions — a ${Math.round(ratio * 100)}% execution rate. Your most recent unresolved intention: "${topGoal.content}". This is your most actionable growth lever right now.`
      }
      // Confidence based on: sample size, execution ratio clarity, recency of goals
      const goalRecency = goalMems.filter(m => m.createdAt > now - 60 * 24 * 60 * 60 * 1000).length
      const executionClarity = Math.abs(ratio - (ratio > 1.2 ? 1.5 : ratio > 0.6 ? 0.8 : 0.3)) // How clear is the pattern?
      const intentionExecutionConfidence = Math.min(
        0.25 + (goalMems.length / 20) * 0.25 + (Math.max(goalRecency, 1) / 5) * 0.15 + (1 - executionClarity) * 0.10,
        0.78
      )
      insights.push({
        id: uuid(),
        title: 'Intention vs Execution',
        body,
        type: 'pattern',
        confidence: intentionExecutionConfidence,
        evidenceIds: [...goalMems.slice(0, 3).map(m => m.id), ...completionMems.slice(0, 2).map(m => m.id)],
        createdAt: now
      })
    }

    // 3. Core motivation with a real quote from evidence
    if (profile.motivationDrivers.length > 0) {
      const top = profile.motivationDrivers[0]
      const evidenceMem = memories.find(m => top.evidenceIds.includes(m.id))
      const quote = evidenceMem
        ? ` Your own words confirm this: "${evidenceMem.content}"`
        : ''
      insights.push({
        id: uuid(),
        title: 'What Actually Drives You',
        body: `"${top.label}" is your strongest motivational signal — present across ${top.evidenceIds.length} memories at ${Math.round(top.strength * 100)}% intensity. ${top.description}${quote}`,
        type: 'strength',
        confidence: top.strength,
        evidenceIds: top.evidenceIds.slice(0, 5),
        createdAt: now
      })
    }

    // 4. Growth trajectory — first-half vs second-half importance delta
    if (memories.length >= 10) {
      const sorted = [...memories].sort((a, b) => a.createdAt - b.createdAt)
      const mid = Math.floor(sorted.length / 2)
      const firstHalf = sorted.slice(0, mid)
      const secondHalf = sorted.slice(mid)
      const firstAvg = firstHalf.reduce((s, m) => s + m.importance, 0) / firstHalf.length
      const secondAvg = secondHalf.reduce((s, m) => s + m.importance, 0) / secondHalf.length
      const delta = secondAvg - firstAvg

      let body: string
      if (delta > 0.12) {
        body = `Entry importance has risen by ${Math.round(delta * 100)} points from your earlier period to now — a clear signal of growing intentionality. You're becoming more precise about what actually matters.`
      } else if (delta < -0.1) {
        const topRecent = recent30d.sort((a, b) => b.importance - a.importance)[0]
        body = `Your entries have trended slightly lower in importance recently. It may reflect a quieter chapter, or worth asking: are you under-capturing the weight of what's happening? ${topRecent ? `Highest-signal recent entry: "${topRecent.content}"` : ''}`
      } else {
        body = `Importance scores across ${memories.length} memories are remarkably consistent (±${Math.round(Math.abs(delta) * 100)} variance). Steady signal, steady growth — no dramatic acceleration or stall.`
      }
      // Confidence: clearer delta + more memories + more recent second half = higher confidence
      const deltaClarity = Math.abs(delta) > 0.05 ? 1 : Math.abs(delta) > 0.02 ? 0.7 : 0.4
      const secondHalfRecency = secondHalf.filter(m => m.createdAt > now - 30 * 24 * 60 * 60 * 1000).length / Math.max(secondHalf.length, 1)
      const growthTrajectoryConfidence = Math.min(
        0.25 + (memories.length / 100) * 0.25 + deltaClarity * 0.25 + secondHalfRecency * 0.15,
        0.72
      )
      insights.push({
        id: uuid(),
        title: 'Growth Trajectory',
        body,
        type: 'growth',
        confidence: growthTrajectoryConfidence,
        evidenceIds: [...firstHalf.slice(0, 2).map(m => m.id), ...secondHalf.slice(-2).map(m => m.id)],
        createdAt: now
      })
    }

    // 5. Top blind spot with a specific memory quote and a concrete remedy
    if (profile.blindSpots.length > 0) {
      const top = profile.blindSpots[0]
      const evidenceMem = memories.find(m => top.evidenceIds.includes(m.id))
      const quote = evidenceMem ? ` Your entries surface this directly: "${evidenceMem.content}"` : ''
      const remedy = this.blindSpotRemedy(top.type)
      insights.push({
        id: uuid(),
        title: `Blind Spot: ${top.title}`,
        body: `${top.description}${quote} ${remedy}`,
        type: 'risk',
        confidence: top.severity,
        evidenceIds: top.evidenceIds.slice(0, 5),
        createdAt: now
      })
    }

    // 6. This week's signal — 7-day or 30-day synthesis with the highest-weight recent memory
    const windowMems = recent7d.length >= 2 ? recent7d : recent30d.length >= 2 ? recent30d : []
    const windowLabel = recent7d.length >= 2 ? 'This week' : 'This month'
    if (windowMems.length >= 2) {
      const avgEmotion = windowMems.reduce((s, m) => s + m.emotionScore, 0) / windowMems.length
      const avgImp = windowMems.reduce((s, m) => s + m.importance, 0) / windowMems.length
      const topMem = [...windowMems].sort((a, b) => b.importance - a.importance)[0]

      const emotionLabel =
        avgEmotion > 0.3  ? 'emotionally elevated — forward-moving energy' :
        avgEmotion > 0.05 ? 'balanced and grounded' :
        avgEmotion > -0.25 ? 'slightly subdued — possible friction or low energy' :
                             'under notable pressure or stress'
      const impLabel = avgImp > 0.65 ? 'high-signal' : avgImp > 0.4 ? 'moderate-signal' : 'lower-stakes'

      // Confidence: more window entries + consistent emotion/importance + recent data = higher confidence
      const emotionConsistency = 1 - Math.abs(avgEmotion) // Extreme values = less confidence in pattern
      const importanceConsistency = Math.abs(avgImp - 0.5) > 0.25 ? 1 : 0.7 // Clear signal vs muddled
      const windowSignalConfidence = Math.min(
        0.25 + (windowMems.length / 10) * 0.25 + emotionConsistency * 0.20 + importanceConsistency * 0.15,
        0.75
      )
      insights.push({
        id: uuid(),
        title: `${windowLabel}'s Signal`,
        body: `${windowMems.length} entries, ${impLabel} on average, ${emotionLabel}. Highest-weight entry: "${topMem.content}"`,
        type: 'growth',
        confidence: windowSignalConfidence,
        evidenceIds: windowMems.map(m => m.id).slice(0, 5),
        createdAt: now
      })
    }

    return insights
  }

  private blindSpotRemedy(type: string): string {
    switch (type) {
      case 'repeated_mistake':    return 'Remedy: Build a personal "failure checklist" from past mistakes — run through it before starting anything new.'
      case 'ignored_pattern':     return 'Remedy: Schedule a monthly 30-min review to spot when you\'re entering a previously recognized trap.'
      case 'self_contradiction':  return 'Remedy: Compare your current active goals against your last 30 days of recorded actions — do they actually match?'
      case 'bias':                return 'Remedy: When a new idea excites you, write down which existing project it would displace before pursuing it.'
      case 'cycle':               return 'Remedy: Track completion milestones explicitly, not just start energy. The pattern breaks when finishing feels as rewarding as starting.'
      default:                    return 'Next step: Bring this pattern directly into a future-self simulation to test whether it holds.'
    }
  }

  private traitInsightBody(traitName: string, value: number): string {
    const descriptions: Record<string, [string, string]> = {
      analyticalVsImpulsive: [
        'You tend toward impulsive decision-making. Fast action is a strength; blind spots emerge when speed overrides analysis.',
        'You lean analytical. Your strength is thorough reasoning; watch for over-analysis leading to inaction.'
      ],
      optimism: [
        'Your evidence suggests cautious optimism or realistic expectations. You may underestimate what\'s possible.',
        'Your entries radiate high optimism. This is powerful fuel — verify it\'s grounded in evidence periodically.'
      ],
      riskTolerance: [
        'You show strong risk-aversion. Safety-seeking protects you but may slow bold moves that require discomfort.',
        'High risk tolerance shows in your entries. Calculated risk is a strength; ensure downside planning matches ambition.'
      ],
      curiosity: [
        'Moderate curiosity detected. You tend to go deep on selected topics rather than exploring broadly.',
        'Strong curiosity is your signature. You explore relentlessly — the challenge is converting exploration to execution.'
      ],
      discipline: [
        'Your patterns suggest discipline is a current challenge area. Short-term flexibility may be costing long-term results.',
        'High discipline shows across your entries. You have strong follow-through on commitments.'
      ]
    }

    const [low, high] = descriptions[traitName] || ['Low trait signal.', 'High trait signal.']
    return value < 0.5 ? low : high
  }

  private calculateGrowthScore(memories: Memory[], traits: TwinProfile['personalityTraits']): number {
    if (memories.length === 0) return 0

    const memoryScore = Math.min(memories.length / 50, 1) * 25
    const disciplineScore = traits.discipline.value * traits.discipline.confidence * 25
    const consistencyScore = traits.consistency.value * traits.consistency.confidence * 25
    const reflectionScore = memories.filter(m => m.type === 'reflection').length / Math.max(memories.length, 1) * 25

    return Math.round(memoryScore + disciplineScore + consistencyScore + reflectionScore)
  }

  private calculateOverallConfidence(
    memories: Memory[],
    traits: TwinProfile['personalityTraits'],
    motivationDrivers: TwinProfile['motivationDrivers']
  ): number {
    if (memories.length < MIN_MEMORIES_FOR_INFERENCE) return 0

    const now = Date.now()
    const thirtyDaysAgo = now - 30 * 24 * 60 * 60 * 1000
    const ninetyDaysAgo = now - 90 * 24 * 60 * 60 * 1000

    // ── Factor 1: Trait coverage and strength (25% weight) ──
    const traitValues = Object.values(traits)
    const avgTraitConfidence = traitValues.reduce((a, t) => a + t.confidence, 0) / traitValues.length
    const coveredTraits = traitValues.filter(t => t.evidenceCount > 0).length
    const coverageFactor = (coveredTraits / traitValues.length) // 0.0–1.0
    const traitStrengthFactor = 0.25 * avgTraitConfidence * Math.sqrt(coverageFactor) // Penalize sparse traits

    // ── Factor 2: Data volume and recency (25% weight) ──
    // More memories = higher confidence, but newer memories matter more
    const recentMemories = memories.filter(m => m.createdAt > thirtyDaysAgo)
    const volumeScore = Math.min(memories.length / 100, 1.0) // Cap at 100 memories
    const recencyScore = Math.sqrt(recentMemories.length / Math.max(memories.length, 1)) // 0.0–1.0
    const volumeRecencyFactor = 0.25 * (0.6 * volumeScore + 0.4 * recencyScore)

    // ── Factor 3: Temporal consistency (20% weight) ──
    // Check if emotion/importance patterns are stable vs erratic
    const emotional = memories.map(m => m.emotionScore)
    const importance = memories.map(m => m.importance)
    const emotionVariance = this.calculateVariance(emotional)
    const importanceVariance = this.calculateVariance(importance)
    const avgVariance = (emotionVariance + importanceVariance) / 2
    // Lower variance = higher consistency. Cap at 0.5 (50% variance)
    const consistencyScore = Math.max(0, 1 - (avgVariance / 0.5))
    const consistencyFactor = 0.20 * consistencyScore

    // ── Factor 4: Evidence density and alignment (15% weight) ──
    // How well do motivation drivers align with trait evidence?
    const totalEvidenceIds = new Set<string>()
    traitValues.forEach(t => t.topEvidenceIds.forEach((id: string) => totalEvidenceIds.add(id)))
    motivationDrivers.forEach(d => d.evidenceIds.forEach(id => totalEvidenceIds.add(id)))
    const evidenceDensity = totalEvidenceIds.size / memories.length // How much of corpus is used?
    const alignmentScore = motivationDrivers.length > 0
      ? motivationDrivers.reduce((sum, d) => sum + d.strength, 0) / motivationDrivers.length
      : 0.5
    const densityAlignmentFactor = 0.15 * (0.6 * Math.min(evidenceDensity, 1) + 0.4 * alignmentScore)

    // ── Factor 5: Cross-trait stability (10% weight) ──
    // Check if high-confidence traits reinforce each other or contradict
    const highConfidenceTraits = traitValues.filter(t => t.confidence > 0.5)
    const crossTraitStability = highConfidenceTraits.length > 0 ? highConfidenceTraits.length / traitValues.length : 0.5
    const stabilityFactor = 0.10 * crossTraitStability

    // ── Factor 6: Data quality (5% weight) ──
    // Check for outliers and anomalies
    const emotionMean = emotional.reduce((a, b) => a + b, 0) / emotional.length
    const importanceMean = importance.reduce((a, b) => a + b, 0) / importance.length
    const emotionOutliers = emotional.filter(e => Math.abs(e - emotionMean) > 0.8).length
    const importanceOutliers = importance.filter(i => Math.abs(i - importanceMean) > 0.6).length
    const outlierPenalty = Math.min((emotionOutliers + importanceOutliers) / memories.length, 0.2)
    const qualityFactor = 0.05 * (1 - outlierPenalty)

    // ── Volume ceiling: cap confidence based on absolute data size ──
    // Even with perfect consistency, tiny datasets can't be fully trusted
    const volumeCeiling = Math.min(
      0.35 + 0.60 * (memories.length / (memories.length + 150)), // 40 mem→0.51, 100→0.65, 200→0.74
      0.95
    )

    const rawConfidence = traitStrengthFactor + volumeRecencyFactor + consistencyFactor + densityAlignmentFactor + stabilityFactor + qualityFactor
    return Math.min(rawConfidence, volumeCeiling, 0.95)
  }

  private calculateVariance(values: number[]): number {
    if (values.length === 0) return 0
    const mean = values.reduce((a, b) => a + b, 0) / values.length
    const squaredDiffs = values.map(v => Math.pow(v - mean, 2))
    return Math.sqrt(squaredDiffs.reduce((a, b) => a + b, 0) / values.length)
  }
}
