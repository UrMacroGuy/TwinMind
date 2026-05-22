import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './styles/globals.css'

async function bootstrap() {
  const env = (import.meta as unknown as { env: Record<string, string> }).env
  const clerkKey   = env?.VITE_CLERK_PUBLISHABLE_KEY
  const isElectron = typeof window !== 'undefined' && !!(window as Window & { api?: unknown }).api

  // ── Clerk mode (web + Google login) ─────────────────────────────────────────
  // API init is deferred to AuthGate (needs the signed-in user ID first).
  if (clerkKey && !isElectron) {
    const { ClerkProvider } = await import('@clerk/clerk-react')

    ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
      <React.StrictMode>
        <ClerkProvider publishableKey={clerkKey} afterSignOutUrl="/">
          <App />
        </ClerkProvider>
      </React.StrictMode>
    )
    return
  }

  // ── Non-Clerk web mode: init API synchronously before first render ───────────
  if (!isElectron) {
    try {
      const supabaseUrl = env?.VITE_SUPABASE_URL
      const supabaseKey = env?.VITE_SUPABASE_ANON_KEY
      const cfWorkerUrl = env?.VITE_CF_WORKER_URL

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      let api: any
      if (supabaseUrl && supabaseKey) {
        const { buildSupabaseWebApi } = await import('./lib/supabaseApi')
        api = await buildSupabaseWebApi()
      } else if (cfWorkerUrl) {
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
