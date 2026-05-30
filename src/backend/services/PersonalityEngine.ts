import type { Memory, PersonalityTraits, TraitScore, MotivationDriver, ThinkingStyle } from '../../shared/types'
import { ThinkingStyleAnalyzer } from './ThinkingStyleAnalyzer'
import { v4 as uuid } from 'uuid'

const ANALYTICAL_MARKERS = [
  'analyze', 'research', 'plan', 'systematic', 'logical', 'methodical', 'consider',
  'evaluate', 'assess', 'strategy', 'framework', 'process', 'structure', 'data',
  'evidence', 'rational', 'objective', 'careful', 'deliberate', 'calculated'
]

const IMPULSIVE_MARKERS = [
  'suddenly', 'immediately', 'impulse', 'spontaneous', 'quick', 'instant', 'random',
  'just decided', 'without thinking', 'on a whim', 'excited', 'jumped into', 'dropped',
  'switched', 'pivoted', 'changed', 'abandoned', 'quit', 'moved on'
]

const OPTIMISTIC_MARKERS = [
  'excited', 'amazing', 'great', 'fantastic', 'love', 'opportunity', 'possibility',
  'potential', 'will', 'going to', 'can', 'believe', 'confident', 'sure', 'definitely',
  'succeed', 'achieve', 'build', 'create', 'grow', 'improve', 'better'
]

const PESSIMISTIC_MARKERS = [
  'worried', 'afraid', 'scared', 'doubt', 'uncertain', 'maybe', 'might not',
  'probably fail', 'hard', 'difficult', 'impossible', 'can\'t', 'won\'t', 'never',
  'failed', 'mistake', 'wrong', 'bad', 'terrible', 'hate', 'disappointed'
]

const RISK_MARKERS = [
  'risk', 'invest', 'bet', 'gamble', 'uncertain', 'unknown', 'try', 'experiment',
  'launch', 'startup', 'venture', 'bold', 'brave', 'all-in', 'leap', 'big move'
]

const SAFE_MARKERS = [
  'safe', 'secure', 'stable', 'steady', 'careful', 'backup', 'plan b', 'guarantee',
  'proven', 'traditional', 'conventional', 'conservative', 'low risk', 'reliable'
]

const SOCIAL_MARKERS = [
  'people', 'team', 'collaborate', 'meet', 'talk', 'share', 'community', 'friends',
  'network', 'social', 'connect', 'relationship', 'together', 'group', 'audience'
]

const SOLITARY_MARKERS = [
  'alone', 'solo', 'myself', 'independent', 'quiet', 'isolated', 'individual',
  'own', 'private', 'personal', 'by myself', 'no one', 'alone time'
]

const CURIOUS_MARKERS = [
  'curious', 'wonder', 'explore', 'learn', 'discover', 'interesting', 'fascinating',
  'new', 'different', 'novel', 'why', 'how', 'what if', 'experiment', 'try', 'test'
]

const CREATIVE_MARKERS = [
  'create', 'design', 'build', 'invent', 'imagine', 'idea', 'concept', 'original',
  'unique', 'art', 'express', 'craft', 'make', 'innovate', 'vision', 'aesthetic'
]

const DISCIPLINE_MARKERS = [
  'habit', 'routine', 'every day', 'consistent', 'schedule', 'discipline', 'focus',
  'commit', 'dedicated', 'persistent', 'regular', 'daily', 'practice', 'follow through'
]

const MOTIVATION_THEMES: Record<string, string[]> = {
  'Building Systems': ['system', 'framework', 'process', 'structure', 'automate', 'efficient', 'organize'],
  'Creating Impact': ['impact', 'change', 'difference', 'help', 'solve', 'problem', 'solution', 'value'],
  'Financial Freedom': ['money', 'income', 'revenue', 'profit', 'wealth', 'financial', 'rich', 'earn'],
  'Recognition': ['recognition', 'fame', 'known', 'audience', 'followers', 'brand', 'reputation', 'known'],
  'Mastery': ['master', 'expert', 'skill', 'learn', 'improve', 'level up', 'deep', 'knowledge', 'understand'],
  'Autonomy': ['freedom', 'independent', 'own boss', 'control', 'flexible', 'choice', 'decide', 'own'],
  'Connection': ['people', 'community', 'belong', 'relationship', 'together', 'team', 'network'],
  'Growth': ['grow', 'better', 'progress', 'evolve', 'develop', 'improve', 'advance', 'next level']
}

