import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './styles/globals.css'

async function bootstrap() {
  if (typeof window !== 'undefined' && !(window as Window & { api?: unknown }).api) {
    const env = (import.meta as unknown as { env: Record<string, string> }).env
    const cfWorkerUrl = env?.VITE_CF_WORKER_URL

    console.info('[TwinMind] Initializing API — CF Worker URL:', cfWorkerUrl ? '✓ set' : '✗ not set')

    try {
      if (cfWorkerUrl) {
        // Cloudflare D1 + local sql.js — primary web backend
        const { buildCloudflareApi } = await import('./lib/cloudflareApi')
        ;(window as any).api = await buildCloudflareApi(cfWorkerUrl) // eslint-disable-line @typescript-eslint/no-explicit-any
      } else {
        // Local-only fallback (no sync) — dev mode without CF worker
        const { buildWebApi } = await import('./lib/webApi')
        ;(window as any).api = await buildWebApi() // eslint-disable-line @typescript-eslint/no-explicit-any
      }
      console.info('[TwinMind] API initialized successfully')
    } catch (err) {
      console.error('[TwinMind] Failed to initialize preferred API:', err)
      try {
        const { buildWebApi } = await import('./lib/webApi')
        ;(window as any).api = await buildWebApi() // eslint-disable-line @typescript-eslint/no-explicit-any
        console.info('[TwinMind] Fallback WebApi initialized')
      } catch (fallbackErr) {
        console.error('[TwinMind] All API initializations failed:', fallbackErr)
      }
    }
  }

  ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  )
}

bootstrap().catch(console.error)
