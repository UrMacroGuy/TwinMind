export type ProjectStatus = 'active' | 'paused' | 'abandoned' | 'completed'
export type ProjectPhase = 'ideation' | 'planning' | 'building' | 'ui' | 'testing' | 'shipped'

export interface PhaseHistoryEntry {
  phase: ProjectPhase
  enteredAt: number
  exitedAt?: number
  note?: string
}

export interface Project {
  id: string
  name: string
  description: string
  status: ProjectStatus
  phase: ProjectPhase
  excitementScore: number     // 0.0–1.0
  phaseHistory: PhaseHistoryEntry[]
  tags: string[]
  startedAt: number
  updatedAt: number
  endedAt?: number
}

export interface CreateProjectInput {
  name: string
  description?: string
  status?: ProjectStatus
  phase?: ProjectPhase
  excitementScore?: number
  tags?: string[]
}

export interface UpdateProjectInput {
  name?: string
  description?: string
  status?: ProjectStatus
  phase?: ProjectPhase
  excitementScore?: number
  tags?: string[]
}

export interface ProjectAnalysis {
  totalProjects: number
  abandonedCount: number
  completedCount: number
  averagePhaseAtAbandon: ProjectPhase | null
  mostCommonAbandonPhase: ProjectPhase | null
  patterns: ProjectPattern[]
}

export interface ProjectPattern {
  title: string
  description: string
  affectedProjectIds: string[]
  frequency: number
}

export interface KnowledgeNode {
  id: string
  label: string
  type: 'goal' | 'habit' | 'project' | 'belief' | 'person' | 'skill' | 'outcome' | 'memory' | 'emotional_cluster' | 'unresolved_loop' | 'identity_anchor' | 'value_conflict'
  weight: number
  metadata: Record<string, unknown>
  createdAt: number
}

export interface KnowledgeEdge {
  id: string
  sourceId: string
  targetId: string
  relation: 'leads_to' | 'blocks' | 'supports' | 'contradicts' | 'requires' | 'related_to'
  weight: number
}

export interface KnowledgeGraphData {
  nodes: KnowledgeNode[]
  edges: KnowledgeEdge[]
}

export interface CreateNodeInput {
  label: string
  type: KnowledgeNode['type']
  weight?: number
  metadata?: Record<string, unknown>
}

export interface CreateEdgeInput {
  sourceId: string
  targetId: string
  relation: KnowledgeEdge['relation']
  weight?: number
}
