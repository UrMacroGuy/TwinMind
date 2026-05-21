import { useEffect } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import Sidebar from './Sidebar'
import TopBar from './TopBar'
import TutorialOverlay from '@components/tutorial/TutorialOverlay'
import CommandPalette from '@components/palette/CommandPalette'
import ToastContainer from '@components/ui/ToastContainer'

const SHORTCUT_ROUTES: Record<string, string> = {
  '1': '/dashboard',
  '2': '/twin',
  '3': '/memories',
  '4': '/future',
  '5': '/projects',
  '6': '/blindspots',
  '7': '/goals',
  '8': '/digest',
  '9': '/settings',
}

export default function Layout() {
  const location = useLocation()
  const navigate = useNavigate()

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
    <div className="flex h-screen w-screen overflow-hidden bg-[#080808] relative">
      {/* Ambient background — slow-drifting colored orbs for depth */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <motion.div
          className="absolute -top-64 -left-32 w-[540px] h-[540px] rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(139,92,246,0.07) 0%, transparent 65%)' }}
          animate={{ scale: [1, 1.1, 1], x: [0, 18, 0], y: [0, -12, 0] }}
          transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute top-1/2 -right-48 w-[440px] h-[440px] rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(56,189,248,0.045) 0%, transparent 65%)' }}
          animate={{ scale: [1, 1.14, 1], x: [0, -14, 0], y: [0, 22, 0] }}
          transition={{ duration: 28, repeat: Infinity, ease: 'easeInOut', delay: 6 }}
        />
        <motion.div
          className="absolute -bottom-40 left-1/4 w-[480px] h-[480px] rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(99,102,241,0.038) 0%, transparent 65%)' }}
          animate={{ scale: [1, 1.07, 1], x: [0, -20, 0], y: [0, 14, 0] }}
          transition={{ duration: 34, repeat: Infinity, ease: 'easeInOut', delay: 12 }}
        />
      </div>

      <Sidebar />

      <div className="flex flex-col flex-1 min-w-0 overflow-hidden relative z-10">
        <TopBar />

        <main className="flex-1 min-h-0 overflow-hidden relative">
          {/* mode="sync" — new route mounts immediately alongside the exiting one.
              Both pages are absolutely positioned so they overlap in the same space;
              without absolute, block stacking pushes the entering page below the fold
              where overflow-hidden clips it, making every tab appear blank. */}
          <AnimatePresence mode="sync">
            <motion.div
              key={location.pathname}
              className="absolute inset-0 overflow-y-auto"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{    opacity: 0 }}
              transition={{ duration: 0.15, ease: 'easeOut' }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Global overlays — ordered by z-index (lower = renders first) */}
      <TutorialOverlay />
      <CommandPalette />
      <ToastContainer />
    </div>
  )
}
