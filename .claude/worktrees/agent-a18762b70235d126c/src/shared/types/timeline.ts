export type TimelineEntryType = 'milestone' | 'shift' | 'habit' | 'project' | 'belief' | 'growth'

export interface TimelineEntry {
  id: string
  title: string
  description: string
  period: string              // '2025-Q1' | '2026-03' | '2026'
  type: TimelineEntryType
  significance: number        // 0.0–1.0
  tags: string[]
  evidenceIds: string[]       // linked memory ids
  createdAt: number
}

export interface CreateTimelineInput {
  title: string
  description: string
  period: string
  type: TimelineEntryType
  significance?: number
  tags?: string[]
  evidenceIds?: string[]
}
