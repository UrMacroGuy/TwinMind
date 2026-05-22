/**
 * AuthGate — Clerk authentication wrapper for web/Cloudflare mode.
 *
 * Flow:
 *  1. Clerk loads → if not signed in: show full-screen sign-in page
 *  2. User signs in with Google (or email)
 *  3. AuthGate builds the CF API with the Clerk user ID as session_id
 *  4. Sets window.api and renders children (the app)
 *
 * This component is ONLY rendered when VITE_CLERK_PUBLISHABLE_KEY is set.
 * In Electron mode it is never mounted.
 */

import { useUser, SignIn, UserButton } from '@clerk/clerk-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Brain } from 'lucide-react'

const CF_WORKER_URL = (import.meta as unknown as { env: Record<string, string> }).env?.VITE_CF_WORKER_URL

// ── Sign-in page ──────────────────────────────────────────────────────────────

function SignInPage() {
  return (
    <div className="min-h-screen bg-[#080c14] flex flex-col items-center justify-center px-4">
      {/* Logo */}
      <div className="flex items-center gap-3 mb-8">
        <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center">
          <Brain className="w-5 h-5 text-indigo-400" />
        </div>
        <span className="text-xl font-semibold text-white tracking-tight">TwinMind</span>
      </div>

      <p className="text-white/50 text-sm mb-8 text-center max-w-xs">
        Sign in to sync your memories and twin profile across all your devices.
      </p>

      {/* Clerk sign-in widget */}
      <SignIn
        routing="hash"
        afterSignInUrl="#/dashboard"
        afterSignUpUrl="#/dashboard"
        appearance={{
          variables: {
            colorPrimary:          '#6366f1',
            colorBackground:       '#0f172a',
            colorInputBackground:  '#1e293b',
            colorInputText:        '#f1f5f9',
            colorText:             '#f1f5f9',
            colorTextSecondary:    '#94a3b8',
            colorNeutral:          '#334155',
            borderRadius:          '0.75rem',
          },
          elements: {
            card:           'shadow-2xl border border-white/10',
            headerTitle:    'text-white',
            headerSubtitle: 'text-white/50',
            socialButtonsBlockButton:
              'bg-white/5 border border-white/10 hover:bg-white/10 text-white',
            formButtonPrimary:
              'bg-indigo-500 hover:bg-indigo-600',
            footerActionLink: 'text-indigo-400 hover:text-indigo-300',
          },
        }}
      />

      <p className="mt-6 text-white/30 text-xs text-center max-w-xs">
        Your data is stored privately. Only you can see it.
      </p>
    </div>
  )
}

// ── Loading screen ────────────────────────────────────────────────────────────

function LoadingScreen({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="min-h-screen bg-[#080c14] flex flex-col items-center justify-center gap-4">
      <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center">
        <Brain className="w-5 h-5 text-indigo-400 animate-pulse" />
      </div>
      <p className="text-white/40 text-sm">{label}</p>
    </div>
  )
}

// ── User button (top-right avatar + sign-out) ─────────────────────────────────

export function ClerkUserButton() {
  const env = (import.meta as unknown as { env: Record<string, string> }).env
  if (!env?.VITE_CLERK_PUBLISHABLE_KEY) return null
  return (
    <UserButton
      appearance={{
        variables: { colorPrimary: '#6366f1' },
        elements: { userButtonAvatarBox: 'w-8 h-8' },
      }}
    />
  )
}

// ── AuthGate ──────────────────────────────────────────────────────────────────

interface Props { children: ReactNode }

export function AuthGate({ children }: Props) {
  const { isLoaded, isSignedIn, user } = useUser()
  const [apiReady, setApiReady] = useState(false)

  useEffect(() => {
    if (!isLoaded || !isSignedIn || !user) return

    // If API is already set (e.g. hot-reload), skip re-init
    if ((window as Window & { api?: unknown }).api) {
      setApiReady(true)
      return
    }

    const workerUrl = CF_WORKER_URL
    if (!workerUrl) {
      console.warn('[AuthGate] VITE_CF_WORKER_URL not set — falling back to local storage')
      import('../../lib/webApi').then(({ buildWebApi }) =>
        buildWebApi().then(api => {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          ;(window as any).api = api
          setApiReady(true)
        })
      )
      return
    }

    import('../../lib/cloudflareApi').then(({ buildCloudflareApi }) =>
      buildCloudflareApi(workerUrl, user.id).then(api => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ;(window as any).api = api
        setApiReady(true)
      }).catch(err => {
        console.error('[AuthGate] Failed to init CF API:', err)
        setApiReady(true) // let the app render anyway
      })
    )
  }, [isLoaded, isSignedIn, user?.id])

  if (!isLoaded)    return <LoadingScreen label="Loading…" />
  if (!isSignedIn)  return <SignInPage />
  if (!apiReady)    return <LoadingScreen label="Syncing your twin…" />

  return <>{children}</>
}
