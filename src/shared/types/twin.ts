export interface TraitScore {
  value: number           // 0.0–1.0 (higher = more of the trait)
  confidence: number      // 0.0–1.0
  evidenceCount: number
  lastUpdated: number     // unix ms
  topEvidenceIds: string[]
}

export interface PersonalityTraits {
  analyticalVsImpulsive: TraitScore  // 1 = highly analytical, 0 = highly impulsive
  optimism: TraitScore               // 1 = highly optimistic
  riskTolerance: TraitScore          // 1 = high risk tolerance
  socialTendency: TraitScore         // 1 = extroverted
  consistency: TraitScore            // 1 = very consistent
  curiosity: TraitScore              // 1 = highly curious
  discipline: TraitScore             // 1 = highly disciplined
  creativity: TraitScore             // 1 = highly creative
}

export interface MotivationDriver {
  id: string
  label: string
  description: string
  strength: number        // 0.0–1.0
  evidenceIds: string[]
}

export interface BehaviorPattern {
  id: string
  title: string
  description: string
  frequency: number       // occurrences per month (estimated)
  firstSeen: number       // unix ms
  lastSeen: number
  evidenceIds: string[]
  tags: string[]
  type: 'recurring' | 'cycle' | 'trigger' | 'tendency'
}

export type EvidenceConfidence = 'low' | 'medium' | 'high'

export interface BlindSpot {
  id: string
  title: string
  description: string
  type: 'repeated_mistake' | 'ignored_pattern' | 'self_contradiction' | 'bias' | 'cycle'
  severity: number        // 0.0–1.0
  confidence?: number
  confidenceLabel?: EvidenceConfidence
  reasoning?: string
  evidenceSummary?: string
  relatedMemoryIds?: string[]
  detector?: string
  evidenceIds: string[]
  evidenceQuotes?: string[]  // key quotes from EvidenceLinker
  detectedAt: number
}

export interface ContradictionSignal {
  id: string
  title: string
  statedValue: string
  observedPattern: string
  reasoning: string
  confidence: number
  confidenceLabel: EvidenceConfidence
  evidenceIds: string[]
  createdAt: number
}

export interface LongitudinalSignal {
  id: string
  title: string
  metric: 'emotional_drift' | 'motivation_cycle' | 'discipline_shift' | 'burnout_phase' | 'social_shift' | 'optimism_change'
  direction: 'rising' | 'falling' | 'volatile' | 'stable'
  description: string
  confidence: number
  evidenceIds: string[]
  firstSeen: number
  lastSeen: number
}

export interface ThinkingStyleScore {
  style: string
  score: number     // 0.0–1.0, relative to dominant style
  description: string
}

export interface ThinkingStyle {
  dominant: string
  styles: ThinkingStyleScore[]
  confidence: number
  evidenceIds: string[]
}

export interface TwinProfile {
  id: string
  personalityTraits: PersonalityTraits
  behaviorPatterns: BehaviorPattern[]
  motivationDrivers: MotivationDriver[]
  blindSpots: BlindSpot[]
  growthScore: number     // 0–100
  evidenceCount: number
  confidence: number      // overall twin confidence 0–1
  updatedAt: number
}

export interface ResolvedBlindSpot {
  title: string
  type: BlindSpot['type']
  description: string
  resolvedAt: number
}

export interface DigestMemoryEntry {
  id: string
  content: string
  type: string
  createdAt: number
  importance: number
  emotionScore: number
}

export interface WeeklyDigest {
  id: string
  weekStart: number              // unix ms — start of rolling 7-day window
  weekEnd: number                // unix ms — moment digest was generated
  memoriesLogged: number
  memoriesByType: Record<string, number>
  newBlindSpotsCount: number
  topTheme: string | null
  topThemeCount: number
  insightOfTheWeek: string
  streakDays: number
  generatedAt: number
  topMemories: DigestMemoryEntry[]  // actual memory entries, sorted by importance
  // ── Enriched fields (computed/AI) ───────────────────────────────────────
  avgEmotionScore?: number        // avg emotionScore of week memories (-1 to +1)
  moodSummary?: string            // short label e.g. "Energized", "Stressed", "Neutral"
  personalRecommendation?: string // AI-generated 1-2 sentence personalised action tip
  keyWin?: string                 // highest-importance memory content snippet
  focusAreas?: string[]           // top 3 themes for next week
}

// ── Knowledge Graph AI Analysis ──────────────────────────────────────────────

export interface GraphInsight {
  type: 'strength' | 'gap' | 'conflict' | 'pattern' | 'recommendation'
  title: string
  body: string
  relatedNodes?: string[]
}

export interface GraphAnalysis {
  summary: string
  insights: GraphInsight[]
  dominantTheme: string
  orphanedGoals: string[]
  generatedAt: number
}

export interface Insight {
  id: string
  title: string
  body: string
  type: 'pattern' | 'growth' | 'risk' | 'strength' | 'prediction'
  confidence: number
  evidenceIds: string[]
  createdAt: number
}
