import type { Memory, BlindSpot, BehaviorPattern, Project } from '../../shared/types'
import { EvidenceLinker } from './EvidenceLinker'
import { v4 as uuid } from 'uuid'

interface FrequencyMap {
  [token: string]: { count: number; memoryIds: string[] }
}

interface SemanticTheme {
  key: string
  title: string
  keywords: string[]
  tag: string
}

const SEMANTIC_THEMES: SemanticTheme[] = [
  { key: 'productivity', title: 'Deep Work & Execution', keywords: ['focus','project','finish','deadline','complete','task','output','deliver','launch','ship','build','create','produce'], tag: 'productivity' },
  { key: 'growth',       title: 'Learning & Self-Improvement', keywords: ['learn','study','practice','skill','understand','improve','read','master','develop','knowledge','course','book'], tag: 'growth' },
  { key: 'relationships', title: 'Connection & People', keywords: ['people','friend','family','talk','meet','connect','help','support','together','conversation','relationship','social'], tag: 'relationships' },
  { key: 'energy',       title: 'Energy & Wellbeing', keywords: ['sleep','exercise','tired','energy','body','health','workout','rest','burnout','exhausted','recover','fatigue'], tag: 'wellbeing' },
  { key: 'vision',       title: 'Goals & Future Direction', keywords: ['goal','future','dream','plan','vision','achieve','aspire','intention','direction','purpose','ambition'], tag: 'vision' },
  { key: 'friction',     title: 'Pressure & Inner Friction', keywords: ['worried','anxious','doubt','unsure','fear','overwhelm','stress','pressure','stuck','confused','frustrated','resist'], tag: 'inner_friction' },
  { key: 'creativity',   title: 'Ideas & Creative Exploration', keywords: ['idea','creative','write','design','imagine','explore','innovate','concept','experiment','brainstorm','art'], tag: 'creativity' },
  { key: 'money',        title: 'Finance & Resource Thinking', keywords: ['money','income','invest','spend','earn','financial','budget','resource','afford','cost','salary','revenue'], tag: 'finance' },
]

export class BlindSpotDetector {
  constructor(private evidenceLinker: EvidenceLinker = new EvidenceLinker()) {}

