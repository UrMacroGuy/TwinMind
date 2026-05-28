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
    const confidence = this.calculateOverallConfidence(memories, traits)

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
      evidenceCount: memories.length,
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
   * Enrich the top 3 insights (by confidence) with NVIDIA-generated analysis.
   * Sends full memory content — no truncation.
   */
  async enrichInsightsWithAI(insights: Insight[], memories: Memory[], profile: TwinProfile): Promise<Insight[]> {
    if (!this.aiAnalyzer?.isConfigured()) return insights
    try {
      return await this.aiAnalyzer.refineInsights(insights, memories, profile)
    } catch (err) {
      console.warn('[InferenceEngine] AI insight refinement failed, keeping local insights:', err)
      return insights
    }

    const apiKey = ''

    // Sort by confidence, take top 3 for enrichment
    const sorted = [...insights].sort((a, b) => b.confidence - a.confidence)
    const toEnrich = sorted.slice(0, 3)

    const memMap = new Map(memories.map(m => [m.id, m]))
    const topTraitKey = Object.entries(profile.personalityTraits)
      .sort((a, b) => b[1].confidence - a[1].confidence)[0]?.[0] ?? ''
    const topTraitValue = profile.personalityTraits[topTraitKey as keyof typeof profile.personalityTraits]
    const traitSummary = `${topTraitKey}: ${Math.round((topTraitValue?.value ?? 0) * 100)}% (conf ${Math.round((topTraitValue?.confidence ?? 0) * 100)}%)`

    const enriched = await Promise.all(toEnrich.map(async (insight) => {
      // Get the 3 most relevant memories (full content)
      const evidenceMems = insight.evidenceIds
        .slice(0, 3)
        .map(id => memMap.get(id))
        .filter(Boolean) as Memory[]

      const memSnippets = evidenceMems.length > 0
        ? evidenceMems.map((m, i) => `[${i + 1}] "${m.content}"`).join('\n')
        : memories.slice(0, 3).map((m, i) => `[${i + 1}] "${m.content}"`).join('\n')

      const userMessage = `Insight title: "${insight.title}"
Current body: "${insight.body}"

Top traits: ${traitSummary}
Primary motivation: ${profile.motivationDrivers[0]?.label ?? 'unknown'}

Most relevant memories:
${memSnippets}

Rewrite the insight body to be specific, honest, and actionable. Reference their actual memories above. 2-4 sentences. First person ("You"). No generic advice. Return ONLY the rewritten body text — no quotes, no labels, no extra text.`

      try {
        const enrichedBody = await this._callNvidia(apiKey, userMessage)
        if (enrichedBody && enrichedBody.trim().length > 20) {
          return { ...insight, body: enrichedBody.trim() }
        }
      } catch (err) {
        console.warn(`[InferenceEngine] NVIDIA enrichment failed for "${insight.title}":`, err)
      }
      return insight
    }))

    // Restore original order (by original index in insights array)
    const enrichedMap = new Map(enriched.map(ins => [ins.id, ins]))
    return insights.map(ins => enrichedMap.get(ins.id) ?? ins)
  }

  /** Low-level NVIDIA https caller (no dependency on AIAnalyzer). */
  private _callNvidia(apiKey: string, userMessage: string): Promise<string> {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const https = require('https') as typeof import('https')
    const body = JSON.stringify({
      model: 'meta/llama-3.1-8b-instruct',
      messages: [
        {
          role: 'system',
          content: 'You are analyzing a person\'s digital twin profile. Rewrite this insight to be specific, honest, and actionable. Use first person as if speaking directly to the user. Reference their actual memories. 2-4 sentences. No generic advice.'
        },
        { role: 'user', content: userMessage }
      ],
      max_tokens: 300,
      temperature: 0.65,
      stream: false
    })
    return new Promise((resolve, reject) => {
      const req = https.request({
        hostname: 'integrate.api.nvidia.com',
        port: 443,
        path: '/v1/chat/completions',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
          'Accept': 'application/json',
          'Content-Length': Buffer.byteLength(body)
        }
      }, (res) => {
        let raw = ''
        res.on('data', (chunk: Buffer) => { raw += chunk.toString() })
        res.on('end', () => {
          if (res.statusCode !== 200) {
            reject(new Error(`NVIDIA API ${res.statusCode}: ${raw.slice(0, 300)}`))
            return
          }
          try {
            const data = JSON.parse(raw) as { choices: Array<{ message: { content: string } }> }
            const content = data.choices?.[0]?.message?.content
            if (content) resolve(content)
            else reject(new Error('Empty NVIDIA response'))
          } catch (e) {
            reject(new Error(`NVIDIA parse error: ${raw.slice(0, 200)}`))
          }
        })
      })
      req.on('error', (e: Error) => reject(e))
      req.write(body)
      req.end()
    })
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
      insights.push({
        id: uuid(),
        title: 'Intention vs Execution',
        body,
        type: 'pattern',
        confidence: Math.min(0.30 + goalMems.length * 0.025, 0.75),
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
      insights.push({
        id: uuid(),
        title: 'Growth Trajectory',
        body,
        type: 'growth',
        confidence: Math.min(0.35 + memories.length * 0.003, 0.70),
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

      insights.push({
        id: uuid(),
        title: `${windowLabel}'s Signal`,
        body: `${windowMems.length} entries, ${impLabel} on average, ${emotionLabel}. Highest-weight entry: "${topMem.content}"`,
        type: 'growth',
        confidence: Math.min(0.40 + windowMems.length * 0.04, 0.72),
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

  private calculateOverallConfidence(memories: Memory[], traits: TwinProfile['personalityTraits']): number {
    if (memories.length < MIN_MEMORIES_FOR_INFERENCE) return 0

    const traitValues = Object.values(traits)
    const avgTraitConfidence = traitValues.reduce((a, t) => a + t.confidence, 0) / traitValues.length

    // Coverage: traits with zero evidence drag the score down
    const coveredTraits = traitValues.filter(t => t.evidenceCount > 0).length
    const coverageFactor = 0.5 + 0.5 * (coveredTraits / traitValues.length) // 0.5–1.0

    // Memory-count ceiling — no matter how well trait markers fire,
    // a small dataset can only support limited confidence.
    //   40 memories  → ceiling ≈ 0.48
    //   100 memories → ceiling ≈ 0.60
    //   200 memories → ceiling ≈ 0.70
    //   500 memories → ceiling ≈ 0.82
    //  1000 memories → ceiling ≈ 0.89
    const volumeCeiling = 0.30 + 0.65 * (memories.length / (memories.length + 100))

    const raw = avgTraitConfidence * coverageFactor
    // Hard cap at both the volume ceiling and 0.95 — the twin is never "certain"
    return Math.min(raw, volumeCeiling, 0.95)
  }
}