export class PersonalityEngine {
  private thinkingAnalyzer = new ThinkingStyleAnalyzer()

  analyzeThinkingStyle(memories: Memory[]): ThinkingStyle {
    return this.thinkingAnalyzer.analyze(memories)
  }

  analyzeTraits(memories: Memory[]): PersonalityTraits {
    return {
      analyticalVsImpulsive: this.scoreTrait(memories, ANALYTICAL_MARKERS, IMPULSIVE_MARKERS),
      optimism: this.scoreTrait(memories, OPTIMISTIC_MARKERS, PESSIMISTIC_MARKERS),
      riskTolerance: this.scoreTrait(memories, RISK_MARKERS, SAFE_MARKERS),
      socialTendency: this.scoreTrait(memories, SOCIAL_MARKERS, SOLITARY_MARKERS),
      consistency: this.scoreConsistency(memories),
      curiosity: this.scorePositiveTrait(memories, CURIOUS_MARKERS),
      discipline: this.scorePositiveTrait(memories, DISCIPLINE_MARKERS),
      creativity: this.scorePositiveTrait(memories, CREATIVE_MARKERS)
    }
  }

  private scoreTrait(memories: Memory[], positiveMarkers: string[], negativeMarkers: string[]): TraitScore {
    let positiveScore = 0
    let negativeScore = 0
    const evidenceIds: string[] = []

    memories.forEach(m => {
      const text = m.content.toLowerCase()
      // BUG FIX: accumulate importance ONCE per memory, not once per matching marker.
      // Multiple markers in the same text shouldn't multiply the score.
      let hasPositive = false
      let hasNegative = false

      positiveMarkers.forEach(marker => { if (text.includes(marker)) hasPositive = true })
      negativeMarkers.forEach(marker => { if (text.includes(marker)) hasNegative = true })

      if (hasPositive) positiveScore += m.importance
      if (hasNegative) negativeScore += m.importance
      if (hasPositive || hasNegative) evidenceIds.push(m.id)
    })

    const total = positiveScore + negativeScore
    const value = total > 0 ? positiveScore / total : 0.5
    const evidenceCount = evidenceIds.length

    // Confidence grows slowly — needs meaningful evidence before it climbs.
    // At 10 evidence items → ~33%, at 30 → ~70%, at 60 → ~91%.
    // Old divisor was 15 (too fast: 15 items → 63%).
    const confidence = evidenceCount > 0
      ? Math.min(1, 1 - Math.exp(-evidenceCount / 30))
      : 0

    return {
      value,
      confidence,
      evidenceCount,
      lastUpdated: Date.now(),
      topEvidenceIds: evidenceIds.slice(0, 5)
    }
  }

  private scorePositiveTrait(memories: Memory[], markers: string[]): TraitScore {
    let score = 0
    let total = 0
    const evidenceIds: string[] = []

    memories.forEach(m => {
      const text = m.content.toLowerCase()
      let matches = 0
      markers.forEach(marker => { if (text.includes(marker)) matches++ })
      if (matches > 0) {
        score += Math.min(matches / 3, 1) * m.importance
        evidenceIds.push(m.id)
      }
      total += m.importance
    })

    const value = total > 0 ? Math.min(score / total, 1) : 0.5
    const evidenceCount = evidenceIds.length
    // Positive traits: at 10 evidence → ~39%, at 25 → ~71%, at 50 → ~92%
    const confidence = Math.min(1, 1 - Math.exp(-evidenceCount / 20))

    return {
      value,
      confidence,
      evidenceCount,
      lastUpdated: Date.now(),
      topEvidenceIds: evidenceIds.slice(0, 5)
    }
  }

