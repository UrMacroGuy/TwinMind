import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import Layout from '@components/layout/Layout'
// import Pricing from '@pages/Pricing'  // hidden — payment disabled
import Dashboard from '@pages/Dashboard'
import TodayPage from '@pages/TodayPage'
import TwinProfile from '@pages/TwinProfile'
import MemoryTimeline from '@pages/MemoryTimeline'
import FutureSimulator from '@pages/FutureSimulator'
// import TwinChat from '@pages/TwinChat'  // disabled — Reflect hidden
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
import FeedbackWidget from '@components/ui/FeedbackWidget'
import { useAppStore } from '@store/appStore'
import { useTwinStore } from '@store/twinStore'
import { useLicenseStore } from '@store/licenseStore'
import { useSettingsStore } from '@store/settingsStore'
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
  const sync        = useSyncStore()

  const [showOnboarding, setShowOnboarding] = useState(false)

  // Apply theme on mount and whenever user changes it
  useEffect(() => {
    const color = THEME_COLORS[themeMode] ?? '#080808'
    document.documentElement.style.setProperty('--bg-base', color)
  }, [themeMode])

  // Load app data on mount
  useEffect(() => {
    Promise.all([syncLicense(), loadProfile()]).finally(() => setReady(true))
  }, [])

  // Once ready: pull cloud data + check onboarding
  useEffect(() => {
    if (!ready) return
    sync.load().then(() => sync.syncNow())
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

      {/* Feedback widget — floating button present on every page */}
      <FeedbackWidget />

      <Routes>
        {/* Public routes — visible without auth */}
        <Route path="/"        element={<Navigate to="/today" replace />} />

        {/* Protected routes */}
        <Route path="/" element={<Layout />}>
          <Route path="today"      element={<TodayPage />} />
          <Route path="dashboard"  element={<Dashboard />} />
          <Route path="twin"       element={<TwinProfile />} />
          <Route path="memories"   element={<MemoryTimeline />} />
          <Route path="future"     element={<FutureSimulator />} />
          {/* <Route path="chat" element={<TwinChat />} /> */}{/* disabled — Reflect hidden */}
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
