import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './styles/globals.css'

async function bootstrap() {
  // In Electron, window.api is injected by the preload script before main.tsx runs.
  // On web (Vercel), we build the API entirely in-browser.
  if (typeof window !== 'undefined' && !(window as Window & { api?: unknown }).api) {
    try {
      // If Supabase env vars are set → use cloud-backed storage (persists across devices)
      // Otherwise → use sql.js + IndexedDB (device-local, still survives page reloads)
      const supabaseUrl = (import.meta as unknown as { env: Record<string, string> }).env?.VITE_SUPABASE_URL
      const supabaseKey = (import.meta as unknown as { env: Record<string, string> }).env?.VITE_SUPABASE_ANON_KEY

      let api: unknown
      if (supabaseUrl && supabaseKey) {
        const { buildSupabaseWebApi } = await import('./lib/supabaseApi')
        api = await buildSupabaseWebApi()
      } else {
        const { buildWebApi } = await import('./lib/webApi')
        api = await buildWebApi()
      }
      ;(window as Window & { api: unknown }).api = api
    } catch (err) {
      console.error('[TwinMind] Failed to initialize web API:', err)
      // Fallback — build base api so the app at least renders
      try {
        const { buildWebApi } = await import('./lib/webApi')
        ;(window as Window & { api: unknown }).api = await buildWebApi()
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
