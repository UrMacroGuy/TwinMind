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
  '/twin':       'Self Model',
  '/memories':   'Reflections',
  '/goals':      'Goals',
  '/digest':     'Insights',
  '/future':     'Futures',
  '/chat':       'Reflect',
  '/projects':   'Projects',
  '/blindspots': 'Blind Spots',
  '/graph':      'Mind Map',
  '/twintalk':   'Twin Talk',
  '/guide':      'Guide',
  '/contact':    'Community',
  '/settings':   'Settings',
}

const PAGE_ACCENT_COLOR: Record<string, string> = {
  '/dashboard':  'rgba(255,255,255,0.75)',
  '/twin':       'rgba(255,255,255,0.75)',
  '/memories':   'rgba(255,255,255,0.75)',
  '/future':     'rgba(255,255,255,0.75)',
  '/past':       'rgba(255,255,255,0.75)',
  '/projects':   'rgba(255,255,255,0.75)',
  '/blindspots': 'rgba(255,255,255,0.75)',
  '/graph':      'rgba(255,255,255,0.75)',
  '/guide':      'rgba(255,255,255,0.55)',
  '/settings':   'rgba(255,255,255,0.55)',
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

  const title       = PAGE_TITLES[location.pathname] ?? 'Orivane'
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
      <header
        className="relative h-[52px] flex items-center justify-between px-4 md:px-5 flex-shrink-0 drag-region overflow-hidden"
        style={{ backgroundColor: 'rgba(5,5,5,0.95)', backdropFilter: 'blur(20px)' }}
      >
        {/* Bottom hairline */}
        <div className="absolute bottom-0 left-0 right-0 h-px" style={{ background: 'rgba(255,255,255,0.05)' }} />

        {/* Page title — JetBrains Mono caps */}
        <AnimatePresence mode="wait">
          <motion.h1
            key={location.pathname}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="relative"
            style={{
              fontFamily:    'JetBrains Mono, monospace',
              fontSize:      '11px',
              fontWeight:    500,
              letterSpacing: '0.10em',
              textTransform: 'uppercase',
              color:         'rgba(229,226,225,0.55)',
            }}
          >
            {title}
          </motion.h1>
        </AnimatePresence>

        <div className="relative flex items-center gap-1.5 no-drag">
          {/* Live indexer status pill — desktop only to save space */}
          <AnimatePresence>
            {isIndexing && (
              <motion.div
                initial={{ opacity: 0, scale: 0.88, x: 6 }}
                animate={{ opacity: 1, scale: 1, x: 0 }}
                exit={{ opacity: 0, scale: 0.88, x: 6 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full"
                style={{ border: '1px solid rgba(255,184,0,0.18)', background: 'rgba(255,184,0,0.06)' }}
              >
                <motion.span
                  className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                  style={{ background: '#FFB800' }}
                  animate={{ opacity: [1, 0.3, 1] }}
                  transition={{ duration: 1.2, repeat: Infinity }}
                />
                <span className="tabular-nums" style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '9px', letterSpacing: '0.06em', color: 'rgba(255,184,0,0.60)' }}>
                  {indexerStatus!.running
                    ? 'Indexing…'
                    : `${indexerStatus!.queued} queued`}
                </span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Recompute — desktop only */}
          <motion.button
            onClick={() => recompute()}
            disabled={isRecomputing}
            title="Refresh Analysis"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.94 }}
            className="hidden sm:flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-[11px] text-white/25 hover:text-white/55 hover:bg-white/[0.04] disabled:opacity-25 transition-all duration-150"
          >
            <motion.div
              animate={{ rotate: isRecomputing ? 360 : 0 }}
              transition={{ duration: 1, repeat: isRecomputing ? Infinity : 0, ease: 'linear' }}
            >
              <RefreshCw size={11} />
            </motion.div>
            {isRecomputing && <span className="text-[10px] text-white/40">Computing…</span>}
          </motion.button>

          {/* Window Controls — desktop only */}
          <div className="hidden sm:block">
            <WindowControls />
          </div>

          <div className="hidden sm:block w-px h-3.5 mx-1" style={{ background: 'rgba(255,255,255,0.08)' }} />

          {/* Add Memory — full label on desktop, icon-only on mobile (BottomNav has the + button) */}
          <motion.button
            id="add-memory-btn"
            onClick={() => setAddOpen(true)}
            whileHover={{ scale: 1.02, y: -0.5 }}
            whileTap={{ scale: 0.96 }}
            className="relative flex items-center gap-1.5 px-3 py-[7px] rounded-[6px] text-white transition-all duration-150"
            style={{
              background:  '#FFB800',
              fontFamily:  'JetBrains Mono, monospace',
              fontSize:    '10px',
              fontWeight:  500,
              letterSpacing: '0.07em',
              textTransform: 'uppercase',
              color:       '#1a0f00',
            }}
          >
            <Plus size={11} />
            <span className="hidden sm:inline">Add Reflection</span>
          </motion.button>
        </div>
      </header>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add Reflection" width="md">
        <MemoryForm onSaved={() => setAddOpen(false)} />
      </Modal>
    </>
  )
}
