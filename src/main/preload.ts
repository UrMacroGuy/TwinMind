import { contextBridge, ipcRenderer } from 'electron'
import { IPC_CHANNELS, INFERENCE_CONFIGURE_NVIDIA } from '../shared/constants'
import type {
  CreateMemoryInput, MemoryFilter, UpdateMemoryInput,
  CreateProjectInput, UpdateProjectInput,
  CreateTimelineInput, CreateNodeInput, CreateEdgeInput
} from '../shared/types'

type ChatMessage = { role: 'user' | 'assistant'; content: string }

const api = {
  memory: {
    create: (input: CreateMemoryInput) =>
      ipcRenderer.invoke(IPC_CHANNELS.MEMORY_CREATE, input),
    list: (filter?: MemoryFilter) =>
      ipcRenderer.invoke(IPC_CHANNELS.MEMORY_LIST, filter),
    search: (query: string, limit?: number) =>
      ipcRenderer.invoke(IPC_CHANNELS.MEMORY_SEARCH, query, limit),
    update: (id: string, patch: UpdateMemoryInput) =>
      ipcRenderer.invoke(IPC_CHANNELS.MEMORY_UPDATE, id, patch),
    remove: (id: string) =>
      ipcRenderer.invoke(IPC_CHANNELS.MEMORY_DELETE, id),
    link: (fromId: string, toId: string) =>
      ipcRenderer.invoke(IPC_CHANNELS.MEMORY_LINK, fromId, toId)
  },

  twin: {
    getProfile: () =>
      ipcRenderer.invoke(IPC_CHANNELS.TWIN_GET_PROFILE),
    recompute: () =>
      ipcRenderer.invoke(IPC_CHANNELS.TWIN_RECOMPUTE),
    getInsights: () =>
      ipcRenderer.invoke(IPC_CHANNELS.TWIN_GET_INSIGHTS),
    chat: (message: string, history: ChatMessage[]) =>
      ipcRenderer.invoke(IPC_CHANNELS.TWIN_CHAT, message, history),
    refreshInsights: () =>
      ipcRenderer.invoke(IPC_CHANNELS.TWIN_REFRESH_INSIGHTS)
  },

  inference: {
    simulateFuture: (scenario: string) =>
      ipcRenderer.invoke(IPC_CHANNELS.INFERENCE_FUTURE, scenario),
    simulatePast: (scenario: string, period: string) =>
      ipcRenderer.invoke(IPC_CHANNELS.INFERENCE_PAST, scenario, period),
    debate: (topic: string) =>
      ipcRenderer.invoke(IPC_CHANNELS.INFERENCE_DEBATE, topic),
    detectBlindSpots: () =>
      ipcRenderer.invoke(IPC_CHANNELS.INFERENCE_BLIND_SPOTS),
    getPatterns: () =>
      ipcRenderer.invoke(IPC_CHANNELS.INFERENCE_PATTERNS),
    configureNvidia: (config: { apiKey: string; enabled: boolean }) =>
      ipcRenderer.invoke(INFERENCE_CONFIGURE_NVIDIA, config)
  },

  projects: {
    list: () =>
      ipcRenderer.invoke(IPC_CHANNELS.PROJECT_LIST),
    create: (input: CreateProjectInput) =>
      ipcRenderer.invoke(IPC_CHANNELS.PROJECT_CREATE, input),
    update: (id: string, patch: UpdateProjectInput) =>
      ipcRenderer.invoke(IPC_CHANNELS.PROJECT_UPDATE, id, patch),
    remove: (id: string) =>
      ipcRenderer.invoke(IPC_CHANNELS.PROJECT_DELETE, id),
    getAnalysis: () =>
      ipcRenderer.invoke(IPC_CHANNELS.PROJECT_ANALYSIS)
  },

  timeline: {
    list: () =>
      ipcRenderer.invoke(IPC_CHANNELS.TIMELINE_LIST),
    create: (input: CreateTimelineInput) =>
      ipcRenderer.invoke(IPC_CHANNELS.TIMELINE_CREATE, input),
    getGrowthTrend: (memories?: unknown[]) =>
      ipcRenderer.invoke(IPC_CHANNELS.TIMELINE_GROWTH, memories),
    autoGenerate: () =>
      ipcRenderer.invoke(IPC_CHANNELS.TIMELINE_AUTO_GENERATE),
  },

  graph: {
    getData: () =>
      ipcRenderer.invoke(IPC_CHANNELS.GRAPH_DATA),
    addNode: (node: CreateNodeInput) =>
      ipcRenderer.invoke(IPC_CHANNELS.GRAPH_ADD_NODE, node),
    addEdge: (edge: CreateEdgeInput) =>
      ipcRenderer.invoke(IPC_CHANNELS.GRAPH_ADD_EDGE, edge),
    removeNode: (id: string) =>
      ipcRenderer.invoke(IPC_CHANNELS.GRAPH_REMOVE_NODE, id),
    rebuild: () =>
      ipcRenderer.invoke(IPC_CHANNELS.GRAPH_REBUILD),
    autoBuild: () =>
      ipcRenderer.invoke(IPC_CHANNELS.GRAPH_AUTO_BUILD)
  },

  blindspots: {
    getResolved: () =>
      ipcRenderer.invoke(IPC_CHANNELS.BLINDSPOT_GET_RESOLVED),
    resolve: (spot: { title: string; type: string; description: string }) =>
      ipcRenderer.invoke(IPC_CHANNELS.BLINDSPOT_RESOLVE, spot),
    unresolve: (title: string) =>
      ipcRenderer.invoke(IPC_CHANNELS.BLINDSPOT_UNRESOLVE, title)
  },

  goals: {
    analyze: () =>
      ipcRenderer.invoke(IPC_CHANNELS.GOAL_ANALYZE)
  },

  digest: {
    generate: () =>
      ipcRenderer.invoke(IPC_CHANNELS.DIGEST_GENERATE),
    list: () =>
      ipcRenderer.invoke(IPC_CHANNELS.DIGEST_LIST)
  }
}

