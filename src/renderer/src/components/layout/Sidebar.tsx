import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard, User, ScrollText, Zap, MessageCircle, FolderOpen,
  Eye, Network, Settings, ChevronRight, BookOpen,
  Target, Sparkles, BarChart2, Users,
} from 'lucide-react'
import { useAppStore } from '@store/appStore'
import { useTwinStore } from '@store/twinStore'
import { ClerkUserButton } from '@components/auth/AuthGate'
import type { LucideIcon } from 'lucide-react'

interface NavItem {
  path:      string
  icon:      LucideIcon
  label:     string
  shortcut?: string
}

const NAV_ITEMS: NavItem[] = [
  { path: '/dashboard',  icon: LayoutDashboard, label: 'Overview',    shortcut: '⌘1' },
  { path: '/twin',       icon: User,            label: 'Self Model',  shortcut: '⌘2' },
  { path: '/memories',   icon: ScrollText,      label: 'Reflections', shortcut: '⌘3' },
  { path: '/goals',      icon: Target,          label: 'Goals'                        },
  { path: '/digest',     icon: Sparkles,        label: 'Insights'                     },
  { path: '/future',     icon: Zap,             label: 'Futures',     shortcut: '⌘4' },
  { path: '/chat',       icon: MessageCircle,   label: 'Reflect',     shortcut: '⌘5' },
  { path: '/projects',   icon: FolderOpen,      label: 'Projects',    shortcut: '⌘6' },
  { path: '/blindspots', icon: Eye,             label: 'Blind Spots', shortcut: '⌘7' },
  { path: '/graph',      icon: Network,         label: 'Mind Map',    shortcut: '⌘8' },
  { path: '/guide',      icon: BookOpen,        label: 'Guide'                        },
  { path: '/contact',    icon: Users,           label: 'Community'                    },
  { path: '/settings',   icon: Settings,        label: 'Settings',    shortcut: '⌘9' },
]

// Amber active accent — warm premium feel
const AMBER = '#D97706'
const AMBER_DIM = 'rgba(217,119,6,0.18)'

