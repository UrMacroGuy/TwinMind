import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import Layout from '@components/layout/Layout'
import Landing from '@pages/Landing'
import Pricing from '@pages/Pricing'
import Dashboard from '@pages/Dashboard'
import TwinProfile from '@pages/TwinProfile'
import MemoryTimeline from '@pages/MemoryTimeline'
import FutureSimulator from '@pages/FutureSimulator'
import Projects from '@pages/Projects'
import BlindSpots from '@pages/BlindSpots'
import Goals from '@pages/Goals'
import Digest from '@pages/Digest'
import KnowledgeGraphPage from '@pages/KnowledgeGraph'
import Settings from '@pages/Settings'
import HowItWorks from '@pages/HowItWorks'
import { useAppStore } from '@store/appStore'
import { useTwinStore } from '@store/twinStore'
import { useLicenseStore } from '@store/licenseStore'

export default function App() {
  const setReady    = useAppStore(s => s.setReady)
  const loadProfile = useTwinStore(s => s.loadProfile)
  const syncLicense = useLicenseStore(s => s.syncFromFile)
  const [webApiReady, setWebApiReady] = useState(
    // If window.api already exists (Electron preload), skip web init
    typeof (window as Window & { api?: unknown }).api !== 'undefined'
  )

  useEffect(() => {
    const init = async () => {
      // Web mode: Electron preload hasn't set window.api — build it in-browser
      if (!(window as Window & { api?: unknown }).api) {
        try {
          const { buildWebApi } = await import('./lib/webApi')
          const api = await buildWebApi()
          ;(window as Window & { api?: unknown }).api = api

          // Stub window controls for web (no native window)
          if (!(window as Window & { windowControls?: unknown }).windowControls) {
            ;(window as Window & { windowControls?: unknown }).windowControls = {
              minimize: () => Promise.resolve(),
              maximize: () => Promise.resolve(),
              close:    () => Promise.resolve(),
              isMaximized: () => Promise.resolve(false)
            }
          }
          // License stored in localStorage for web
          if (!(window as Window & { licenseFile?: unknown }).licenseFile) {
            ;(window as Window & { licenseFile?: unknown }).licenseFile = {
              read: () => Promise.resolve(
                localStorage.getItem('twinmind-license')
                  ? JSON.parse(localStorage.getItem('twinmind-license')!)
                  : null
              ),
              write: (data: unknown) => {
                localStorage.setItem('twinmind-license', JSON.stringify(data))
                return Promise.resolve(true)
              }
            }
          }
        } catch (err) {
          console.error('Web API init failed:', err)
        }
        setWebApiReady(true)
      }
    }
    init()
  }, [])

  useEffect(() => {
    if (!webApiReady) return
    // Run both in parallel so isPro and profile are both accurate
    // before the first route renders (no flash of wrong state).
    Promise.all([syncLicense(), loadProfile()]).finally(() => setReady(true))
  }, [webApiReady])

  return (
    <HashRouter>
      <Routes>
        {/* Full-screen standalone pages — no sidebar layout */}
        <Route path="/"       element={<Landing />} />
        <Route path="/pricing" element={<Pricing />} />

        {/* Main app shell with sidebar + topbar */}
        <Route path="/" element={<Layout />}>
          <Route path="dashboard"  element={<Dashboard />} />
          <Route path="twin"       element={<TwinProfile />} />
          <Route path="memories"   element={<MemoryTimeline />} />
          <Route path="future"     element={<FutureSimulator />} />
          <Route path="projects"   element={<Projects />} />
          <Route path="blindspots" element={<BlindSpots />} />
          <Route path="goals"      element={<Goals />} />
          <Route path="digest"     element={<Digest />} />
          <Route path="graph"      element={<KnowledgeGraphPage />} />
          <Route path="guide"      element={<HowItWorks />} />
          <Route path="settings"   element={<Settings />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  )
}
