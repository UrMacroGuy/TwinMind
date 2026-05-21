export const DB_NAME = 'twinmind.db'

export const TWIN_PROFILE_ID = 'default'

export const MEMORY_TYPES = [
  'chat', 'journal', 'goal', 'decision', 'reflection',
  'habit', 'note', 'project_update', 'upload', 'conversation'
] as const

export const TRAIT_LABELS: Record<string, string> = {
  analyticalVsImpulsive: 'Analytical Thinking',
  optimism: 'Optimism',
  riskTolerance: 'Risk Tolerance',
  socialTendency: 'Social Energy',
  consistency: 'Consistency',
  curiosity: 'Curiosity',
  discipline: 'Discipline',
  creativity: 'Creativity'
}

export const TRAIT_DESCRIPTIONS: Record<string, [string, string]> = {
  analyticalVsImpulsive: ['Impulsive', 'Analytical'],
  optimism: ['Pessimistic', 'Optimistic'],
  riskTolerance: ['Risk-Averse', 'Risk-Tolerant'],
  socialTendency: ['Introverted', 'Extroverted'],
  consistency: ['Variable', 'Consistent'],
  curiosity: ['Focused', 'Curious'],
  discipline: ['Flexible', 'Disciplined'],
  creativity: ['Conventional', 'Creative']
}

export const IPC_CHANNELS = {
  MEMORY_CREATE: 'memory:create',
  MEMORY_LIST: 'memory:list',
  MEMORY_SEARCH: 'memory:search',
  MEMORY_UPDATE: 'memory:update',
  MEMORY_DELETE: 'memory:delete',
  MEMORY_LINK: 'memory:link',

  TWIN_GET_PROFILE: 'twin:get-profile',
  TWIN_RECOMPUTE: 'twin:recompute',
  TWIN_GET_INSIGHTS: 'twin:get-insights',

  INFERENCE_FUTURE: 'inference:future',
  INFERENCE_PAST: 'inference:past',
  INFERENCE_DEBATE: 'inference:debate',
  INFERENCE_BLIND_SPOTS: 'inference:blind-spots',
  INFERENCE_PATTERNS: 'inference:patterns',

  PROJECT_LIST: 'project:list',
  PROJECT_CREATE: 'project:create',
  PROJECT_UPDATE: 'project:update',
  PROJECT_DELETE: 'project:delete',
  PROJECT_ANALYSIS: 'project:analysis',

  TIMELINE_LIST: 'timeline:list',
  TIMELINE_CREATE: 'timeline:create',
  TIMELINE_GROWTH: 'timeline:growth',

  MEMORY_GET_INDEXER_STATUS: 'memory:indexer-status',

  GRAPH_DATA: 'graph:data',
  GRAPH_ADD_NODE: 'graph:add-node',
  GRAPH_ADD_EDGE: 'graph:add-edge',
  GRAPH_REMOVE_NODE: 'graph:remove-node',
  GRAPH_REBUILD: 'graph:rebuild',
  GRAPH_AUTO_BUILD: 'graph:auto-build',

  TWIN_GET_THINKING_STYLE: 'twin:get-thinking-style',

  TIMELINE_AUTO_GENERATE: 'timeline:auto-generate',

  BLINDSPOT_RESOLVE:      'blindspot:resolve',
  BLINDSPOT_GET_RESOLVED: 'blindspot:get-resolved',
  BLINDSPOT_UNRESOLVE:    'blindspot:unresolve',

  GOAL_ANALYZE: 'goal:analyze',

  DIGEST_GENERATE: 'digest:generate',
  DIGEST_LIST:     'digest:list',

  MEMORY_STREAK: 'memory:streak'
} as const

export const CONFIDENCE_THRESHOLDS = {
  LOW: 0.3,
  MEDIUM: 0.6,
  HIGH: 0.85
}

export const MIN_MEMORIES_FOR_INFERENCE = 5

export const EMBEDDING_REBUILD_DEBOUNCE_MS = 2000

export const OLLAMA_DEFAULT_URL = 'http://localhost:11434'
export const OLLAMA_DEFAULT_MODEL = 'llama3'
