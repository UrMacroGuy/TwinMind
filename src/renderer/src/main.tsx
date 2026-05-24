import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './styles/globals.css'

const env = (import.meta as unknown as { env: Record<string, string> }).env
const CLERK_KEY     = env?.VITE_CLERK_PUBLISHABLE_KEY
const CF_WORKER_URL = env?.VITE_CF_WORKER_URL

async function bootstrap() {
  /**
   * API bootstrap strategy:
   *  • Clerk key present  → AuthGate owns API init (fires AFTER sign-in so
   *    window.api is always initialised with the real Clerk user ID)
   *  • No Clerk key       → Electron / anonymous web — init immediately
   */
  if (!CLERK_KEY && typeof window !== 'undefined' && !(window as Window & { api?: unknown }).api) {
    console.info('[TwinMind] No Clerk key — bootstrapping API directly')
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
      console.info('[TwinMind] API initialized successfully')
    } catch (err) {
      console.error('[TwinMind] Primary API init failed, trying fallback:', err)
      try {
        const { buildWebApi } = await import('./lib/webApi')
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ;(window as any).api = await buildWebApi()
        console.info('[TwinMind] Fallback WebApi initialized')
      } catch (fallbackErr) {
        console.error('[TwinMind] All API initializations failed:', fallbackErr)
      }
    }
  }

  // ── Render ──────────────────────────────────────────────────────────────────

  if (CLERK_KEY) {
    // Web / Cloudflare Pages mode — wrap everything in ClerkProvider.
    // AuthGate inside App.tsx will handle sign-in + API bootstrap.
    const { ClerkProvider } = await import('@clerk/clerk-react')

    ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
      <React.StrictMode>
        <ClerkProvider
          publishableKey={CLERK_KEY}
          afterSignOutUrl="/"
        >
          <App />
        </ClerkProvider>
      </React.StrictMode>
    )
  } else {
    // Electron / anonymous mode — no Clerk wrapper needed.
    ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
      <React.StrictMode>
        <App />
      </React.StrictMode>
    )
  }
}

bootstrap().catch(console.error)
