import { useLocation } from 'react-router-dom'
import { Plus, RefreshCw } from 'lucide-react'
import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Modal from '@components/ui/Modal'
import MemoryForm from '@components/memory/MemoryForm'
import WindowControls from '@components/ui/WindowControls'
import { useTwinStore } from '@store/twinStore'

const PAGE_TITLES: Record<string, string> = {
  '/dashboard':  'Dashboard',
  '/twin':       'Twin Profile',
  '/memories':   'Memory Timeline',
  '/future':     'Future Self',
  '/past':       'Past Self',
  '/projects':   'Projects',
  '/blindspots': 'Blind Spots',
  '/graph':      'Knowledge Graph',
  '/guide':      'How It Works',
  '/settings':   'Settings',
  '/pricing':    'Upgrade to Pro',
}

const PAGE_ACCENT_COLOR: Record<string, string> = {
  '/dashboard':  'rgba(56,189,248,0.75)',
  '/twin':       'rgba(167,139,250,0.75)',
  '/memories':   'rgba(45,212,191,0.75)',
  '/future':     'rgba(34,211,238,0.75)',
  '/past':       'rgba(129,140,248,0.75)',
  '/projects':   'rgba(251,146,60,0.75)',
  '/blindspots': 'rgba(248,113,113,0.75)',
  '/graph':      'rgba(251,191,36,0.75)',
  '/guide':      'rgba(148,163,184,0.65)',
  '/settings':   'rgba(161,161,170,0.65)',
}

interface IndexerStatus {
  queued: number
  processed: number
  running: boolean
  lastRun: number
}

export default function TopBar() {
  const location = useLocation()
  const [addOpen, setAddOpen] = useState(false)
  const [indexerStatus, setIndexerStatus] = useState<IndexerStatus | null>(null)
  const { isRecomputing, recompute } = useTwinStore()
  const timerRef = useRef<ReturnType<typeof setTimeout>>()
  const cancelledRef = useRef(false)

  const title       = PAGE_TITLES[location.pathname] ?? 'TwinMind'
  const accentColor = PAGE_ACCENT_COLOR[location.pathname] ?? 'rgba(255,255,255,0.55)'

  // Adaptive polling: fast when active, slow when idle
  useEffect(() => {
    cancelledRef.current = false

    const poll = async () => {
      if (cancelledRef.current) return
      try {
        const status: IndexerStatus = await window.api.memory.getIndexerStatus()
        if (!cancelledRef.current) {
          setIndexerStatus(status)
          const delay = (status.queued > 0 || status.running) ? 1500 : 12000
          timerRef.current = setTimeout(poll, delay)
        }
      } catch {
        if (!cancelledRef.current) {
          timerRef.current = setTimeout(poll, 20000)
        }
      }
    }

    poll()
    return () => {
      cancelledRef.current = true
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  const isIndexing = indexerStatus && (indexerStatus.running || indexerStatus.queued > 0)

  return (
    <>
      <header className="relative h-[52px] flex items-center justify-between px-5 flex-shrink-0 drag-region overflow-hidden">
        {/* Glass background */}
        <div className="absolute inset-0 bg-[#080808]/90 backdrop-blur-[20px] backdrop-saturate-150" />
        {/* Bottom border gradient */}
        <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/[0.07] to-transparent" />
        {/* Inset top highlight */}
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/[0.04] to-transparent" />

        {/* Page title */}
        <AnimatePresence mode="wait">
          <motion.h1
            key={location.pathname}
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative text-[13px] font-semibold tracking-tight"
            style={{ color: accentColor, textShadow: `0 0 16px ${accentColor}` }}
          >
            {title}
          </motion.h1>
        </AnimatePresence>

        <div className="relative flex items-center gap-1.5 no-drag">
          {/* Live indexer status pill */}
          <AnimatePresence>
            {isIndexing && (
              <motion.div
                initial={{ opacity: 0, scale: 0.88, x: 6 }}
                animate={{ opacity: 1, scale: 1, x: 0 }}
                exit={{ opacity: 0, scale: 0.88, x: 6 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-white/[0.06] bg-white/[0.025]"
              >
                <motion.span
                  className="w-1.5 h-1.5 rounded-full bg-emerald-400 flex-shrink-0"
                  animate={{ opacity: [1, 0.3, 1] }}
                  transition={{ duration: 1.2, repeat: Infinity }}
                />
                <span className="text-[10px] text-white/35 tabular-nums">
                  {indexerStatus!.running
                    ? 'Indexing…'
                    : `${indexerStatus!.queued} queued`}
                </span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Recompute */}
          <motion.button
            onClick={() => recompute()}
            disabled={isRecomputing}
            title="Recompute twin"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.94 }}
            className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-[11px] text-white/22 hover:text-white/50 hover:bg-white/[0.04] disabled:opacity-25 transition-all duration-150"
          >
            <motion.div
              animate={{ rotate: isRecomputing ? 360 : 0 }}
              transition={{ duration: 1, repeat: isRecomputing ? Infinity : 0, ease: 'linear' }}
            >
              <RefreshCw size={11} />
            </motion.div>
            {isRecomputing && <span className="text-[10px]">Computing…</span>}
          </motion.button>

          {/* Window Controls */}
          <WindowControls />

          <div className="w-px h-4 bg-white/[0.07] mx-1" />

          {/* Add Memory */}
          <motion.button
            id="add-memory-btn"
            onClick={() => setAddOpen(true)}
            whileHover={{ scale: 1.03, y: -0.5 }}
            whileTap={{ scale: 0.96 }}
            className="relative flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] text-white/75 hover:text-white/95 transition-all duration-150 overflow-hidden group"
            style={{
              background: 'linear-gradient(135deg, rgba(139,92,246,0.18) 0%, rgba(56,189,248,0.12) 100%)',
              border: '1px solid rgba(139,92,246,0.28)',
            }}
          >
            {/* Animated inner glow on hover */}
            <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none rounded-lg"
              style={{ background: 'linear-gradient(135deg, rgba(139,92,246,0.22) 0%, rgba(56,189,248,0.15) 100%)' }}
            />
            {/* Shimmer sweep */}
            <motion.div
              className="absolute inset-0 opacity-0 group-hover:opacity-100 pointer-events-none"
              style={{ background: 'linear-gradient(105deg, transparent 35%, rgba(255,255,255,0.08) 50%, transparent 65%)' }}
              transition={{ duration: 0.3 }}
            />
            <Plus size={12} className="relative z-10" />
            <span className="relative z-10">Add Memory</span>
          </motion.button>
        </div>
      </header>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add Memory" width="md">
        <MemoryForm onSaved={() => setAddOpen(false)} />
      </Modal>
    </>
  )
}
