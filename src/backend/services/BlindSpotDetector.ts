import type { Memory, BlindSpot, BehaviorPattern, Project } from '../../shared/types'
import type { AIAnalyzer } from './AIAnalyzer'
import { EvidenceLinker } from './EvidenceLinker'
import { ContradictionEngine } from './ContradictionEngine'
import { v4 as uuid } from 'uuid'

interface SemanticTheme {
  key: string
  title: string
  keywords: string[]
  tag: string
}

const SEMANTIC_THEMES: SemanticTheme[] = [
  { key: 'productivity', title: 'Deep Work & Execution',       keywords: ['focus','project','finish','deadline','complete','task','output','deliver','launch','ship','build','create','produce','work','coding','writing'], tag: 'productivity' },
  { key: 'growth',       title: 'Learning & Self-Improvement', keywords: ['learn','study','practice','skill','understand','improve','read','master','develop','knowledge','course','book','better','growth'], tag: 'growth' },
  { key: 'relationships',title: 'Connection & People',         keywords: ['people','friend','family','talk','meet','connect','help','support','together','conversation','relationship','social','community'], tag: 'relationships' },
  { key: 'energy',       title: 'Energy & Wellbeing',          keywords: ['sleep','exercise','tired','energy','body','health','workout','rest','burnout','exhausted','recover','fatigue','stress','overwhelm'], tag: 'wellbeing' },
  { key: 'vision',       title: 'Goals & Future Direction',    keywords: ['goal','future','dream','plan','vision','achieve','aspire','intention','direction','purpose','ambition','want to','going to'], tag: 'vision' },
  { key: 'friction',     title: 'Pressure & Inner Friction',   keywords: ['worried','anxious','doubt','unsure','fear','overwhelm','stress','pressure','stuck','confused','frustrated','resist','scared','anxiety'], tag: 'inner_friction' },
  { key: 'creativity',   title: 'Ideas & Creative Exploration',keywords: ['idea','creative','write','design','imagine','explore','innovate','concept','experiment','brainstorm','art','build something'], tag: 'creativity' },
  { key: 'money',        title: 'Finance & Resource Thinking', keywords: ['money','income','invest','spend','earn','financial','budget','resource','afford','cost','salary','revenue','runway','profit'], tag: 'finance' },
]

export class BlindSpotDetector {
  constructor(
    private evidenceLinker: EvidenceLinker = new EvidenceLinker(),
    private contradictionEngine: ContradictionEngine = new ContradictionEngine()
  ) {}

  detectBlindSpots(memories: Memory[], projects: Project[]): BlindSpot[] {
    const spots: BlindSpot[] = []

    // ── Project-level detectors ─────────────────────────────────────────────
    const abandonmentSpot = this.detectProjectAbandonment(projects)
    if (abandonmentSpot) spots.push(abandonmentSpot)

    const excitementCycle = this.detectExcitementCycle(memories, projects)
    if (excitementCycle) spots.push(excitementCycle)

    // ── Memory content detectors ────────────────────────────────────────────
    const contradictions = [
      ...this.contradictionEngine.analyze(memories),
      ...this.detectSelfContradictions(memories)
    ]
    spots.push(...contradictions)

    const ignoredWarnings = this.detectIgnoredWarnings(memories)
    if (ignoredWarnings) spots.push(ignoredWarnings)

    const noveltyBias = this.detectNoveltyBias(memories)
    if (noveltyBias) spots.push(noveltyBias)

    // ── New: deeper semantic detectors ──────────────────────────────────────
    const procrastination = this.detectProcrastinationLoop(memories)
    if (procrastination) spots.push(procrastination)

    const comparison = this.detectComparisonTrap(memories)
    if (comparison) spots.push(comparison)

    const overcommitment = this.detectOvercommitment(memories)
    if (overcommitment) spots.push(overcommitment)

    const fearDriven = this.detectFearDrivenInaction(memories)
    if (fearDriven) spots.push(fearDriven)

    const awarenessGap = this.detectAwarenessActionGap(memories)
    if (awarenessGap) spots.push(awarenessGap)

    // Deduplicate by title similarity, keep highest severity
    const deduplicated = this.deduplicate(spots).map(spot => this.withEvidenceContext(spot, memories))
    return deduplicated.sort((a, b) => b.severity - a.severity)
  }

