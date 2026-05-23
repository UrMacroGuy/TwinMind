import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './styles/globals.css'

async function bootstrap() {
  if (typeof window !== 'undefined' && !(window as Window & { api?: unknown }).api) {
    const env = (import.meta as unknown as { env: Record<string, string> }).env
    const supabaseUrl = env?.VITE_SUPABASE_URL
    const supabaseKey = env?.VITE_SUPABASE_ANON_KEY
    const cfWorkerUrl = env?.VITE_CF_WORKER_URL

    console.info('[TwinMind] Initializing API — CF Worker URL:', cfWorkerUrl ? '✓ set' : '✗ not set')

    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      let api: any
      if (supabaseUrl && supabaseKey) {
        const { buildSupabaseWebApi } = await import('./lib/supabaseApi')
        api = await buildSupabaseWebApi()
      } else if (cfWorkerUrl) {
        // buildCloudflareApi is resilient — it NEVER throws even if sql.js/WASM fails.
        // It degrades to pure CF D1 mode automatically.
        const { buildCloudflareApi } = await import('./lib/cloudflareApi')
        api = await buildCloudflareApi(cfWorkerUrl)
      } else {
        const { buildWebApi } = await import('./lib/webApi')
        api = await buildWebApi()
      }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ;(window as any).api = api
      console.info('[TwinMind] API initialized successfully')
    } catch (err) {
      console.error('[TwinMind] Failed to initialize preferred API:', err)
      // Fallback: try the local WebApi (IndexedDB + sql.js)
      // Note: if WASM is the problem, this will also fail — that's OK,
      // the CF API above is already resilient and should have succeeded.
      try {
        const { buildWebApi } = await import('./lib/webApi')
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ;(window as any).api = await buildWebApi()
        console.info('[TwinMind] Fallback WebApi initialized')
      } catch (fallbackErr) {
        console.error('[TwinMind] All API initializations failed:', fallbackErr)
        // window.api remains undefined — pages will show errors when trying to use it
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
