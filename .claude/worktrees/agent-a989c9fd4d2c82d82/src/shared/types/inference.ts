import type { Memory } from './memory'

export interface SimulationResult {
  scenario: string
  likelyAction: string
  reasoning: string
  alternativePath: string
  confidence: number          // 0.0–1.0
  evidenceMemories: Memory[]
  traitInfluences: TraitInfluence[]
  patternInfluences: string[]
  generatedAt: number
}

export interface TraitInfluence {
  traitName: string
  traitValue: number
  influence: string           // human-readable explanation
}

export interface HistoricalSnapshot {
  period: string              // e.g. '2025-Q1'
  traits: Record<string, number>
  dominantPatterns: string[]
  beliefs: string[]
}

export interface PastSimulationResult {
  scenario: string
  period: string
  historicalAction: string
  historicalReasoning: string
  currentAction: string
  currentReasoning: string
  growthDelta: string[]       // what changed between then and now
  beliefShifts: BeliefShift[]
  confidence: number
}

export interface BeliefShift {
  belief: string
  then: string
  now: string
}

export interface DebateResult {
  topic: string
  currentSelf: DebateArgument[]
  futureSelf: DebateArgument[]
  synthesisNote: string
  confidence: number
}

export interface DebateArgument {
  point: string
  reasoning: string
  evidenceIds: string[]
}

export interface GrowthTrend {
  period: string
  growthScore: number
  keyMilestone?: string
}
