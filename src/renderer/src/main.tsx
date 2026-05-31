import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './styles/globals.css'
import { NVIDIA_API_KEY_STORAGE_KEY } from '../../shared/constants'

const env = (import.meta as unknown as { env: Record<string, string> }).env
const CF_WORKER_URL = env?.VITE_CF_WORKER_URL
const GEMINI_KEY_STORAGE_KEY = 'tm:gemini_api_key'
const LICENSE_STORAGE_KEY = 'tm:license_file'
const SYNC_CODE_STORAGE_KEY = 'tm:sync_code'
const SYNC_CONFIG_STORAGE_KEY = 'tm:sync_config'

function createSyncCode(): string {
  const segment = () => Math.random().toString(36).slice(2, 6).toUpperCase().padEnd(4, '0')
  return `ORIV-${segment()}-${segment()}-${segment()}-${segment()}`
}

function installBrowserPreloadShims(): void {
  if (typeof window === 'undefined') return
  const w = window as Window & typeof globalThis

  if (!w.geminiKey) {
    w.geminiKey = {
      set: async (apiKey: string) => {
        const trimmed = apiKey.trim()
        if (!trimmed) {
          localStorage.removeItem(GEMINI_KEY_STORAGE_KEY)
          return { success: true, active: false }
        }
        localStorage.setItem(GEMINI_KEY_STORAGE_KEY, trimmed)
        return { success: true, active: true }
      },
      hasKey: async () => ({ active: Boolean(localStorage.getItem(GEMINI_KEY_STORAGE_KEY)) }),
      clear: async () => {
        localStorage.removeItem(GEMINI_KEY_STORAGE_KEY)
        return { success: true }
      },
    }
  }

  if (!w.nvidiaKey) {
    w.nvidiaKey = {
      set: async (apiKey: string) => {
        const trimmed = apiKey.trim()
        if (!trimmed) {
          localStorage.removeItem(NVIDIA_API_KEY_STORAGE_KEY)
          await w.api?.inference.configureNvidia({ apiKey: '', enabled: false }).catch(() => false)
          return { success: true, active: false }
        }
        localStorage.setItem(NVIDIA_API_KEY_STORAGE_KEY, trimmed)
        await w.api?.inference.configureNvidia({ apiKey: trimmed, enabled: true }).catch(() => false)
        return { success: true, active: true }
      },
      hasKey: async () => {
        const active = Boolean(localStorage.getItem(NVIDIA_API_KEY_STORAGE_KEY))
        return { active, encrypted: false }
      },
      clear: async () => {
        localStorage.removeItem(NVIDIA_API_KEY_STORAGE_KEY)
        await w.api?.inference.configureNvidia({ apiKey: '', enabled: false }).catch(() => false)
        return { success: true }
      },
    }
  }

  const browserPreload = w as unknown as {
    licenseFile?: { read: () => Promise<unknown>; write: (data: unknown) => Promise<boolean> }
    syncCodeApi?: { get: () => Promise<string>; set: (code: string) => Promise<{ ok: boolean; error?: string }> }
    syncApi?: Record<string, (...args: unknown[]) => Promise<unknown>>
  }

  if (!browserPreload.licenseFile) {
    browserPreload.licenseFile = {
      read: async () => {
        const raw = localStorage.getItem(LICENSE_STORAGE_KEY)
        return raw ? JSON.parse(raw) as unknown : null
      },
      write: async (data: unknown) => {
        localStorage.setItem(LICENSE_STORAGE_KEY, JSON.stringify(data))
        return true
      },
    }
  }

  if (!browserPreload.syncCodeApi) {
    browserPreload.syncCodeApi = {
      get: async () => {
        let code = localStorage.getItem(SYNC_CODE_STORAGE_KEY)
        if (!code) {
          code = createSyncCode()
          localStorage.setItem(SYNC_CODE_STORAGE_KEY, code)
        }
        return code
      },
      set: async (code: string) => {
        const normalized = code.trim().toUpperCase()
        if (!normalized) return { ok: false, error: 'Sync code required' }
        localStorage.setItem(SYNC_CODE_STORAGE_KEY, normalized)
        return { ok: true }
      },
    }
  }

  if (!browserPreload.syncApi) {
    browserPreload.syncApi = {
      getConfig: async () => JSON.parse(localStorage.getItem(SYNC_CONFIG_STORAGE_KEY) ?? '{"enabled":false,"sessionId":""}') as unknown,
      configure: async (patch: unknown) => {
        const current = JSON.parse(localStorage.getItem(SYNC_CONFIG_STORAGE_KEY) ?? '{"enabled":false,"sessionId":""}') as Record<string, unknown>
        const next = { ...current, ...(typeof patch === 'object' && patch ? patch as Record<string, unknown> : {}) }
        localStorage.setItem(SYNC_CONFIG_STORAGE_KEY, JSON.stringify(next))
        return next
      },
      test: async () => ({ ok: false, error: 'Sync is available through the Cloudflare-backed API.' }),
      pullAll: async () => ({ imported: 0 }),
      pushAll: async () => ({ pushed: 0 }),
    }
  }

  if (!w.windowControls) {
    w.windowControls = {
      minimize: async () => undefined,
      maximize: async () => undefined,
      close: async () => undefined,
      isMaximized: async () => false,
    }
  }
}

async function bootstrap() {
  installBrowserPreloadShims()

  // Auth disabled — bootstrap API directly (no Clerk)
  if (typeof window !== 'undefined' && !(window as Window & { api?: unknown }).api) {
    try {
      if (CF_WORKER_URL) {
        const { buildCloudflareApi } = await import('./lib/cloudflareApi')
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ;(window as any).api = await buildCloudflareApi(CF_WORKER_URL)
      } else {
        const { buildWebApi } = await import('./lib/webApi')
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ;(window as any).api = await buildWebApi()
      }
      console.info('[Orivane] API initialized successfully')
    } catch (err) {
      console.error('[Orivane] Primary API init failed, trying fallback:', err)
      try {
        const { buildWebApi } = await import('./lib/webApi')
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ;(window as any).api = await buildWebApi()
        console.info('[Orivane] Fallback WebApi initialized')
      } catch (fallbackErr) {
        console.error('[Orivane] All API initializations failed:', fallbackErr)
      }
    }
  }

  // Render without ClerkProvider — auth re-enabled when custom domain is ready
  ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  )
}

bootstrap().catch(console.error)
