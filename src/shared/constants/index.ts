export const DB_NAME = 'twinmind.db'

export const TWIN_PROFILE_ID = 'default'

export const MEMORY_TYPES = [
  'chat', 'journal', 'goal', 'decision', 'reflection',
  'conflict', 'lesson', 'fear', 'breakthrough', 'relationship',
  'burnout', 'goal_progress', 'contradiction', 'self_observation',
  'habit', 'note', 'project_update', 'upload', 'conversation'
] as const

export const CORE_MEMORY_TYPES = [
  'reflection',
  'decision',
  'conflict',
  'lesson',
  'fear',
  'breakthrough',
  'relationship',
  'burnout',
  'goal_progress',
  'contradiction',
  'self_observation'
] as const

export const MEMORY_TYPE_LABELS: Record<string, string> = {
  chat: 'Chat',
  journal: 'Journal',
  goal: 'Goal',
  decision: 'Decision',
  reflection: 'Reflection',
  conflict: 'Conflict',
  lesson: 'Lesson',
  fear: 'Fear',
  breakthrough: 'Breakthrough',
  relationship: 'Relationship',
  burnout: 'Burnout',
  goal_progress: 'Goal progress',
  contradiction: 'Contradiction',
  self_observation: 'Self-observation',
  habit: 'Habit',
  note: 'Note',
  project_update: 'Project update',
  upload: 'Upload',
  conversation: 'Conversation'
}

export const EMOTIONAL_TAGS = [
  'anxious',
  'calm',
  'energized',
  'lonely',
  'resentful',
  'hopeful',
  'ashamed',
  'proud',
  'afraid',
  'relieved',
  'overwhelmed',
  'misunderstood'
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
  GRAPH_ANALYZE: 'graph:analyze',
  GRAPH_EXPLAIN_NODE: 'graph:explain-node',

  TWIN_GET_THINKING_STYLE: 'twin:get-thinking-style',

  TIMELINE_AUTO_GENERATE: 'timeline:auto-generate',

  BLINDSPOT_RESOLVE:      'blindspot:resolve',
  BLINDSPOT_GET_RESOLVED: 'blindspot:get-resolved',
  BLINDSPOT_UNRESOLVE:    'blindspot:unresolve',

  GOAL_ANALYZE: 'goal:analyze',
  GOAL_USER_LIST:       'goal:user-list',
  GOAL_USER_CREATE:     'goal:user-create',
  GOAL_USER_UPDATE:     'goal:user-update',
  GOAL_USER_DELETE:     'goal:user-delete',
  GOAL_USER_ADD_UPDATE: 'goal:user-add-update',

  DIGEST_GENERATE: 'digest:generate',
  DIGEST_LIST:     'digest:list',

  MEMORY_STREAK: 'memory:streak',

  TWIN_CHAT: 'twin:chat',

  TWIN_REFRESH_INSIGHTS: 'twin:refresh-insights',

  TWINTALK_CHAT:      'twintalk:chat',
  TWINTALK_OPEN_FILE: 'twintalk:open-file',
} as const

export const CONFIDENCE_THRESHOLDS = {
  LOW: 0.3,
  MEDIUM: 0.6,
  HIGH: 0.85
}

export const MIN_MEMORIES_FOR_INFERENCE = 5
export const TWIN_CHAT_MIN_MEMORIES = 20

export const EMBEDDING_REBUILD_DEBOUNCE_MS = 2000

// Legacy Ollama constants — kept so Settings imports don't break during transition
export const OLLAMA_DEFAULT_URL = 'http://localhost:11434'
export const OLLAMA_DEFAULT_MODEL = 'llama3'

// ── NVIDIA AI (OpenAI-compatible API) ─────────────────────────────────────────
export const NVIDIA_API_URL = 'https://integrate.api.nvidia.com/v1'
export const NVIDIA_DEFAULT_MODEL = 'meta/llama-3.1-8b-instruct'
export const NVIDIA_API_KEY_STORAGE_KEY = 'tm:nvidia_api_key'

// IPC channel for sending NVIDIA config from renderer → main
export const INFERENCE_CONFIGURE_NVIDIA = 'inference:configure-nvidia'

// ── Google Gemini (Twin Talk) ─────────────────────────────────────────────────
export const GEMINI_DEFAULT_MODEL = 'gemini-2.5-flash'