  /**
   * AI-validated version of detectBlindSpots.
   * Runs the algorithmic detection first, then asks the AI to confirm
   * which spots are genuinely supported by the user's data.
   * Falls back to all algorithmic results if the AI is not configured or fails.
   */
  async detectBlindSpotsWithAI(
    memories: Memory[],
    projects: Project[],
    aiAnalyzer?: AIAnalyzer
  ): Promise<BlindSpot[]> {
    const candidates = this.detectBlindSpots(memories, projects)

    // Nothing detected → nothing to show
    if (candidates.length === 0) return []

    // AI not available → show all algorithmic results
    if (!aiAnalyzer?.isConfigured()) return candidates

    try {
      return await aiAnalyzer.validateBlindSpots(candidates, memories, projects)
    } catch {
      // AI call failed (network, quota, etc.) → graceful fallback
      return candidates
    }
  }

  extractBehaviorPatterns(memories: Memory[], projects: Project[]): BehaviorPattern[] {
    const patterns: BehaviorPattern[] = []

    const projectPattern = this.extractProjectPattern(projects)
    if (projectPattern) patterns.push(projectPattern)

    const topicPatterns = this.extractTopicPatterns(memories)
    patterns.push(...topicPatterns)

    const emotionalPattern = this.extractEmotionalPattern(memories)
    if (emotionalPattern) patterns.push(emotionalPattern)

    return patterns
  }

  // ── Existing detectors (thresholds lowered) ─────────────────────────────

  private detectProjectAbandonment(projects: Project[]): BlindSpot | null {
    const abandoned = projects.filter(p => p.status === 'abandoned')
    if (abandoned.length < 1) return null   // was < 2

    const severity = Math.min(0.45 + (abandoned.length / Math.max(projects.length, 1)) * 0.5, 0.95)
    const phaseCount: Record<string, number> = {}
    abandoned.forEach(p => { phaseCount[p.phase] = (phaseCount[p.phase] || 0) + 1 })
    const mostCommonPhase = Object.entries(phaseCount).sort((a, b) => b[1] - a[1])[0]

    return {
      id: uuid(),
      title: 'Recurring Project Abandonment',
      description: `You've abandoned ${abandoned.length} out of ${projects.length} tracked project${projects.length !== 1 ? 's' : ''}. ${mostCommonPhase ? `Most drop-off happens at the "${mostCommonPhase[0]}" phase.` : ''} This pattern suggests a gap between initial excitement and sustained execution — the hard middle where most projects die.`,
      type: 'repeated_mistake',
      severity,
      evidenceIds: abandoned.map(p => p.id),
      evidenceQuotes: abandoned.slice(0, 3).map(p => `"${p.name}" — abandoned at ${p.phase} phase`),
      detectedAt: Date.now()
    }
  }

  private detectExcitementCycle(memories: Memory[], projects: Project[]): BlindSpot | null {
    const highEmotionMemories = memories.filter(m => m.emotionScore > 0.45 && m.importance > 0.55)
    const lowEmotionMemories  = memories.filter(m => m.emotionScore < -0.25)

    if (highEmotionMemories.length < 2) return null   // was < 3

    let cycleCount = 0
    highEmotionMemories.forEach(highMem => {
      const thirtyDaysLater = highMem.createdAt + 30 * 24 * 60 * 60 * 1000
      const followedByLow = lowEmotionMemories.some(
        low => low.createdAt > highMem.createdAt && low.createdAt < thirtyDaysLater
      )
      if (followedByLow) cycleCount++
    })

    if (cycleCount < 1) return null   // was < 2

    const severity = Math.min(0.4 + (cycleCount / highEmotionMemories.length) * 0.5, 0.85)
    const topHighMem = highEmotionMemories.sort((a, b) => b.emotionScore - a.emotionScore)[0]

    return {
      id: uuid(),
      title: 'High-Excitement → Drop-Off Cycle',
      description: `${cycleCount} time${cycleCount !== 1 ? 's' : ''}, a high-excitement entry has been followed by a significant emotional drop within 30 days. Your pattern: big initial energy, then a crash. Novelty may repeatedly override long-term commitment.`,
      type: 'cycle',
      severity,
      evidenceIds: highEmotionMemories.slice(0, 5).map(m => m.id),
      evidenceQuotes: topHighMem ? [topHighMem.content.slice(0, 100)] : [],
      detectedAt: Date.now()
    }
  }

