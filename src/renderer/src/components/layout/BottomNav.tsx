/**
 * BottomNav — mobile-only navigation bar (hidden on md+ screens).
 *
 * Structure:
 *   [ Home ] [ Memory ] [ ⊕ ] [ Twin ] [ More ]
 *
 * The "More" tab opens a slide-up sheet with all remaining features
 * (Chat, Future Self, Blind Spots, Knowledge Graph, Goals, Digest, Projects)
 * plus Settings and How It Works — giving phone users access to everything.
 */
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard, Clock, Plus, User, LayoutGrid,
  MessageSquare, Zap, Eye, Network, Target, Sparkles,
  Layers, Settings, BookOpen, ChevronRight,
} from 'lucide-react'
import { useState } from 'react'
import Modal from '@components/ui/Modal'
import MemoryForm from '@components/memory/MemoryForm'
import { useLicenseStore } from '@store/licenseStore'

// ── Nav items shown directly in the bar ──────────────────────────────────────
const BOTTOM_NAV = [
  { path: '/dashboard', icon: LayoutDashboard, label: 'Home'   },
  { path: '/memories',  icon: Clock,           label: 'Memory' },
  // centre slot = ⊕ add button
  { path: '/twin',      icon: User,            label: 'Twin'   },
  // right-most = More (not a NavLink — opens sheet)
]

// ── All routes housed inside the More sheet ──────────────────────────────────
const MORE_PATHS = new Set([
  '/chat', '/future', '/blindspots', '/graph',
  '/goals', '/digest', '/projects', '/settings', '/guide',
])

// Feature rows — each gets a coloured icon tile (iOS-style)
const MORE_FEATURES = [
  { path: '/chat',       icon: MessageSquare, label: 'Chat with Twin',  pro: true,  iconBg: 'rgba(139,92,246,0.18)',  iconColor: 'text-violet-400' },
  { path: '/future',     icon: Zap,           label: 'Future Self',      pro: true,  iconBg: 'rgba(34,211,238,0.15)',  iconColor: 'text-cyan-400'   },
  { path: '/blindspots', icon: Eye,           label: 'Blind Spots',      pro: true,  iconBg: 'rgba(248,113,113,0.15)', iconColor: 'text-red-400'    },
  { path: '/graph',      icon: Network,       label: 'Knowledge Graph',  pro: true,  iconBg: 'rgba(251,191,36,0.15)', iconColor: 'text-amber-400'  },
  { path: '/goals',      icon: Target,        label: 'Goals',            pro: false, iconBg: 'rgba(52,211,153,0.15)', iconColor: 'text-emerald-400'},
  { path: '/digest',     icon: Sparkles,      label: 'Weekly Digest',    pro: true,  iconBg: 'rgba(99,102,241,0.18)', iconColor: 'text-indigo-400' },
  { path: '/projects',   icon: Layers,        label: 'Projects',         pro: false, iconBg: 'rgba(251,146,60,0.15)', iconColor: 'text-orange-400' },
]

// Secondary links at the bottom of the sheet
const MORE_APP = [
  { path: '/settings', icon: Settings, label: 'Settings'     },
  { path: '/guide',    icon: BookOpen, label: 'How It Works' },
]

// ── More Sheet ───────────────────────────────────────────────────────────────

function MoreSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate   = useNavigate()
  const { isPro }  = useLicenseStore()

  const go = (path: string) => { onClose(); navigate(path) }

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop — z-[65] sits above FeedbackWidget button (z-[60]) */}
          <motion.div
            key="bd"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-[65] bg-black/60 backdrop-blur-sm md:hidden"
            onClick={onClose}
          />

          {/* Sheet — z-[75] above FeedbackWidget button, below FeedbackWidget modal */}
          <motion.div
            key="sheet"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 36 }}
            className="fixed bottom-0 left-0 right-0 z-[75] md:hidden rounded-t-[28px] overflow-hidden"
            style={{
              backgroundColor: 'rgba(9,9,9,0.98)',
              borderTop:  '1px solid rgba(255,255,255,0.09)',
              borderLeft: '1px solid rgba(255,255,255,0.06)',
              borderRight:'1px solid rgba(255,255,255,0.06)',
              paddingBottom: 'calc(env(safe-area-inset-bottom) + 20px)',
            }}
          >
            {/* Drag handle */}
            <div className="flex justify-center pt-3.5 pb-2">
              <div className="w-9 h-[3px] rounded-full bg-white/18" />
            </div>

            <div className="px-4 pt-2 pb-1">

              {/* Features section label */}
              <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-white/20 mb-3 px-1">
                Features
              </p>

              {/* Feature list — single column, iOS-style icon tiles */}
              <div className="space-y-1 mb-4">
                {MORE_FEATURES.map(({ path, icon: Icon, label, pro, iconBg, iconColor }) => (
                  <motion.button
                    key={path}
                    onClick={() => go(path)}
                    whileTap={{ scale: 0.97 }}
                    className="w-full flex items-center gap-3.5 px-3 py-2.5 rounded-2xl text-left active:bg-white/[0.04] transition-colors"
                  >
                    {/* Coloured icon tile */}
                    <div
                      className="w-10 h-10 rounded-[14px] flex items-center justify-center flex-shrink-0"
                      style={{ background: iconBg, border: '1px solid rgba(255,255,255,0.07)' }}
                    >
                      <Icon size={18} className={iconColor} />
                    </div>

                    <span className="text-[14px] text-white/68 font-medium flex-1 leading-tight">
                      {label}
                    </span>

                    {/* Pro badge — only when not subscribed */}
                    {pro && !isPro && (
                      <span className="text-[8px] font-bold text-violet-400/90 bg-violet-500/10 border border-violet-500/20 px-1.5 py-0.5 rounded-full flex-shrink-0">
                        PRO
                      </span>
                    )}

                    <ChevronRight size={14} className="text-white/18 flex-shrink-0" />
                  </motion.button>
                ))}
              </div>

              {/* Divider */}
              <div className="h-px mx-1 mb-3" style={{ background: 'rgba(255,255,255,0.06)' }} />

              {/* App links */}
              <div className="space-y-0.5">
                {MORE_APP.map(({ path, icon: Icon, label }) => (
                  <motion.button
                    key={path}
                    onClick={() => go(path)}
                    whileTap={{ scale: 0.98 }}
                    className="w-full flex items-center gap-3.5 px-3 py-2.5 rounded-xl text-left transition-colors active:bg-white/[0.03]"
                  >
                    <div className="w-10 h-10 rounded-[14px] flex items-center justify-center flex-shrink-0"
                      style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}>
                      <Icon size={16} className="text-white/30" />
                    </div>
                    <span className="text-[14px] text-white/40 font-medium flex-1">
                      {label}
                    </span>
                    <ChevronRight size={13} className="text-white/18" />
                  </motion.button>
                ))}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}

