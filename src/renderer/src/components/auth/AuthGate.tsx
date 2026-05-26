/**
 * AuthGate — Clerk authentication wrapper for web/Cloudflare mode.
 *
 * Flow:
 *  1. Clerk loads → if not signed in: show full-screen sign-in page
 *  2. User signs in with Google / GitHub / Apple / email
 *  3. AuthGate retrieves the Clerk session JWT
 *  4. Calls buildCloudflareApi(workerUrl, userId, jwtGetter) so every
 *     Worker request is sent with  Authorization: Bearer <token>
 *  5. Renders children (the app)
 *
 * This component is ONLY rendered when VITE_CLERK_PUBLISHABLE_KEY is set.
 * In Electron mode it is never mounted.
 */

import { useUser, useAuth, SignIn, UserButton } from '@clerk/clerk-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Brain } from 'lucide-react'

const env = (import.meta as unknown as { env: Record<string, string> }).env
const CF_WORKER_URL = env?.VITE_CF_WORKER_URL

// ── Sign-in page ──────────────────────────────────────────────────────────────

function SignInPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4" style={{ backgroundColor: 'var(--bg-base)' }}>
      {/* Logo */}
      <div className="flex items-center gap-3 mb-8">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center"
          style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.25) 0%, rgba(56,189,248,0.12) 100%)', border: '1px solid rgba(99,102,241,0.35)' }}
        >
          <Brain className="w-5 h-5 text-indigo-400" />
        </div>
        <span className="text-xl font-semibold text-white/85 tracking-tight">Orivane</span>
      </div>

      <p className="text-white/40 text-sm mb-8 text-center max-w-xs leading-relaxed">
        Sign in to sync your reflections and psychological model across all your devices.
      </p>

      {/* Clerk sign-in widget */}
      <SignIn
        routing="hash"
        afterSignInUrl="#/dashboard"
        afterSignUpUrl="#/dashboard"
        appearance={{
          variables: {
            colorPrimary:          '#6366f1',
            colorBackground:       '#0f1117',
            colorInputBackground:  '#1a1f2e',
            colorInputText:        '#f1f5f9',
            colorText:             '#f1f5f9',
            colorTextSecondary:    '#94a3b8',
            colorNeutral:          '#334155',
            borderRadius:          '0.75rem',
            fontFamily:            'Inter, system-ui, sans-serif',
          },
          elements: {
            card:                       'shadow-2xl border border-white/[0.08] bg-[#0f1117]',
            headerTitle:                'text-white/85',
            headerSubtitle:             'text-white/40',
            socialButtonsBlockButton:   'bg-white/[0.05] border border-white/[0.08] hover:bg-white/[0.09] text-white/75 transition-colors',
            formButtonPrimary:          'bg-indigo-500 hover:bg-indigo-600 transition-colors',
            footerActionLink:           'text-indigo-400 hover:text-indigo-300',
            formFieldInput:             'bg-[#1a1f2e] border-white/[0.10] text-white/80',
            dividerLine:                'bg-white/[0.07]',
            dividerText:                'text-white/30',
          },
        }}
      />

      <p className="mt-6 text-white/25 text-xs text-center max-w-xs">
        Your data is stored privately. Only you can see it.
      </p>
    </div>
  )
}

// ── Loading screen ────────────────────────────────────────────────────────────

function LoadingScreen({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4" style={{ backgroundColor: 'var(--bg-base)' }}>
      <div
        className="w-10 h-10 rounded-xl flex items-center justify-center"
        style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.2) 0%, rgba(56,189,248,0.1) 100%)', border: '1px solid rgba(99,102,241,0.3)' }}
      >
        <Brain className="w-5 h-5 text-indigo-400 animate-pulse" />
      </div>
      <p className="text-white/35 text-sm">{label}</p>
    </div>
  )
}

// ── User button (top-right avatar + sign-out dropdown) ────────────────────────

/**
 * Renders Clerk's built-in user button (avatar → dropdown with sign-out).
 * Safe to render in both Clerk-enabled and Electron mode — returns null when
 * Clerk is not configured.
 */
export function ClerkUserButton() {
  if (!env?.VITE_CLERK_PUBLISHABLE_KEY) return null
  return (
    <UserButton
      afterSignOutUrl="/"
      appearance={{
        variables: { colorPrimary: '#6366f1' },
        elements: {
          userButtonAvatarBox: 'w-7 h-7 rounded-lg',
          userButtonPopoverCard: 'bg-[#111] border border-white/[0.08] shadow-2xl',
          userButtonPopoverActionButton: 'text-white/55 hover:text-white/80 hover:bg-white/[0.04]',
          userButtonPopoverActionButtonText: 'text-white/55',
          userButtonPopoverFooter: 'hidden',
        },
      }}
    />
  )
}

// ── AuthGate ──────────────────────────────────────────────────────────────────

interface Props { children: ReactNode }

export function AuthGate({ children }: Props) {
  const { isLoaded, isSignedIn, user } = useUser()
  const { getToken }                   = useAuth()
  const [apiReady, setApiReady]        = useState(false)

  useEffect(() => {
    if (!isLoaded || !isSignedIn || !user) return

    // If API is already set (e.g. hot-reload), skip re-init
    if ((window as Window & { api?: unknown }).api) {
      setApiReady(true)
      return
    }

    // Build a JWT getter so cloudflareApi can refresh the token per request
    const jwtGetter = () => getToken()

    const workerUrl = CF_WORKER_URL
    if (!workerUrl) {
      console.warn('[AuthGate] VITE_CF_WORKER_URL not set — using local-only webApi')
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
      buildCloudflareApi(workerUrl, user.id, jwtGetter).then(api => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ;(window as any).api = api
        setApiReady(true)
      }).catch(err => {
        console.error('[AuthGate] Failed to init CF API:', err)
        // Still mark ready so the app renders (will retry on next action)
        setApiReady(true)
      })
    )
  }, [isLoaded, isSignedIn, user?.id])

  if (!isLoaded)   return <LoadingScreen label="Loading…" />
  if (!isSignedIn) return <SignInPage />
  if (!apiReady)   return <LoadingScreen label="Loading your model…" />

  return <>{children}</>
}