  detectBlindSpots(memories: Memory[], projects: Project[]): BlindSpot[] {
    const spots: BlindSpot[] = []

    const abandonmentSpot = this.detectProjectAbandonment(projects)
    if (abandonmentSpot) spots.push(abandonmentSpot)

    const excitementCycle = this.detectExcitementCycle(memories, projects)
    if (excitementCycle) spots.push(excitementCycle)

    const contradictions = this.detectSelfContradictions(memories)
    spots.push(...contradictions)

    const ignoredWarnings = this.detectIgnoredWarnings(memories)
    if (ignoredWarnings) spots.push(ignoredWarnings)

    const noveltyBias = this.detectNoveltyBias(memories)
    if (noveltyBias) spots.push(noveltyBias)

    return spots.sort((a, b) => b.severity - a.severity)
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

  private detectProjectAbandonment(projects: Project[]): BlindSpot | null {
    const abandoned = projects.filter(p => p.status === 'abandoned')
    if (abandoned.length < 2) return null

    const severity = Math.min(abandoned.length / projects.length, 1)
    const phaseCount: Record<string, number> = {}
    abandoned.forEach(p => {
      phaseCount[p.phase] = (phaseCount[p.phase] || 0) + 1
    })
    const mostCommonPhase = Object.entries(phaseCount).sort((a, b) => b[1] - a[1])[0]

    return {
      id: uuid(),
      title: 'Recurring Project Abandonment',
      description: `You've abandoned ${abandoned.length} out of ${projects.length} projects. ${mostCommonPhase ? `Most abandonment happens at the ${mostCommonPhase[0]} phase.` : ''} This pattern suggests a gap between initial excitement and sustained execution.`,
      type: 'repeated_mistake',
      severity,
      evidenceIds: abandoned.map(p => p.id),
      evidenceQuotes: abandoned.slice(0, 3).map(p => `"${p.name}" — abandoned at ${p.phase} phase`),
      detectedAt: Date.now()
    }
  }

  private detectExcitementCycle(memories: Memory[], projects: Project[]): BlindSpot | null {
    const highEmotionMemories = memories.filter(m => m.emotionScore > 0.5 && m.importance > 0.6)
    const lowEmotionMemories = memories.filter(m => m.emotionScore < -0.3)

    if (highEmotionMemories.length < 3) return null

    // Check if high emotion is followed by low emotion or project abandonment within 30 days
    let cycleCount = 0
    highEmotionMemories.forEach(highMem => {
      const thirtyDaysLater = highMem.createdAt + 30 * 24 * 60 * 60 * 1000
      const followedByLow = lowEmotionMemories.some(
        low => low.createdAt > highMem.createdAt && low.createdAt < thirtyDaysLater
      )
      if (followedByLow) cycleCount++
    })

    if (cycleCount < 2) return null

    const severity = Math.min(cycleCount / highEmotionMemories.length, 1) * 0.8

    return {
      id: uuid(),
      title: 'High-Excitement → Drop-Off Cycle',
      description: `${cycleCount} times, high excitement has been followed by a significant emotional drop within 30 days. Short-term novelty may repeatedly override long-term commitment.`,
      type: 'cycle',
      severity,
      evidenceIds: highEmotionMemories.slice(0, 5).map(m => m.id),
      detectedAt: Date.now()
    }
  }

  private detectSelfContradictions(memories: Memory[]): BlindSpot[] {
    const contradictions: BlindSpot[] = []

    // Detect goal declaration vs. opposite behavior
    const goalMemories = memories.filter(m => m.type === 'goal')
    const habitMemories = memories.filter(m => m.type === 'habit')
    const decisionMemories = memories.filter(m => m.type === 'decision')

    const contradictionPairs: Array<[string, string, string[]]> = [
      ['consistent', 'abandoned|quit|dropped|stopped', []],
      ['disciplined|routine', 'skip|forgot|missed|irregular', []],
      ['focus', 'distracted|pivot|switched|new idea', []],
      ['save money|financial', 'spent|bought|invested impulsively', []]
    ]

    contradictionPairs.forEach(([positivePattern, negativePattern, ids]) => {
      const posRegex = new RegExp(positivePattern, 'i')
      const negRegex = new RegExp(negativePattern, 'i')

      const positiveGoals = goalMemories.filter(m => posRegex.test(m.content))
      const negativeActions = [...habitMemories, ...decisionMemories].filter(m => negRegex.test(m.content))

      if (positiveGoals.length > 0 && negativeActions.length > 0) {
        const allIds = [...positiveGoals.slice(0, 3), ...negativeActions.slice(0, 3)].map(m => m.id)
        contradictions.push({
          id: uuid(),
          title: `Goal-Action Mismatch`,
          description: `You've stated goals around "${positivePattern.replace(/\|/g, ' / ')}" but recorded behaviors suggesting the opposite. This gap between intention and action may be a blind spot.`,
          type: 'self_contradiction',
          severity: 0.6,
          evidenceIds: allIds,
          detectedAt: Date.now()
        })
      }
    })

    return contradictions.slice(0, 2)
  }

  private detectIgnoredWarnings(memories: Memory[]): BlindSpot | null {
    const warningWords = ['warning', 'shouldn\'t', 'should not', 'mistake', 'wrong', 'failed before', 'last time']
    const warningMemories = memories.filter(m =>
      warningWords.some(w => m.content.toLowerCase().includes(w)) && m.emotionScore < 0
    )

    if (warningMemories.length < 2) return null

    const bundle = this.evidenceLinker.link(
      ['warning', 'mistake', 'wrong', 'failed'],
      warningMemories
    )

    return {
      id: uuid(),
      title: 'Repeated Negative Patterns',
      description: `${warningMemories.length} memories contain recognized warnings or past mistakes. You may be revisiting situations you've already identified as problematic. ${bundle.quotedInsight}`,
      type: 'ignored_pattern',
      severity: 0.55,
      evidenceIds: bundle.primaryEvidence.length > 0
        ? bundle.primaryEvidence.map(e => e.memoryId)
        : warningMemories.slice(0, 5).map(m => m.id),
      evidenceQuotes: bundle.primaryEvidence.slice(0, 3).map(e => e.quote),
      detectedAt: Date.now()
    }
  }

  private detectNoveltyBias(memories: Memory[]): BlindSpot | null {
    const noveltyWords = ['new', 'idea', 'just discovered', 'exciting', 'different', 'switch', 'pivot', 'start']
    const noveltyMemories = memories.filter(m =>
      noveltyWords.filter(w => m.content.toLowerCase().includes(w)).length >= 2
    )

    if (noveltyMemories.length < 4) return null

    const monthCounts: Record<string, number> = {}
    noveltyMemories.forEach(m => {
      const month = new Date(m.createdAt).toISOString().slice(0, 7)
      monthCounts[month] = (monthCounts[month] || 0) + 1
    })

    const avgPerMonth = Object.values(monthCounts).reduce((a, b) => a + b, 0) / Object.keys(monthCounts).length

    if (avgPerMonth < 1.5) return null

    const bundle = this.evidenceLinker.link(
      ['new', 'idea', 'exciting', 'pivot', 'switch'],
      noveltyMemories,
      5
    )

    return {
      id: uuid(),
      title: 'Novelty Bias — Chasing New Ideas',
      description: `You average ~${avgPerMonth.toFixed(1)} new idea entries per month. High novelty-seeking can fragment focus and prevent depth of execution. ${bundle.quotedInsight}`,
      type: 'bias',
      severity: 0.5,
      evidenceIds: bundle.primaryEvidence.length > 0
        ? bundle.primaryEvidence.map(e => e.memoryId)
        : noveltyMemories.slice(0, 5).map(m => m.id),
      evidenceQuotes: bundle.primaryEvidence.slice(0, 3).map(e => e.quote),
      detectedAt: Date.now()
    }
  }

  private extractProjectPattern(projects: Project[]): BehaviorPattern | null {
    if (projects.length < 2) return null

    const abandoned = projects.filter(p => p.status === 'abandoned')
    const active = projects.filter(p => p.status === 'active')

    if (abandoned.length === 0) return null

    const firstSeen = Math.min(...projects.map(p => p.startedAt))
    const lastSeen = Math.max(...projects.map(p => p.updatedAt))

    return {
      id: uuid(),
      title: 'Project Start → Abandon Pattern',
      description: `Out of ${projects.length} projects, ${abandoned.length} were abandoned and ${active.length} remain active. There\'s a recurring pattern of high initial energy followed by drop-off.`,
      frequency: abandoned.length / Math.max(1, (lastSeen - firstSeen) / (30 * 24 * 60 * 60 * 1000)),
      firstSeen,
      lastSeen,
      evidenceIds: abandoned.slice(0, 5).map(p => p.id),
      tags: ['projects', 'execution', 'consistency'],
      type: 'recurring'
    }
  }

  private extractTopicPatterns(memories: Memory[]): BehaviorPattern[] {
    if (memories.length < 5) return []

    const firstMem = Math.min(...memories.map(m => m.createdAt))
    const lastMem = Math.max(...memories.map(m => m.createdAt))
    const monthSpan = Math.max(1, (lastMem - firstMem) / (30 * 24 * 60 * 60 * 1000))

    // Score each semantic theme against actual memory content
    const themeResults = SEMANTIC_THEMES.map(theme => {
      const matchingMems = memories.filter(m => {
        const lower = m.content.toLowerCase()
        return theme.keywords.some(kw => lower.includes(kw))
      })
      if (matchingMems.length < 3) return null

      const avgEmotion = matchingMems.reduce((s, m) => s + m.emotionScore, 0) / matchingMems.length
      const avgImportance = matchingMems.reduce((s, m) => s + m.importance, 0) / matchingMems.length

      // Pick the highest-importance memory for a real quote
      const topMem = [...matchingMems].sort((a, b) => b.importance - a.importance)[0]
      const quote = topMem.content.slice(0, 90) + (topMem.content.length > 90 ? '…' : '')

      const emotionLabel =
        avgEmotion > 0.2  ? 'energizing and forward-feeling' :
        avgEmotion < -0.15 ? 'often emotionally tense' :
                              'neutrally toned'
      const importanceLabel =
        avgImportance > 0.65 ? 'high-importance' :
        avgImportance > 0.4  ? 'moderate-importance' :
                               'lower-stakes'

      return {
        theme,
        matchingMems,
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
    if (memories.length < 10) return null

    const sorted = [...memories].sort((a, b) => a.createdAt - b.createdAt)
    const recent = sorted.slice(-20)

    const avgEmotion = recent.reduce((sum, m) => sum + m.emotionScore, 0) / recent.length
    const variance = recent.reduce((sum, m) => sum + Math.pow(m.emotionScore - avgEmotion, 2), 0) / recent.length

    if (variance < 0.1) return null

    const firstSeen = Math.min(...memories.map(m => m.createdAt))
    const lastSeen = Math.max(...memories.map(m => m.createdAt))

    return {
      id: uuid(),
      title: 'Emotional Volatility Pattern',
      description: `Your recent entries show significant emotional variance (σ²=${variance.toFixed(2)}). This may indicate sensitivity to external circumstances or cyclic mood patterns worth tracking.`,
      frequency: 1,
      firstSeen,
      lastSeen,
      evidenceIds: recent.filter(m => Math.abs(m.emotionScore) > 0.5).slice(0, 5).map(m => m.id),
      tags: ['emotions', 'patterns', 'wellbeing'],
      type: 'tendency'
    }
  }
}