// ── NavTab ────────────────────────────────────────────────────────────────────

function NavTab({ path, icon: Icon, label }: { path: string; icon: typeof Settings; label: string }) {
  const location = useLocation()
  const active   = location.pathname === path

  return (
    <NavLink
      to={path}
      className="flex-1 flex flex-col items-center justify-center py-2.5 gap-1 min-w-0 relative select-none"
    >
      <Icon
        size={22}
        className={`transition-colors duration-150 ${active ? 'text-white/90' : 'text-white/32'}`}
      />
      <span className={`text-[10px] font-medium transition-colors duration-150 ${active ? 'text-white/80' : 'text-white/28'}`}>
        {label}
      </span>
      <AnimatePresence>
        {active && (
          <motion.div
            key="dot"
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{   opacity: 0, scale: 0 }}
            transition={{ duration: 0.2 }}
            className="absolute bottom-1.5 w-1 h-1 rounded-full bg-[#0071e3]"
          />
        )}
      </AnimatePresence>
    </NavLink>
  )
}

// ── BottomNav ─────────────────────────────────────────────────────────────────

export default function BottomNav() {
  const location = useLocation()
  const [addOpen,  setAddOpen]  = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)

  // "More" tab lights up when the active route lives inside the sheet
  const moreActive = MORE_PATHS.has(location.pathname)

  return (
    <>
      <nav
        className="
          md:hidden fixed bottom-0 left-0 right-0 z-50
          flex items-stretch
          border-t border-white/[0.08]
          backdrop-blur-xl
        "
        style={{ paddingBottom: 'env(safe-area-inset-bottom)', backgroundColor: 'var(--bg-base)' }}
      >
        {/* Left two tabs: Home · Memory */}
        {BOTTOM_NAV.slice(0, 2).map(tab => <NavTab key={tab.path} {...tab} />)}

        {/* Centre: Add Memory */}
        <div className="flex-1 flex items-center justify-center py-1">
          <motion.button
            onClick={() => setAddOpen(true)}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.90 }}
            className="w-12 h-12 rounded-full flex items-center justify-center shadow-lg shadow-black/40"
            style={{ background: '#0071e3' }}
          >
            <Plus size={22} className="text-white" />
          </motion.button>
        </div>

        {/* Twin tab */}
        <NavTab {...BOTTOM_NAV[2]} />

        {/* More tab */}
        <button
          onClick={() => setMoreOpen(true)}
          className="flex-1 flex flex-col items-center justify-center py-2.5 gap-1 min-w-0 relative select-none"
        >
          <LayoutGrid
            size={22}
            className={`transition-colors duration-150 ${moreActive ? 'text-white/90' : 'text-white/32'}`}
          />
          <span className={`text-[10px] font-medium transition-colors duration-150 ${moreActive ? 'text-white/80' : 'text-white/28'}`}>
            More
          </span>
          <AnimatePresence>
            {moreActive && (
              <motion.div
                key="dot"
                initial={{ opacity: 0, scale: 0 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{   opacity: 0, scale: 0 }}
                transition={{ duration: 0.2 }}
                className="absolute bottom-1.5 w-1 h-1 rounded-full bg-[#0071e3]"
              />
            )}
          </AnimatePresence>
        </button>
      </nav>

      {/* Add Memory modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add Memory" width="md">
        <MemoryForm onSaved={() => setAddOpen(false)} />
      </Modal>

      {/* More sheet */}
      <MoreSheet open={moreOpen} onClose={() => setMoreOpen(false)} />
    </>
  )
}
