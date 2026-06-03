import { useEffect } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'

import Sidebar from './Sidebar'
import TopBar from './TopBar'
import BottomNav from './BottomNav'
import TutorialOverlay from '@components/tutorial/TutorialOverlay'
import CommandPalette from '@components/palette/CommandPalette'
import ToastContainer from '@components/ui/ToastContainer'
import ErrorBoundary from '@components/ui/ErrorBoundary'
import UpdateBanner from '@components/ui/UpdateBanner'
import { useNotifications } from '@hooks/useNotifications'

const SHORTCUT_ROUTES: Record<string, string> = {
  '1': '/dashboard',
  '2': '/twin',
  '3': '/memories',
  '4': '/future',
  '5': '/chat',
  '6': '/projects',
  '7': '/blindspots',
  '8': '/graph',
  '9': '/settings',
}

export default function Layout() {
  const location = useLocation()
  const navigate = useNavigate()

  useNotifications()

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey)) return
      const route = SHORTCUT_ROUTES[e.key]
      if (route) {
        e.preventDefault()
        navigate(route)
      }
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [navigate])

  return (
    <div className="flex h-screen w-screen overflow-hidden relative" style={{ backgroundColor: 'var(--bg-base)' }}>
      {/* Ambient light leaks — fixed amber orbs, purely decorative */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div style={{ position: 'absolute', top: '-20%', left: '-10%', width: '45%', height: '45%', background: 'radial-gradient(circle, rgba(255,184,0,0.04) 0%, transparent 70%)', filter: 'blur(60px)', borderRadius: '50%' }} />
        <div style={{ position: 'absolute', bottom: '5%', right: '-8%', width: '35%', height: '40%', background: 'radial-gradient(circle, rgba(255,184,0,0.025) 0%, transparent 70%)', filter: 'blur(80px)', borderRadius: '50%' }} />
      </div>
      {/* Sidebar — desktop only */}
      <div className="hidden md:flex">
        <Sidebar />
      </div>

      <div className="flex flex-col flex-1 min-w-0 overflow-hidden relative z-10">
        <TopBar />

        {/* relative + absolute inset-0 on pages ensures they overlap during
            transitions instead of stacking vertically (which causes black-screen
            when the new page starts below the viewport). */}
        {/* On mobile leave room for the BottomNav (≈64 px + safe-area) */}
        <main className="flex-1 min-h-0 overflow-hidden relative">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              className="absolute inset-x-0 top-0 bottom-20 md:bottom-0 overflow-hidden"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{    opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            >
              <ErrorBoundary key={location.pathname}>
                <Outlet />
              </ErrorBoundary>
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Bottom nav — mobile only */}
      <BottomNav />

      {/* Update banner — mobile only (desktop gets updates via installer) */}
      <UpdateBanner />

      {/* Global overlays — ordered by z-index (lower = renders first) */}
      <TutorialOverlay />
      <CommandPalette />
      <ToastContainer />
    </div>
  )
}
