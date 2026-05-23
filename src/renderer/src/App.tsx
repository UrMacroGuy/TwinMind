import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useEffect } from 'react'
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
import { useAppStore } from '@store/appStore'
import { useTwinStore } from '@store/twinStore'
import { useLicenseStore } from '@store/licenseStore'
import { useSettingsStore } from '@store/settingsStore'

// Maps themeMode → --bg-base value
const THEME_COLORS: Record<string, string> = {
  dark:   '#080808',  // slightly warm off-black
  darker: '#050505',  // near-black
  oled:   '#000000',  // true black (best for OLED displays)
}

export default function App() {
  const setReady    = useAppStore(s => s.setReady)
  const loadProfile = useTwinStore(s => s.loadProfile)
  const syncLicense = useLicenseStore(s => s.syncFromFile)
  const themeMode   = useSettingsStore(s => s.themeMode)

  // Apply theme immediately on mount and whenever the user changes it
  useEffect(() => {
    const color = THEME_COLORS[themeMode] ?? '#080808'
    document.documentElement.style.setProperty('--bg-base', color)
  }, [themeMode])

  useEffect(() => {
    Promise.all([syncLicense(), loadProfile()]).finally(() => setReady(true))
  }, [])

  return (
    <HashRouter>
      <Routes>
        <Route path="/"        element={<Landing />} />
        <Route path="/pricing" element={<Pricing />} />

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

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  )
}