export default function Sidebar() {
  const collapsed  = useAppStore(s => s.sidebarCollapsed)
  const toggle     = useAppStore(s => s.toggleSidebar)
  const profile    = useTwinStore(s => s.profile)
  const blindSpots = useTwinStore(s => s.blindSpots)
  const location   = useLocation()
  const navigate   = useNavigate()

  const modelDepth = profile ? Math.round(profile.confidence * 100) : 0

  return (
    <motion.aside
      className="flex flex-col h-full flex-shrink-0 relative"
      style={{
        background: 'rgba(6,6,10,0.98)',
        borderRight: '1px solid rgba(255,255,255,0.055)',
      }}
      animate={{ width: collapsed ? 64 : 216 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
    >
      {/* Logo */}
      <div
        className="flex items-center gap-3 px-4 py-4 h-[52px] drag-region flex-shrink-0 overflow-hidden"
        style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}
      >
        <motion.button
          onClick={() => navigate('/')}
          className="relative w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 overflow-hidden no-drag"
          style={{
            background: 'linear-gradient(135deg, rgba(217,119,6,0.30) 0%, rgba(245,158,11,0.18) 100%)',
            border: '1px solid rgba(217,119,6,0.40)',
          }}
          whileHover={{ scale: 1.08 }}
          transition={{ duration: 0.15 }}
        >
          <motion.div
            className="absolute inset-0 rounded-lg"
            style={{ background: 'radial-gradient(circle at 30% 30%, rgba(245,158,11,0.45) 0%, transparent 65%)' }}
            animate={{ opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 3, repeat: Infinity }}
          />
          <span
            className="relative z-10 text-[11px] font-bold"
            style={{
              background: 'linear-gradient(135deg, #FCD34D 0%, #D97706 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            O
          </span>
        </motion.button>

        <AnimatePresence>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden flex-shrink-0 flex items-center gap-2"
            >
              <span
                className="text-[13px] font-semibold whitespace-nowrap"
                style={{ letterSpacing: '-0.025em', color: 'rgba(255,255,255,0.78)' }}
              >
                Orivane
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-2.5 py-3 space-y-[2px] overflow-y-auto scrollbar-none no-drag">
        {NAV_ITEMS.map(({ path, icon: Icon, label, shortcut }) => {
          const isActive = location.pathname === path
          const badge    = path === '/blindspots' && blindSpots.length > 0 ? blindSpots.length : null

          return (
            <NavLink key={path} to={path} className="block">
              <div className="relative group">
                <motion.div
                  className="relative flex items-center gap-2.5 rounded-lg px-2.5 py-[7px] cursor-pointer transition-colors duration-150"
                  style={{ color: isActive ? 'rgba(255,255,255,0.88)' : 'rgba(255,255,255,0.34)' }}
                  whileHover={{ color: isActive ? 'rgba(255,255,255,0.88)' : 'rgba(255,255,255,0.62)' }}
                  whileTap={{ scale: 0.97 }}
                  transition={{ duration: 0.12 }}
                >
                  {/* Active background */}
                  {isActive && (
                    <motion.div
                      layoutId="nav-active-bg"
                      className="absolute inset-0 rounded-lg"
                      style={{ background: AMBER_DIM }}
                      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                    />
                  )}

                  {/* Active amber stripe */}
                  {isActive && (
                    <motion.div
                      layoutId="nav-active-stripe"
                      className="absolute left-0 top-[5px] bottom-[5px] w-[2px] rounded-full"
                      style={{ background: AMBER }}
                      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                    />
                  )}

                  <Icon
                    size={14}
                    className="flex-shrink-0 relative z-10"
                    style={{ color: isActive ? AMBER : undefined }}
                  />

                  <AnimatePresence>
                    {!collapsed && (
                      <motion.span
                        className="text-[12.5px] whitespace-nowrap overflow-hidden flex-1 relative z-10 leading-none"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.15 }}
                      >
                        {label}
                      </motion.span>
                    )}
                  </AnimatePresence>

                  {/* Count badge (expanded) */}
                  {badge !== null && !collapsed && (
                    <motion.span
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="relative z-10 flex-shrink-0 text-[9px] font-semibold tabular-nums px-1.5 py-0.5 rounded-full"
                      style={{
                        background: 'rgba(217,119,6,0.15)',
                        color: '#FCD34D',
                        border: '1px solid rgba(217,119,6,0.28)',
                      }}
                    >
                      {badge}
                    </motion.span>
                  )}

                  {/* Dot badge (collapsed) */}
                  {badge !== null && collapsed && (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full z-20"
                      style={{ background: AMBER }}
                    >
                      <motion.div
                        className="absolute inset-0 rounded-full"
                        style={{ background: AMBER }}
                        animate={{ scale: [1, 1.8, 1], opacity: [0.7, 0, 0.7] }}
                        transition={{ duration: 2.5, repeat: Infinity }}
                      />
                    </motion.div>
                  )}
                </motion.div>

                {/* Tooltip — collapsed only */}
                {collapsed && (
                  <div className="absolute left-full top-1/2 -translate-y-1/2 ml-3 z-[300] pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150">
                    <div
                      className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg whitespace-nowrap"
                      style={{ background: '#111114', border: '1px solid rgba(255,255,255,0.09)', boxShadow: '0 8px 32px rgba(0,0,0,0.8)' }}
                    >
                      <span className="text-[12px]" style={{ color: 'rgba(255,255,255,0.72)' }}>{label}</span>
                      {shortcut && (
                        <span className="text-[10px] font-mono" style={{ color: 'rgba(255,255,255,0.22)' }}>{shortcut}</span>
                      )}
                    </div>
                    <div
                      className="absolute top-1/2 -translate-y-1/2 -left-[5px] w-2.5 h-2.5 rotate-45"
                      style={{ background: '#111114', borderLeft: '1px solid rgba(255,255,255,0.09)', borderBottom: '1px solid rgba(255,255,255,0.09)' }}
                    />
                  </div>
                )}
              </div>
            </NavLink>
          )
        })}
      </nav>

      {/* Psychological model depth widget */}
      <AnimatePresence>
        {profile && profile.evidenceCount > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="px-2.5 pb-2 no-drag flex-shrink-0"
          >
            <div
              className="rounded-xl overflow-hidden relative"
              style={{ background: 'rgba(217,119,6,0.05)', border: '1px solid rgba(217,119,6,0.13)' }}
            >
              {/* top shimmer */}
              <div className="pointer-events-none absolute top-0 left-0 right-0 h-px"
                style={{ background: 'linear-gradient(90deg, transparent, rgba(217,119,6,0.25), transparent)' }}
              />
              <AnimatePresence mode="wait">
                {!collapsed ? (
                  <motion.div
                    key="exp"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.18 }}
                    className="p-2.5 space-y-2"
                  >
                    {/* Header row */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <BarChart2 size={9} style={{ color: AMBER }} />
                        <span className="text-[9px] font-bold uppercase tracking-wider" style={{ color: 'rgba(217,119,6,0.70)' }}>
                          Self Model
                        </span>
                      </div>
                      <span
                        className="text-[10px] font-mono tabular-nums font-semibold"
                        style={{ color: modelDepth > 60 ? 'rgba(52,211,153,0.75)' : modelDepth > 30 ? AMBER : 'rgba(255,255,255,0.40)' }}
                      >
                        {modelDepth}%
                      </span>
                    </div>

                    {/* Progress bar */}
                    <div className="h-[3px] rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
                      <motion.div
                        className="h-full rounded-full"
                        style={{
                          background: modelDepth > 60
                            ? 'linear-gradient(90deg, rgba(16,185,129,0.6) 0%, rgba(52,211,153,0.9) 100%)'
                            : `linear-gradient(90deg, ${AMBER}70 0%, ${AMBER} 100%)`
                        }}
                        initial={{ width: 0 }}
                        animate={{ width: `${modelDepth}%` }}
                        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: 0.15 }}
                      />
                    </div>

                    {/* Stats row */}
                    <div className="flex items-center justify-between">
                      <span className="text-[9px]" style={{ color: 'rgba(255,255,255,0.25)' }}>
                        {profile.evidenceCount} reflection{profile.evidenceCount !== 1 ? 's' : ''}
                      </span>
                      <span
                        className="text-[8.5px] font-semibold px-1.5 py-0.5 rounded-full"
                        style={{
                          color: modelDepth > 60 ? 'rgba(52,211,153,0.8)' : modelDepth > 30 ? 'rgba(217,119,6,0.8)' : 'rgba(255,255,255,0.30)',
                          background: modelDepth > 60 ? 'rgba(16,185,129,0.08)' : modelDepth > 30 ? 'rgba(217,119,6,0.08)' : 'rgba(255,255,255,0.04)',
                        }}
                      >
                        {modelDepth > 60 ? 'Strong' : modelDepth > 30 ? 'Growing' : 'Early stage'}
                      </span>
                    </div>

                    {/* Description */}
                    <p className="text-[8.5px] leading-relaxed" style={{ color: 'rgba(255,255,255,0.18)' }}>
                      Your psychological model — built from your own words.
                    </p>
                  </motion.div>
                ) : (
                  <motion.div
                    key="col"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.18 }}
                    className="flex flex-col items-center gap-1 py-2"
                  >
                    <BarChart2 size={11} style={{ color: AMBER }} />
                    <span className="text-[9px] font-mono tabular-nums font-semibold" style={{ color: AMBER }}>{modelDepth}%</span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Clerk user avatar */}
      <div className="px-2.5 pb-2 no-drag flex-shrink-0">
        <AnimatePresence>
          {!collapsed ? (
            <motion.div
              key="user-expanded"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl"
              style={{ background: 'rgba(255,255,255,0.018)', border: '1px solid rgba(255,255,255,0.05)' }}
            >
              <ClerkUserButton />
            </motion.div>
          ) : (
            <motion.div
              key="user-collapsed"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex justify-center py-1"
            >
              <ClerkUserButton />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Collapse toggle */}
      <motion.button
        onClick={toggle}
        className="absolute -right-3 top-[72px] z-20 w-6 h-6 rounded-full flex items-center justify-center no-drag transition-all duration-200"
        style={{
          background: '#0A0A10',
          border: '1px solid rgba(255,255,255,0.10)',
          boxShadow: '0 2px 12px rgba(0,0,0,0.8)',
          color: 'rgba(255,255,255,0.30)',
        }}
        whileHover={{ scale: 1.15, color: 'rgba(255,255,255,0.65)' }}
        whileTap={{ scale: 0.90 }}
      >
        <motion.div
          animate={{ rotate: collapsed ? 0 : 180 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        >
          <ChevronRight size={10} />
        </motion.div>
      </motion.button>
    </motion.aside>
  )
}