  private detectSelfContradictions(memories: Memory[]): BlindSpot[] {
    const contradictions: BlindSpot[] = []
    const goalMemories     = memories.filter(m => m.type === 'goal')
    const habitMemories    = memories.filter(m => m.type === 'habit')
    const decisionMemories = memories.filter(m => m.type === 'decision')
    const allActionMems    = [...habitMemories, ...decisionMemories, ...memories.filter(m => m.type === 'reflection')]

    const pairs: Array<{ positive: string; negative: string; label: string }> = [
      { positive: 'consistent|consistency|routine|discipline|daily',  negative: 'skip|forgot|missed|irregular|stopped|quit', label: 'consistency' },
      { positive: 'focus|focused|deep work|single thing',              negative: 'distracted|pivot|switched|new idea|context.switch', label: 'sustained focus' },
      { positive: 'save money|financial discipline|budget',            negative: 'spent|bought|impulsive|unplanned|blew', label: 'financial discipline' },
      { positive: 'ship|launch|finish|complete|deliver',               negative: 'not done|didn\'t finish|still working|delay|postpone', label: 'shipping' },
    ]

    pairs.forEach(({ positive, negative, label }) => {
      const posRegex = new RegExp(positive, 'i')
      const negRegex = new RegExp(negative, 'i')
      const positiveGoals   = goalMemories.filter(m => posRegex.test(m.content))
      const negativeActions = allActionMems.filter(m => negRegex.test(m.content))

      if (positiveGoals.length > 0 && negativeActions.length > 0) {
        const evidenceMems = [...positiveGoals.slice(0, 2), ...negativeActions.slice(0, 2)]
        const quotes = evidenceMems.map(m => m.content.slice(0, 90))
        contradictions.push({
          id: uuid(),
          title: `Goal-Action Mismatch: ${label.charAt(0).toUpperCase() + label.slice(1)}`,
          description: `You've explicitly stated goals around "${label}" but your recorded actions suggest the opposite pattern. This gap between declared intention and actual behaviour is a classic blind spot — what you believe about yourself may not match what you actually do.`,
          type: 'self_contradiction',
          severity: 0.62,
          evidenceIds: evidenceMems.map(m => m.id),
          evidenceQuotes: quotes,
          detectedAt: Date.now()
        })
      }
    })

    return contradictions.slice(0, 2)
  }

  private detectIgnoredWarnings(memories: Memory[]): BlindSpot | null {
    const warningWords = ['warning', 'shouldn\'t', 'should not', 'mistake', 'wrong', 'failed before',
                          'last time', 'again', 'keep doing', 'always do this', 'same pattern', 'repeating']
    const warningMems = memories.filter(m =>
      warningWords.some(w => m.content.toLowerCase().includes(w)) && m.emotionScore < 0.1
    )
    if (warningMems.length < 1) return null   // was < 2

    const bundle = this.evidenceLinker.link(['warning', 'mistake', 'wrong', 'failed', 'again'], warningMems)

    return {
      id: uuid(),
      title: 'Repeated Negative Patterns',
      description: `${warningMems.length} ${warningMems.length === 1 ? 'entry references' : 'entries reference'} recognized warnings or past mistakes. You may be returning to situations you've already identified as problematic — awareness without behaviour change. ${bundle.quotedInsight}`,
      type: 'ignored_pattern',
      severity: 0.58,
      evidenceIds: bundle.primaryEvidence.length > 0
        ? bundle.primaryEvidence.map(e => e.memoryId)
        : warningMems.slice(0, 5).map(m => m.id),
      evidenceQuotes: bundle.primaryEvidence.slice(0, 3).map(e => e.quote),
      detectedAt: Date.now()
    }
  }

