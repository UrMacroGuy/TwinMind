import { useEffect, useRef } from 'react'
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
  '0': '/today',
  '1': '/dashboard',
  '2': '/twin',
  '3': '/memories',
  '4': '/future',
  // '5': '/chat',  // disabled — Reflect hidden
  '6': '/projects',
  '7': '/blindspots',
  '8': '/graph',
  '9': '/settings',
}

// Routes that receive the full-screen book experience (no sidebar, no topbar)
const IMMERSIVE_ROUTES = new Set<string>([])

// Ordered route list — used to determine forward vs. backward direction
const ROUTE_ORDER = [
  '/today', '/dashboard', '/twin', '/memories', '/goals',
  '/digest', '/future', '/projects', '/blindspots', '/graph',
  '/guide', '/contact', '/settings',
]

function routeIndex(path: string) {
  const i = ROUTE_ORDER.indexOf(path)
  return i === -1 ? 0 : i
}


export default function Layout() {
  const location  = useLocation()
  const navigate  = useNavigate()
  const isImmersive = IMMERSIVE_ROUTES.has(location.pathname)

  // Track navigation direction for the page-turn animation
  const dirRef   = useRef<number>(1)
  const prevPath = useRef(location.pathname)
  if (prevPath.current !== location.pathname) {
    dirRef.current = routeIndex(location.pathname) >= routeIndex(prevPath.current) ? 1 : -1
    prevPath.current = location.pathname
  }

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

  // ── Full-screen immersive layout (journal / book routes) ─────────────────
  if (isImmersive) {
    return (
      <div className="flex h-screen w-screen overflow-hidden relative">
        <main className="flex-1 min-h-0 overflow-hidden relative">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              className="absolute inset-0"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            >
              <ErrorBoundary key={location.pathname}>
                <Outlet />
              </ErrorBoundary>
            </motion.div>
          </AnimatePresence>
        </main>
        <UpdateBanner />
        <TutorialOverlay />
        <CommandPalette />
        <ToastContainer />
      </div>
    )
  }

  // ── Standard layout (sidebar + topbar) ───────────────────────────────────
  return (
    <div
      className="flex h-screen w-screen overflow-hidden relative"
      style={{
        backgroundColor: 'var(--bg-base)',
        background: 'radial-gradient(ellipse at 20% 0%, rgba(217,119,6,0.03) 0%, transparent 55%), var(--bg-base)',
      }}
    >
      {/* Sidebar — desktop only */}
      <div className="hidden md:flex">
        <Sidebar />
      </div>

      <div className="flex flex-col flex-1 min-w-0 overflow-hidden relative z-10">
        <TopBar />

        {/* relative + absolute inset-0 on pages ensures they overlap during
            transitions instead of stacking vertically */}
        <main className="flex-1 min-h-0 overflow-hidden relative">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              className="absolute inset-x-0 top-0 bottom-20 md:bottom-0 overflow-hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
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

      <UpdateBanner />
      <TutorialOverlay />
      <CommandPalette />
      <ToastContainer />
    </div>
  )
}