  private scoreConsistency(memories: Memory[]): TraitScore {
    if (memories.length < 3) {
      return { value: 0.5, confidence: 0, evidenceCount: 0, lastUpdated: Date.now(), topEvidenceIds: [] }
    }

    const sorted = [...memories].sort((a, b) => a.createdAt - b.createdAt)
    const MS_PER_DAY = 24 * 60 * 60 * 1000

    // ── Temporal regularity (replaces Jaccard topic similarity) ──────────────
    // Old approach measured word overlap between adjacent entries (topic continuity),
    // not whether the user shows up regularly. High Jaccard just meant two entries
    // discussed the same subject, which conflated topic focus with behavioral consistency.
    //
    // New approach: how regularly does the user record memories?
    //   • Fill rate: fraction of days (in the observed span) with ≥1 entry
    //   • Gap regularity: low std-dev of inter-entry gaps = more consistent cadence

    const firstDay = Math.floor(sorted[0].createdAt / MS_PER_DAY)
    const lastDay  = Math.floor(sorted[sorted.length - 1].createdAt / MS_PER_DAY)
    const totalDays = Math.max(lastDay - firstDay + 1, 1)

    const daysWithEntries = new Set(sorted.map(m => Math.floor(m.createdAt / MS_PER_DAY))).size
    const fillRate = daysWithEntries / totalDays

    // Inter-entry gaps in days
    const gaps: number[] = []
    for (let i = 1; i < sorted.length; i++) {
      gaps.push((sorted[i].createdAt - sorted[i - 1].createdAt) / MS_PER_DAY)
    }
    const avgGap = gaps.reduce((a, b) => a + b, 0) / gaps.length
    const variance = gaps.reduce((s, g) => s + Math.pow(g - avgGap, 2), 0) / gaps.length
    const stdDev = Math.sqrt(variance)

    // Regularity: 0 (chaotic gaps) → 1 (perfectly steady cadence)
    // Normalise std-dev against avg gap; cap at 2× avg = fully irregular
    const regularityScore = Math.max(0, 1 - stdDev / Math.max(avgGap * 2, 1))

    // Combine: fill rate (60%) + regularity (40%)
    const value = Math.min(fillRate * 0.6 + regularityScore * 0.4, 1)
    // Consistency needs a long observation window to be credible.
    // At 20 entries → ~39%, at 50 → ~71%, at 100 → ~92%
    const confidence = Math.min(1, 1 - Math.exp(-memories.length / 40))

    return {
      value,
      confidence,
      evidenceCount: memories.length,
      lastUpdated: Date.now(),
      topEvidenceIds: sorted.slice(-5).map(m => m.id)
    }
  }

  inferMotivationDrivers(memories: Memory[]): MotivationDriver[] {
    const themeScores: Record<string, { score: number; ids: Set<string> }> = {}

    Object.keys(MOTIVATION_THEMES).forEach(theme => {
      themeScores[theme] = { score: 0, ids: new Set() }
    })

    memories.forEach(m => {
      const text = m.content.toLowerCase()
      Object.entries(MOTIVATION_THEMES).forEach(([theme, keywords]) => {
        let matches = 0
        keywords.forEach(kw => { if (text.includes(kw)) matches++ })
        if (matches > 0) {
          themeScores[theme].score += (matches / keywords.length) * m.importance
          themeScores[theme].ids.add(m.id) // Use Set to prevent duplicate IDs
        }
      })
    })

    const maxScore = Math.max(...Object.values(themeScores).map(v => v.score), 0.01)

    return Object.entries(themeScores)
      .filter(([, v]) => v.score > 0)
      .map(([theme, v]) => ({
        id: uuid(),
        label: theme,
        description: this.describeMotivation(theme),
        strength: v.score / maxScore,
        evidenceIds: Array.from(v.ids).slice(0, 5) // Convert Set to Array for slicing
      }))
      .sort((a, b) => b.strength - a.strength)
      .slice(0, 6)
  }

  private describeMotivation(theme: string): string {
    const descriptions: Record<string, string> = {
      'Building Systems': 'Driven by a desire to create efficient, scalable systems that outlast individual effort.',
      'Creating Impact': 'Motivated by solving real problems and creating meaningful value for others.',
      'Financial Freedom': 'Pursuing financial independence as a foundation for other goals.',
      'Recognition': 'Energized by building a public presence and being known for work.',
      'Mastery': 'Deeply motivated by becoming exceptionally skilled in chosen domains.',
      'Autonomy': 'Values control over time, decisions, and direction above almost everything.',
      'Connection': 'Energized by building meaningful relationships and community.',
      'Growth': 'Driven by continuous self-improvement and reaching the next level.'
    }
    return descriptions[theme] || `Motivated by ${theme.toLowerCase()}.`
  }
}