  private detectNoveltyBias(memories: Memory[]): BlindSpot | null {
    const noveltyWords = ['new idea', 'just discovered', 'exciting new', 'want to try', 'pivot', 'switch to', 'what if i', 'should i start', 'thinking about starting']
    const noveltyMems = memories.filter(m =>
      noveltyWords.some(w => m.content.toLowerCase().includes(w))
    )
    // Also catch general novelty language (looser match, needs 2+ signals)
    const broadNoveltyWords = ['new', 'idea', 'exciting', 'different', 'switch', 'pivot', 'start', 'instead']
    const broadNoveltyMems  = memories.filter(m =>
      broadNoveltyWords.filter(w => m.content.toLowerCase().includes(w)).length >= 2
    )
    const allNoveltyMems = [...new Map([...noveltyMems, ...broadNoveltyMems].map(m => [m.id, m])).values()]

    if (allNoveltyMems.length < 3) return null   // was < 4

    const monthCounts: Record<string, number> = {}
    allNoveltyMems.forEach(m => {
      const month = new Date(m.createdAt).toISOString().slice(0, 7)
      monthCounts[month] = (monthCounts[month] || 0) + 1
    })
    const avgPerMonth = Object.values(monthCounts).reduce((a, b) => a + b, 0) / Object.keys(monthCounts).length
    if (avgPerMonth < 1.2) return null   // was < 1.5

    const bundle = this.evidenceLinker.link(['new', 'idea', 'exciting', 'pivot', 'switch'], allNoveltyMems, 5)

    return {
      id: uuid(),
      title: 'Novelty Bias — Chasing New Ideas',
      description: `You average ~${avgPerMonth.toFixed(1)} new-idea entries per month across ${allNoveltyMems.length} signals. High novelty-seeking is energising but fragments execution depth — each new idea competes with what you've already committed to. ${bundle.quotedInsight}`,
      type: 'bias',
      severity: 0.52,
      evidenceIds: bundle.primaryEvidence.length > 0
        ? bundle.primaryEvidence.map(e => e.memoryId)
        : allNoveltyMems.slice(0, 5).map(m => m.id),
      evidenceQuotes: bundle.primaryEvidence.slice(0, 3).map(e => e.quote),
      detectedAt: Date.now()
    }
  }

  // ── NEW: Procrastination loop detector ──────────────────────────────────

  private detectProcrastinationLoop(memories: Memory[]): BlindSpot | null {
    // "Productive procrastination": switching to research/learning/planning when facing hard work
    const pseudoProductiveWords = [
      // BUG FIX: 'context.switch' used String.includes() which requires a literal dot.
      // Changed to 'context switch' (the phrase people actually write).
      'context switch', 'research instead', 'reading instead',
      'watching videos', 'youtube', 'articles instead', 'planning instead', 'prep work',
      'not ready yet', 'waiting until', 'almost ready', 'need to learn first',
      'distracted', 'procrastinat', 'instead of working', 'should be working'
    ]
    const stuckWords = [
      'stuck', 'don\'t know how', 'blocked on', 'hard technical', 'difficult',
      'can\'t figure out', 'not sure how', 'avoid', 'avoiding', 'put off', 'putting off'
    ]

    const pseudoMems = memories.filter(m => {
      const lower = m.content.toLowerCase()
      return pseudoProductiveWords.some(w => lower.includes(w))
    })
    const stuckMems = memories.filter(m => {
      const lower = m.content.toLowerCase()
      return stuckWords.some(w => lower.includes(w))
    })

    const combined = [...new Map([...pseudoMems, ...stuckMems].map(m => [m.id, m])).values()]
    if (combined.length < 1) return null

    const topMem = [...combined].sort((a, b) => b.importance - a.importance)[0]
    const severity = Math.min(0.55 + combined.length * 0.07, 0.88)

    return {
      id: uuid(),
      title: 'Productive Procrastination Loop',
      description: `${combined.length} ${combined.length === 1 ? 'entry reveals' : 'entries reveal'} a pattern of switching to research, reading, or planning when facing direct execution challenges. This feels like progress — it isn\'t. The real work keeps getting deferred to "when you\'re more ready."`,
      type: 'cycle',
      severity,
      evidenceIds: combined.slice(0, 5).map(m => m.id),
      evidenceQuotes: topMem ? [topMem.content.slice(0, 120)] : [],
      detectedAt: Date.now()
    }
  }