// ── Auth ──────────────────────────────────────────────────────────────────────
contextBridge.exposeInMainWorld('authApi', {
  check:    ()                                  => ipcRenderer.invoke('auth:check'),
  register: (username: string, pw: string)      => ipcRenderer.invoke('auth:register', username, pw),
  login:    (username: string, pw: string)      => ipcRenderer.invoke('auth:login',    username, pw),
  logout:   ()                                  => ipcRenderer.invoke('auth:logout'),
  session:  ()                                  => ipcRenderer.invoke('auth:session'),
})

// ── Sync (multi-device) ────────────────────────────────────────────────────────
const syncApi = {
  getConfig:  ()                    => ipcRenderer.invoke('sync:getConfig'),
  configure:  (patch: object)       => ipcRenderer.invoke('sync:configure', patch),
  test:       ()                    => ipcRenderer.invoke('sync:test'),
  pullAll:    ()                    => ipcRenderer.invoke('sync:pullAll'),
  pushAll:    ()                    => ipcRenderer.invoke('sync:pushAll'),
}

contextBridge.exposeInMainWorld('api', api)
contextBridge.exposeInMainWorld('syncApi', syncApi)

// NVIDIA key management — write-only from renderer perspective.
// The key is stored in OS-level encrypted storage (safeStorage).
// The renderer can SET or CLEAR the key, and query whether one is active.
// The actual key value is NEVER returned to the renderer.
contextBridge.exposeInMainWorld('nvidiaKey', {
  set:    (apiKey: string)  => ipcRenderer.invoke('nvidia:set-key', apiKey),
  hasKey: ()                => ipcRenderer.invoke('nvidia:has-key'),
  clear:  ()                => ipcRenderer.invoke('nvidia:clear-key'),
})

// License file storage (userData directory — permanent, not cleared with localStorage)
contextBridge.exposeInMainWorld('licenseFile', {
  read:  () => ipcRenderer.invoke('license:read'),
  write: (data: unknown) => ipcRenderer.invoke('license:write', data),
})

// Window controls (exposed separately so they work from any page)
contextBridge.exposeInMainWorld('windowControls', {
  minimize:    () => ipcRenderer.invoke('window:minimize'),
  maximize:    () => ipcRenderer.invoke('window:maximize'),
  close:       () => ipcRenderer.invoke('window:close'),
  isMaximized: () => ipcRenderer.invoke('window:isMaximized'),
})

export type TwinMindAPI = typeof api
