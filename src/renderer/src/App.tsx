import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import Layout from '@components/layout/Layout'
import Landing from '@pages/Landing'
// import Pricing from '@pages/Pricing'  // hidden — payment disabled
import Dashboard from '@pages/Dashboard'
import TwinProfile from '@pages/TwinProfile'
import MemoryTimeline from '@pages/MemoryTimeline'
import FutureSimulator from '@pages/FutureSimulator'
import TwinChat from '@pages/TwinChat'
import TwinTalk from '@pages/TwinTalk'
import Projects from '@pages/Projects'
import BlindSpots from '@pages/BlindSpots'
import KnowledgeGraphPage from '@pages/KnowledgeGraph'
import Goals from '@pages/Goals'
import Digest from '@pages/Digest'
import Settings from '@pages/Settings'
import HowItWorks from '@pages/HowItWorks'
import Contact from '@pages/Contact'
import OnboardingCapture, { shouldShowOnboarding } from '@components/onboarding/OnboardingCapture'
import AuthScreen from '@components/auth/AuthScreen'
import FeedbackWidget from '@components/ui/FeedbackWidget'
import { useAppStore } from '@store/appStore'
import { useTwinStore } from '@store/twinStore'
import { useLicenseStore } from '@store/licenseStore'
import { useSettingsStore } from '@store/settingsStore'
import { useAuthStore } from '@store/authStore'
import { useSyncStore } from '@store/syncStore'

// Maps themeMode → --bg-base CSS variable value
const THEME_COLORS: Record<string, string> = {
  light:  '#f5f5f5',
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
  const auth        = useAuthStore()
  const sync        = useSyncStore()

  const [showOnboarding, setShowOnboarding] = useState(false)

  // Apply theme on mount and whenever user changes it
  useEffect(() => {
    const color = THEME_COLORS[themeMode] ?? '#080808'
    document.documentElement.style.setProperty('--bg-base', color)
  }, [themeMode])

  // Step 1: check auth first, then load app data
  useEffect(() => {
    auth.check().then(() => {
      Promise.all([syncLicense(), loadProfile()]).finally(() => setReady(true))
    })
  }, [])

  // Step 2: once ready and authed, pull remote data + check onboarding
  useEffect(() => {
    if (!ready || !auth.authed) return
    // Pull latest data from cloud
    sync.load().then(() => sync.syncNow())
    // Show onboarding if first launch
    shouldShowOnboarding().then(needed => {
      if (needed) setShowOnboarding(true)
    })
  }, [ready, auth.authed])

  // Show auth screen while checking or when not authenticated
  if (auth.isChecking) return null   // brief flash — main window is already dark

  if (!auth.authed) {
    return (
      <AuthScreen
        onDone={() => {
          // Re-run app init after login
          Promise.all([syncLicense(), loadProfile()]).finally(() => setReady(true))
          sync.load().then(() => sync.syncNow())
        }}
      />
    )
  }

  return (
    <>
      {/* Onboarding overlay — shown above everything until dismissed */}
      {showOnboarding && (
        <OnboardingCapture onComplete={() => setShowOnboarding(false)} />
      )}

      {/* Feedback widget — floating button present on every page */}
      <FeedbackWidget />

      <Routes>
        {/* Public routes — visible without auth */}
        <Route path="/"        element={<Navigate to="/dashboard" replace />} />

        {/* Protected routes */}
        <Route path="/" element={<Layout />}>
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
          <Route path="twintalk"   element={<TwinTalk />} />
          <Route path="guide"      element={<HowItWorks />} />
          <Route path="contact"    element={<Contact />} />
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