  // ── NEW: Comparison trap detector ───────────────────────────────────────

  private detectComparisonTrap(memories: Memory[]): BlindSpot | null {
    const comparisonWords = [
      'others are', 'everyone else', 'they have', 'so far ahead', 'behind',
      'comparison', 'compare', 'not as good', 'worse than', 'they\'ve built',
      'already have', 'so much more', 'ahead of me', 'makes me feel',
      'imposter', 'fraud', 'not enough', 'shouldn\'t be here', 'don\'t belong'
    ]

    const comparisonMems = memories.filter(m => {
      const lower = m.content.toLowerCase()
      return comparisonWords.some(w => lower.includes(w))
    })

    if (comparisonMems.length < 1) return null

    const hasNegativeEmotion = comparisonMems.some(m => m.emotionScore < -0.1)
    if (!hasNegativeEmotion) return null

    const severity = Math.min(0.50 + comparisonMems.length * 0.08, 0.82)
    const topMem = [...comparisonMems].sort((a, b) => a.emotionScore - b.emotionScore)[0]

    return {
      id: uuid(),
      title: 'Comparison Trap',
      description: `${comparisonMems.length} ${comparisonMems.length === 1 ? 'entry shows' : 'entries show'} you measuring yourself against others and coming up short. Comparison to peers operating at a different stage, with different constraints, skews your self-assessment and drains motivation without providing useful signal.`,
      type: 'bias',
      severity,
      evidenceIds: comparisonMems.slice(0, 5).map(m => m.id),
      evidenceQuotes: topMem ? [topMem.content.slice(0, 120)] : [],
      detectedAt: Date.now()
    }
  }

  // ── NEW: Overcommitment detector ────────────────────────────────────────

  private detectOvercommitment(memories: Memory[]): BlindSpot | null {
    // BUG FIX: previous regex `/\bwill\b|\bgoing to\b|\bcommit\b|\bstart\b|\bplan to\b/`
    // matched "will" and "start" in almost any sentence, causing near-universal false positives
    // (e.g. "I will try to sleep more", "start of the day"). Tightened to first-person
    // commitment phrases that actually signal a forward intention or promise.
    const goalMems = memories.filter(m =>
      m.type === 'goal' ||
      /\bi will\b|\bi'm going to\b|\bi am going to\b|\bi commit to\b|\bi plan to\b|\bmy goal is\b|\bi intend to\b|\bi promise to\b/i.test(m.content)
    )
    if (goalMems.length < 3) return null

    // Check: multiple goals set within a short period with few/no completion signals
    const completionWords = ['done', 'finished', 'completed', 'shipped', 'launched', 'achieved', 'accomplished']
    const completionMems  = memories.filter(m => completionWords.some(w => m.content.toLowerCase().includes(w)))

    const ratio = completionMems.length / goalMems.length
    if (ratio > 0.5) return null   // Only flag when execution severely lags intention

    const severity = Math.min(0.48 + (goalMems.length - completionMems.length) * 0.06, 0.80)

    return {
      id: uuid(),
      title: 'Overcommitment Pattern',
      description: `${goalMems.length} intentions or commitments logged, but only ${completionMems.length} completion signal${completionMems.length !== 1 ? 's' : ''} — a ${Math.round((1 - ratio) * 100)}% gap. You say yes to more than you close. Each open commitment carries cognitive debt, reducing capacity for the ones that actually matter.`,
      type: 'repeated_mistake',
      severity,
      evidenceIds: [...goalMems.slice(0, 3), ...completionMems.slice(0, 2)].map(m => m.id),
      detectedAt: Date.now()
    }
  }

  // ── NEW: Fear-driven inaction detector ─────────────────────────────────

