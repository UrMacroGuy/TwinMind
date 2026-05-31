// ── User-defined Goal Tracking ────────────────────────────────────────────────

export interface UserGoalUpdate {
  id: string
  note: string
  progress: number  // 0-100 at time of update
  createdAt: number
}

export interface UserGoal {
  id: string
  title: string
  description: string
  targetDate?: number       // unix ms, optional deadline
  status: 'active' | 'completed' | 'paused'
  progress: number          // 0-100
  updates: UserGoalUpdate[]
  createdAt: number
  updatedAt: number
}

// ─────────────────────────────────────────────────────────────────────────────

export type MemoryType =
  | 'chat'
  | 'journal'
  | 'goal'
  | 'decision'
  | 'reflection'
  | 'conflict'
  | 'lesson'
  | 'fear'
  | 'breakthrough'
  | 'relationship'
  | 'burnout'
  | 'goal_progress'
  | 'contradiction'
  | 'self_observation'
  | 'habit'
  | 'note'
  | 'project_update'
  | 'upload'
  | 'conversation'

export interface Memory {
  id: string
  content: string
  type: MemoryType
  importance: number          // 0.0–1.0
  emotionScore: number        // -1.0 (negative) to +1.0 (positive)
  confidence: number          // 0.0–1.0
  tags: string[]
  source: string              // 'manual' | 'import' | 'auto'
  embedding?: number[]        // TF-IDF vector, optional (computed async)
  linkedMemoryIds: string[]
  metadata: Record<string, unknown>
  createdAt: number           // unix ms
  updatedAt: number
}

export interface CreateMemoryInput {
  content: string
  type: MemoryType
  importance?: number
  emotionScore?: number
  confidence?: number
  tags?: string[]
  source?: string
  metadata?: Record<string, unknown>
}

export interface UpdateMemoryInput {
  content?: string
  type?: MemoryType
  importance?: number
  emotionScore?: number
  confidence?: number
  tags?: string[]
  metadata?: Record<string, unknown>
}

export interface MemoryFilter {
  type?: MemoryType | MemoryType[]
  tags?: string[]
  minImportance?: number
  minEmotionScore?: number
  maxEmotionScore?: number
  fromDate?: number
  toDate?: number
  limit?: number
  offset?: number
}

export interface MemorySearchResult {
  memory: Memory
  score: number   // cosine similarity 0–1
}
