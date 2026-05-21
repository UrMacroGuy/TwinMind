import { contextBridge, ipcRenderer } from 'electron'
import { IPC_CHANNELS } from '../shared/constants'
import type {
  CreateMemoryInput, MemoryFilter, UpdateMemoryInput,
  CreateProjectInput, UpdateProjectInput,
  CreateTimelineInput, CreateNodeInput, CreateEdgeInput
} from '../shared/types'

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
      ipcRenderer.invoke(IPC_CHANNELS.MEMORY_LINK, fromId, toId),
    getIndexerStatus: () =>
      ipcRenderer.invoke(IPC_CHANNELS.MEMORY_GET_INDEXER_STATUS)
  },

  twin: {
    getProfile: () => ipcRenderer.invoke(IPC_CHANNELS.TWIN_GET_PROFILE),
    recompute: () => ipcRenderer.invoke(IPC_CHANNELS.TWIN_RECOMPUTE),
    getInsights: () => ipcRenderer.invoke(IPC_CHANNELS.TWIN_GET_INSIGHTS),
    getThinkingStyle: () => ipcRenderer.invoke(IPC_CHANNELS.TWIN_GET_THINKING_STYLE)
  },

  inference: {
    simulateFuture: (scenario: string) =>
      ipcRenderer.invoke(IPC_CHANNELS.INFERENCE_FUTURE, scenario),
    simulatePast: (scenario: string, period: string) =>
      ipcRenderer.invoke(IPC_CHANNELS.INFERENCE_PAST, scenario, period),
    debate: (topic: string) =>
      ipcRenderer.invoke(IPC_CHANNELS.INFERENCE_DEBATE, topic),
    detectBlindSpots: () => ipcRenderer.invoke(IPC_CHANNELS.INFERENCE_BLIND_SPOTS),
    getPatterns: () => ipcRenderer.invoke(IPC_CHANNELS.INFERENCE_PATTERNS)
  },

  projects: {
    list: () => ipcRenderer.invoke(IPC_CHANNELS.PROJECT_LIST),
    create: (input: CreateProjectInput) =>
      ipcRenderer.invoke(IPC_CHANNELS.PROJECT_CREATE, input),
    update: (id: string, patch: UpdateProjectInput) =>
      ipcRenderer.invoke(IPC_CHANNELS.PROJECT_UPDATE, id, patch),
    remove: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.PROJECT_DELETE, id),
    getAnalysis: () => ipcRenderer.invoke(IPC_CHANNELS.PROJECT_ANALYSIS)
  },

  timeline: {
    list: () => ipcRenderer.invoke(IPC_CHANNELS.TIMELINE_LIST),
    create: (input: CreateTimelineInput) =>
      ipcRenderer.invoke(IPC_CHANNELS.TIMELINE_CREATE, input),
    getGrowthTrend: (memories?: unknown[]) =>
      ipcRenderer.invoke(IPC_CHANNELS.TIMELINE_GROWTH, memories),
    autoGenerate: () => ipcRenderer.invoke(IPC_CHANNELS.TIMELINE_AUTO_GENERATE)
  },

  graph: {
    getData: () => ipcRenderer.invoke(IPC_CHANNELS.GRAPH_DATA),
    addNode: (node: CreateNodeInput) =>
      ipcRenderer.invoke(IPC_CHANNELS.GRAPH_ADD_NODE, node),
    addEdge: (edge: CreateEdgeInput) =>
      ipcRenderer.invoke(IPC_CHANNELS.GRAPH_ADD_EDGE, edge),
    removeNode: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.GRAPH_REMOVE_NODE, id),
    rebuild: () => ipcRenderer.invoke(IPC_CHANNELS.GRAPH_REBUILD),
    autoBuild: () => ipcRenderer.invoke(IPC_CHANNELS.GRAPH_AUTO_BUILD)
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

contextBridge.exposeInMainWorld('api', api)

// Persistent license storage in Electron's userData directory.
contextBridge.exposeInMainWorld('licenseFile', {
  read: () => ipcRenderer.invoke('license:read'),
  write: (data: unknown) => ipcRenderer.invoke('license:write', data)
})

// Window controls for the frameless desktop shell.
contextBridge.exposeInMainWorld('windowControls', {
  minimize: () => ipcRenderer.invoke('window:minimize'),
  maximize: () => ipcRenderer.invoke('window:maximize'),
  close: () => ipcRenderer.invoke('window:close'),
  isMaximized: () => ipcRenderer.invoke('window:isMaximized')
})

export type TwinMindAPI = typeof api