  private detectFearDrivenInaction(memories: Memory[]): BlindSpot | null {
    const fearWords = [
      'scared', 'fear', 'afraid', 'terrifying', 'what if it fails', 'might fail',
      'people will judge', 'what will they think', 'too risky', 'not safe',
      'what if i\'m wrong', 'might be a mistake', 'holding back', 'hesitating',
      'maybe i shouldn\'t', 'not sure if', 'second guess', 'second-guess'
    ]

    const fearMems = memories.filter(m => {
      const lower = m.content.toLowerCase()
      return fearWords.some(w => lower.includes(w))
    })

    if (fearMems.length < 1) return null

    // Only flag if fear appears alongside decisions or goals (not just reflection)
    const actionableTypes = ['goal', 'decision', 'reflection']
    const actionableFearMems = fearMems.filter(m => actionableTypes.includes(m.type))
    if (actionableFearMems.length < 1 && fearMems.length < 2) return null

    const topMem = [...fearMems].sort((a, b) => b.importance - a.importance)[0]
    const severity = Math.min(0.50 + fearMems.length * 0.06, 0.78)

    return {
      id: uuid(),
      title: 'Fear as Decision Filter',
      description: `${fearMems.length} ${fearMems.length === 1 ? 'entry shows' : 'entries show'} fear-of-failure or external judgment shaping your decisions. When fear is the primary filter, your choices optimise for safety rather than growth — and the bold moves stay permanently "almost ready."`,
      type: 'ignored_pattern',
      severity,
      evidenceIds: fearMems.slice(0, 5).map(m => m.id),
      evidenceQuotes: topMem ? [topMem.content.slice(0, 120)] : [],
      detectedAt: Date.now()
    }
  }

  // ── NEW: Awareness-action gap detector ──────────────────────────────────

  private detectAwarenessActionGap(memories: Memory[]): BlindSpot | null {
    // Detect: user names the pattern themselves ("I notice I always...", "I keep doing X")
    //         but no subsequent change in behavior is logged
    const selfAwareWords = [
      'i notice', 'i keep', 'i always', 'i tend to', 'i realize', 'i realise',
      'pattern i', 'same thing again', 'doing this again', 'back to', 'habit of',
      'i know i should', 'keep finding myself', 'keep doing this'
    ]

    const awareMems = memories.filter(m => {
      const lower = m.content.toLowerCase()
      return selfAwareWords.some(w => lower.includes(w))
    })

    if (awareMems.length < 1) return null

    // Check if any subsequent memory signals a resolution or change
    const resolutionWords = ['fixed', 'changed', 'no longer', 'stopped doing', 'broke the cycle', 'different now']
    const hasResolution = memories.some(m =>
      resolutionWords.some(w => m.content.toLowerCase().includes(w)) &&
      awareMems.some(a => m.createdAt > a.createdAt)
    )

    if (hasResolution) return null   // Pattern was addressed — no blind spot

    const topMem = [...awareMems].sort((a, b) => b.importance - a.importance)[0]
    const severity = Math.min(0.60 + awareMems.length * 0.07, 0.85)

    return {
      id: uuid(),
      title: 'Named but Unchanged Pattern',
      description: `${awareMems.length} ${awareMems.length === 1 ? 'entry shows you' : 'entries show you'} identifying a recurring pattern in yourself — but no subsequent entry logs a resolution or behaviour change. Insight without action is just articulate self-description. The gap between "I notice I do X" and actually stopping X is the real work.`,
      type: 'ignored_pattern',
      severity,
      evidenceIds: awareMems.slice(0, 5).map(m => m.id),
      evidenceQuotes: topMem ? [topMem.content.slice(0, 120)] : [],
      detectedAt: Date.now()
    }
  }

  // ── Deduplication ────────────────────────────────────────────────────────

