import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useEffect } from 'react'
import Layout from '@components/layout/Layout'
import { AuthGate } from '@components/auth/AuthGate'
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
import { useAppStore } from '@store/appStore'
import { useTwinStore } from '@store/twinStore'
import { useLicenseStore } from '@store/licenseStore'

const USE_CLERK = !!(import.meta as unknown as { env: Record<string, string> }).env?.VITE_CLERK_PUBLISHABLE_KEY

// ── Inner routes (shared by both Clerk and non-Clerk modes) ───────────────────

function AppRoutes() {
  const setReady    = useAppStore(s => s.setReady)
  const loadProfile = useTwinStore(s => s.loadProfile)
  const syncLicense = useLicenseStore(s => s.syncFromFile)

  useEffect(() => {
    // Run both in parallel so isPro and profile are both accurate
    // before the first route renders (no flash of wrong state).
    Promise.all([syncLicense(), loadProfile()]).finally(() => setReady(true))
  }, [])

  return (
    <Routes>
      {/* Full-screen standalone pages — no sidebar layout */}
      <Route path="/"        element={<Landing />} />
      <Route path="/pricing" element={<Pricing />} />

      {/* Main app shell with sidebar + topbar */}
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
        <Route path="guide"      element={<HowItWorks />} />
        <Route path="settings"   element={<Settings />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

// ── Root app ──────────────────────────────────────────────────────────────────

export default function App() {
  return (
    <HashRouter>
      {USE_CLERK ? (
        // Clerk mode: gate the app behind Google sign-in
        // AuthGate handles API init with the signed-in user's ID
        <AuthGate>
          <AppRoutes />
        </AuthGate>
      ) : (
        // Non-Clerk mode: API was already initialised in main.tsx bootstrap
        <AppRoutes />
      )}
    </HashRouter>
  )
}
