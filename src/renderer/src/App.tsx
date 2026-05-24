import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import Layout from '@components/layout/Layout'
import Landing from '@pages/Landing'
import Pricing from '@pages/Pricing'
import Dashboard from '@pages/Dashboard'
import TwinProfile from '@pages/TwinProfile'
import MemoryTimeline from '@pages/MemoryTimeline'
import FutureSimulator from '@pages/FutureSimulator'
import TwinChat from '@pages/TwinChat'
import Projects from '@pages/Projects'
import BlindSpots from '@pages/BlindSpots'
import KnowledgeGraphPage from '@pages/KnowledgeGraph'
import Goals from '@pages/Goals'
import Digest from '@pages/Digest'
import Settings from '@pages/Settings'
import HowItWorks from '@pages/HowItWorks'
import OnboardingCapture, { shouldShowOnboarding } from '@components/onboarding/OnboardingCapture'
import { AuthGate } from '@components/auth/AuthGate'
import { useAppStore } from '@store/appStore'
import { useTwinStore } from '@store/twinStore'
import { useLicenseStore } from '@store/licenseStore'
import { useSettingsStore } from '@store/settingsStore'

// Whether Clerk OAuth is active (web / Cloudflare Pages mode)
const env = (import.meta as unknown as { env: Record<string, string> }).env
const CLERK_ENABLED = Boolean(env?.VITE_CLERK_PUBLISHABLE_KEY)

// Maps themeMode → --bg-base CSS variable value
const THEME_COLORS: Record<string, string> = {
  dark:   '#080808',
  darker: '#050505',
  oled:   '#000000',
}

// ── Inner app (needs window.api to already be set) ────────────────────────────

function AppInner() {
  const setReady    = useAppStore(s => s.setReady)
  const ready       = useAppStore(s => s.ready)
  const loadProfile = useTwinStore(s => s.loadProfile)
  const syncLicense = useLicenseStore(s => s.syncFromFile)
  const themeMode   = useSettingsStore(s => s.themeMode)

  const [showOnboarding, setShowOnboarding] = useState(false)

  // Apply theme on mount and whenever user changes it
  useEffect(() => {
    const color = THEME_COLORS[themeMode] ?? '#080808'
    document.documentElement.style.setProperty('--bg-base', color)
  }, [themeMode])

  useEffect(() => {
    Promise.all([syncLicense(), loadProfile()]).finally(() => setReady(true))
  }, [])

  // Once the API is ready, check if onboarding is needed
  useEffect(() => {
    if (!ready) return
    shouldShowOnboarding().then(needed => {
      if (needed) setShowOnboarding(true)
    })
  }, [ready])

  return (
    <>
      {/* Onboarding overlay — shown above everything until dismissed */}
      {showOnboarding && (
        <OnboardingCapture onComplete={() => setShowOnboarding(false)} />
      )}

      <Routes>
        {/* Public routes — visible without auth */}
        <Route path="/"        element={<Landing />} />
        <Route path="/pricing" element={<Pricing />} />

        {/* Protected routes — wrapped in AuthGate when Clerk is active */}
        <Route
          path="/"
          element={
            CLERK_ENABLED
              ? <AuthGate><Layout /></AuthGate>
              : <Layout />
          }
        >
          <Route path="dashboard"  element={<Dashboard />} />
          <Route path="twin"       element={<TwinProfile />} />
          <Route path="memories"   element={<MemoryTimeline />} />
          <Route path="future"     element={<FutureSimulator />} />
          <Route path="chat"       element={<TwinChat />} />
          <Route path="projects"   element={<Projects />} />
          <Route path="blindspots" element={<BlindSpots />} />
          <Route path="graph"      element={<KnowledgeGraphPage />} />
          <Route path="goals"      element={<Goals />} />
          <Route path="digest"     element={<Digest />} />
          <Route path="guide"      element={<HowItWorks />} />
          <Route path="settings"   element={<Settings />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}

// ── Root ──────────────────────────────────────────────────────────────────────

export default function App() {
  return (
    <HashRouter>
      <AppInner />
    </HashRouter>
  )
}