  private withEvidenceContext(spot: BlindSpot, memories: Memory[]): BlindSpot {
    const evidenceIds = spot.evidenceIds ?? []
    const evidenceMemories = evidenceIds
      .map(id => memories.find(m => m.id === id))
      .filter((m): m is Memory => Boolean(m))

    const quoteFallback = evidenceMemories
      .slice(0, 3)
      .map(m => this.quote(m.content))

    const confidence = spot.confidence ?? this.estimateConfidence(spot, evidenceMemories.length)

    return {
      ...spot,
      confidence,
      confidenceLabel: spot.confidenceLabel ?? this.confidenceLabel(confidence),
      reasoning: spot.reasoning ?? this.defaultReasoning(spot),
      evidenceSummary: spot.evidenceSummary ?? this.defaultEvidenceSummary(spot, evidenceMemories.length),
      relatedMemoryIds: spot.relatedMemoryIds ?? evidenceMemories.slice(0, 8).map(m => m.id),
      detector: spot.detector ?? `blindspot:${spot.type}`,
      evidenceQuotes: spot.evidenceQuotes?.length ? spot.evidenceQuotes : quoteFallback
    }
  }

  private quote(content: string): string {
    const clean = content.replace(/\s+/g, ' ').trim()
    return clean.length <= 140 ? clean : `${clean.slice(0, 139).trim()}...`
  }

  private estimateConfidence(spot: BlindSpot, evidenceCount: number): number {
    const quoteBonus = (spot.evidenceQuotes?.length ?? 0) * 0.04
    const evidenceBonus = Math.min(evidenceCount * 0.09, 0.36)
    const severitySignal = Math.min(spot.severity * 0.28, 0.22)
    return Math.min(0.34 + quoteBonus + evidenceBonus + severitySignal, 0.90)
  }

  private confidenceLabel(confidence: number): 'low' | 'medium' | 'high' {
    if (confidence >= 0.72) return 'high'
    if (confidence >= 0.48) return 'medium'
    return 'low'
  }

  private defaultEvidenceSummary(spot: BlindSpot, evidenceCount: number): string {
    if (evidenceCount === 0) {
      return 'Evidence references are limited; treat this as a low-confidence hypothesis.'
    }
    return `${evidenceCount} supporting ${evidenceCount === 1 ? 'memory' : 'memories'} linked to this ${spot.type.replace('_', ' ')} signal.`
  }

  private defaultReasoning(spot: BlindSpot): string {
    switch (spot.type) {
      case 'self_contradiction':
        return 'Compared stated intention, identity, or value language against recorded behavior and emotional context.'
      case 'cycle':
        return 'Looked for repeated timing patterns where similar emotional or behavioral states recur after an initial trigger.'
      case 'repeated_mistake':
        return 'Counted repeated outcomes across memories or projects and checked whether they cluster around the same failure mode.'
      case 'bias':
        return 'Detected recurring language that suggests a cognitive preference shaping interpretation or decision-making.'
      case 'ignored_pattern':
        return 'Found entries where the user names a warning, repeats a prior problem, or recognizes a pattern without clear later resolution.'
      default:
        return 'Pattern generated from local memories and linked evidence.'
    }
  }

  private deduplicate(spots: BlindSpot[]): BlindSpot[] {
    // Allow up to 2 spots per type (sorted highest severity first).
    // BUG FIX: previous version built a `seen` Map then ignored it — the final
    // result came from a separate typeCounts loop that never consulted `seen`.
    // Cleaned up to a single clear pass.
    const typeCounts: Record<string, number> = {}
    const result: BlindSpot[] = []
    for (const spot of spots.sort((a, b) => b.severity - a.severity)) {
      typeCounts[spot.type] = (typeCounts[spot.type] || 0) + 1
      if (typeCounts[spot.type] <= 2) result.push(spot)
    }
    return result
  }

  // ── Behavior pattern extractors ─────────────────────────────────────────

  private extractProjectPattern(projects: Project[]): BehaviorPattern | null {
    if (projects.length < 2) return null
    const abandoned = projects.filter(p => p.status === 'abandoned')
    const active    = projects.filter(p => p.status === 'active')
    if (abandoned.length === 0) return null

    const firstSeen = projects.reduce((min, p) => Math.min(min, p.startedAt), Infinity)
    const lastSeen  = projects.reduce((max, p) => Math.max(max, p.updatedAt), 0)

    return {
      id: uuid(),
      title: 'Project Start → Abandon Pattern',
      description: `Out of ${projects.length} projects, ${abandoned.length} were abandoned and ${active.length} remain active. There is a recurring pattern of high initial energy followed by drop-off — likely during the hard middle phase.`,
      frequency: abandoned.length / Math.max(1, (lastSeen - firstSeen) / (30 * 24 * 60 * 60 * 1000)),
      firstSeen,
      lastSeen,
      evidenceIds: abandoned.slice(0, 5).map(p => p.id),
      tags: ['projects', 'execution', 'consistency'],
      type: 'recurring'
    }
  }

