import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './styles/globals.css'

const env = (import.meta as unknown as { env: Record<string, string> }).env
const CF_WORKER_URL = env?.VITE_CF_WORKER_URL

async function bootstrap() {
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

  // Render without ClerkProvider — auth re-enabled when custom domain is ready
  ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  )
}

bootstrap().catch(console.error)
