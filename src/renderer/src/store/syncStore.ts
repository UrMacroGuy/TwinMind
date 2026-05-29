/**
 * syncStore — client-side state for multi-device sync UI.
 * The actual sync logic lives in the main process (SyncService).
 * This store mirrors config from the main process and tracks UI-only state.
 */
import { create } from 'zustand'

export interface SyncConfig {
  enabled:      boolean
  workerUrl:    string
  sessionId:    string   // oriv sync code (e.g. oriv-a1b2-c3d4-e5f6-f7a8)
  lastPushedAt: number
  lastPulledAt: number
}

interface SyncState extends SyncConfig {
  isSyncing:    boolean
  syncError:    string | null
  testResult:   { ok: boolean; latencyMs?: number; error?: string } | null

  // Load config from main process
  load: () => Promise<void>

  // Save a partial config update
  configure: (patch: Partial<SyncConfig>) => Promise<void>

  // Test the connection
  test: () => Promise<void>

  // Full bidirectional sync: push then pull
  syncNow: () => Promise<{ imported: number; pushed: number }>
}

const api = () => (window as unknown as { syncApi: Record<string, (...a: unknown[]) => Promise<unknown>> }).syncApi

export const useSyncStore = create<SyncState>((set, get) => ({
  enabled:      false,
  workerUrl:    '',
  sessionId:    '',
  lastPushedAt: 0,
  lastPulledAt: 0,
  isSyncing:    false,
  syncError:    null,
  testResult:   null,

  load: async () => {
    try {
      const cfg = await api().getConfig() as SyncConfig
      set({ ...cfg, syncError: null })
    } catch { /* ignore */ }
  },

  configure: async (patch) => {
    try {
      const cfg = await api().configure(patch) as SyncConfig
      set({ ...cfg, syncError: null })
    } catch (e) {
      set({ syncError: String(e) })
    }
  },

  test: async () => {
    set({ isSyncing: true, testResult: null, syncError: null })
    try {
      const result = await api().test() as { ok: boolean; latencyMs?: number; error?: string }
      set({ testResult: result })
    } catch (e) {
      set({ testResult: { ok: false, error: String(e) } })
    } finally {
      set({ isSyncing: false })
    }
  },

  syncNow: async () => {
    set({ isSyncing: true, syncError: null })
    try {
      const [pushRes, pullRes] = await Promise.all([
        api().pushAll() as Promise<{ ok: boolean; pushed: number; error?: string }>,
        api().pullAll() as Promise<{ ok: boolean; imported: number; error?: string }>,
      ])

      const err = (!pushRes.ok ? pushRes.error : null) ?? (!pullRes.ok ? pullRes.error : null)
      if (err) set({ syncError: err })

      // Reload timestamps
      await get().load()

      return {
        pushed:   pushRes.pushed  ?? 0,
        imported: pullRes.imported ?? 0,
      }
    } catch (e) {
      set({ syncError: String(e) })
      return { pushed: 0, imported: 0 }
    } finally {
      set({ isSyncing: false })
    }
  },
}))