  private extractTopicPatterns(memories: Memory[]): BehaviorPattern[] {
    if (memories.length < 3) return []   // was < 5

    const firstMem = memories.reduce((min, m) => Math.min(min, m.createdAt), Infinity)
    const lastMem  = memories.reduce((max, m) => Math.max(max, m.createdAt), 0)
    const monthSpan = Math.max(1, (lastMem - firstMem) / (30 * 24 * 60 * 60 * 1000))

    const themeResults = SEMANTIC_THEMES.map(theme => {
      const matchingMems = memories.filter(m => {
        const lower = m.content.toLowerCase()
        return theme.keywords.some(kw => lower.includes(kw))
      })
      if (matchingMems.length < 2) return null   // was < 3

      const avgEmotion    = matchingMems.reduce((s, m) => s + m.emotionScore, 0) / matchingMems.length
      const avgImportance = matchingMems.reduce((s, m) => s + m.importance, 0) / matchingMems.length
      const topMem = [...matchingMems].sort((a, b) => b.importance - a.importance)[0]
      const raw    = topMem.content
      const quote  = raw.length <= 180 ? raw : (raw.slice(0, 180).replace(/\s+\S*$/, '') + '…')

      const emotionLabel    = avgEmotion > 0.2 ? 'energising and forward-feeling' : avgEmotion < -0.15 ? 'often emotionally tense' : 'neutrally toned'
      const importanceLabel = avgImportance > 0.65 ? 'high-importance' : avgImportance > 0.4 ? 'moderate-importance' : 'lower-stakes'

      return {
        theme, matchingMems,
        count: matchingMems.length,
        description: `This theme runs through ${matchingMems.length} of your memories — typically ${importanceLabel} and ${emotionLabel}. Example: "${quote}"`,
      }
    }).filter((r): r is NonNullable<typeof r> => r !== null)

    return themeResults
      .sort((a, b) => b.count - a.count)
      .slice(0, 4)
      .map(({ theme, matchingMems, count, description }) => ({
        id: uuid(),
        title: theme.title,
        description,
        frequency: count / monthSpan,
        firstSeen: firstMem,
        lastSeen: lastMem,
        evidenceIds: matchingMems.slice(0, 5).map(m => m.id),
        tags: [theme.tag, 'recurring_theme'],
        type: 'recurring' as const
      }))
  }

  private extractEmotionalPattern(memories: Memory[]): BehaviorPattern | null {
    if (memories.length < 6) return null   // was < 10

    const sorted = [...memories].sort((a, b) => a.createdAt - b.createdAt)
    const recent = sorted.slice(-Math.min(20, memories.length))

    const avgEmotion = recent.reduce((sum, m) => sum + m.emotionScore, 0) / recent.length
    const variance   = recent.reduce((sum, m) => sum + Math.pow(m.emotionScore - avgEmotion, 2), 0) / recent.length

    if (variance < 0.08) return null   // was < 0.1

    const firstSeen = memories.reduce((min, m) => Math.min(min, m.createdAt), Infinity)
    const lastSeen  = memories.reduce((max, m) => Math.max(max, m.createdAt), 0)

    return {
      id: uuid(),
      title: 'Emotional Volatility Pattern',
      description: `Your recent entries show significant emotional variance (σ²=${variance.toFixed(2)}). Emotional state appears to shift sharply between entries — this may indicate high sensitivity to external results, or a cyclic mood pattern worth tracking deliberately.`,
      frequency: 1,
      firstSeen,
      lastSeen,
      evidenceIds: recent.filter(m => Math.abs(m.emotionScore) > 0.4).slice(0, 5).map(m => m.id),
      tags: ['emotions', 'patterns', 'wellbeing'],
      type: 'tendency'
    }
  }
}
