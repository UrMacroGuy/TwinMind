import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './styles/globals.css'

async function bootstrap() {
  // In Electron, window.api is injected by the preload script before main.tsx runs.
  // On web (Vercel), we build the API entirely in-browser.
  if (typeof window !== 'undefined' && !(window as Window & { api?: unknown }).api) {
    try {
      // Priority: Supabase (full cloud) → Cloudflare Workers+D1 (free edge) → sql.js+IndexedDB (local)
      const env = (import.meta as unknown as { env: Record<string, string> }).env
      const supabaseUrl = env?.VITE_SUPABASE_URL
      const supabaseKey = env?.VITE_SUPABASE_ANON_KEY
      const cfWorkerUrl = env?.VITE_CF_WORKER_URL

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      let api: any
      if (supabaseUrl && supabaseKey) {
        const { buildSupabaseWebApi } = await import('./lib/supabaseApi')
        api = await buildSupabaseWebApi()
      } else if (cfWorkerUrl) {
        // Free persistent backend: Cloudflare Workers + D1 (no account needed for users)
        const { buildCloudflareApi } = await import('./lib/cloudflareApi')
        api = await buildCloudflareApi(cfWorkerUrl)
      } else {
        const { buildWebApi } = await import('./lib/webApi')
        api = await buildWebApi()
      }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ;(window as any).api = api
    } catch (err) {
      console.error('[TwinMind] Failed to initialize web API:', err)
      // Fallback — build base api so the app at least renders
      try {
        const { buildWebApi } = await import('./lib/webApi')
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ;(window as any).api = await buildWebApi()
      } catch { /* give up gracefully */ }
    }
  }

  ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  )
}

bootstrap().catch(console.error)
