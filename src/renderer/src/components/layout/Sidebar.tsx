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

// Design-system amber — Ultra-Dark Intelligence palette
const AMBER        = '#FFB800'
const AMBER_DIM    = 'rgba(255,184,0,0.10)'
const AMBER_BORDER = 'rgba(255,184,0,0.22)'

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
        background:  '#0A0A0A',
        borderRight: '1px solid rgba(255,255,255,0.05)',
      }}
      animate={{ width: collapsed ? 64 : 280 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
    >
      {/* Wordmark */}
      <div
        className="flex items-center gap-3 px-4 py-4 h-[60px] drag-region flex-shrink-0 overflow-hidden"
        style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}
      >
        {/* O icon button */}
        <motion.button
          onClick={() => navigate('/')}
          className="relative w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 overflow-hidden no-drag"
          style={{
            background: 'linear-gradient(135deg, rgba(255,184,0,0.22) 0%, rgba(255,184,0,0.08) 100%)',
            border: `1px solid ${AMBER_BORDER}`,
          }}
          whileHover={{ scale: 1.08 }}
          transition={{ duration: 0.15 }}
        >
          <motion.div
            className="absolute inset-0 rounded-lg"
            style={{ background: 'radial-gradient(circle at 30% 30%, rgba(255,184,0,0.35) 0%, transparent 65%)' }}
            animate={{ opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 3.5, repeat: Infinity }}
          />
          <span
            className="relative z-10 text-[11px] font-bold"
            style={{
              fontFamily: 'Geist, Inter, sans-serif',
              background: 'linear-gradient(135deg, #FFE566 0%, #FFB800 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            O
          </span>
        </motion.button>

        {/* Wordmark text — hidden when collapsed */}
        <AnimatePresence>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -6 }}
              transition={{ duration: 0.18 }}
              className="overflow-hidden no-drag"
            >
              <p
                className="leading-none"
                style={{
                  fontFamily:    'Geist, Inter, sans-serif',
                  fontSize:      '15px',
                  fontWeight:    600,
                  letterSpacing: '-0.03em',
                  background:    'linear-gradient(135deg, #e5e2e1 0%, rgba(229,226,225,0.60) 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor:  'transparent',
                }}
              >
                Orivane
              </p>
              <p
                className="mt-[3px]"
                style={{
                  fontFamily:    'JetBrains Mono, monospace',
                  fontSize:      '8px',
                  fontWeight:    500,
                  letterSpacing: '0.13em',
                  textTransform: 'uppercase',
                  color:         'rgba(255,184,0,0.42)',
                  whiteSpace:    'nowrap',
                }}
              >
                Cognitive OS
              </p>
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
                  className="relative flex items-center gap-3 px-3 py-[8px] cursor-pointer transition-colors duration-150 overflow-hidden"
                  style={{
                    color:      isActive ? AMBER : 'rgba(213,196,171,0.50)',
                    background: isActive ? AMBER_DIM : 'transparent',
                    borderLeft: isActive ? `2px solid ${AMBER}` : '2px solid transparent',
                  }}
                  whileHover={{
                    color:      isActive ? AMBER : 'rgba(229,226,225,0.80)',
                    background: isActive ? AMBER_DIM : 'rgba(255,255,255,0.03)',
                  }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ duration: 0.12 }}
                >
                  <Icon
                    size={14}
                    className="flex-shrink-0 relative z-10"
                  />

                  <AnimatePresence>
                    {!collapsed && (
                      <motion.span
                        className="whitespace-nowrap overflow-hidden flex-1 relative z-10 leading-none"
                        style={{
                          fontFamily:    'JetBrains Mono, monospace',
                          fontSize:      '10.5px',
                          fontWeight:    500,
                          letterSpacing: '0.08em',
                          textTransform: 'uppercase',
                        }}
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
                        fontFamily: 'JetBrains Mono, monospace',
                        background: AMBER_DIM,
                        color:      '#FFE566',
                        border:     `1px solid ${AMBER_BORDER}`,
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
                      style={{ background: '#111111', border: '1px solid rgba(255,255,255,0.08)', boxShadow: '0 8px 32px rgba(0,0,0,0.9)' }}
                    >
                      <span style={{
                        fontFamily:    'JetBrains Mono, monospace',
                        fontSize:      '10px',
                        fontWeight:    500,
                        letterSpacing: '0.08em',
                        textTransform: 'uppercase',
                        color:         'rgba(229,226,225,0.72)',
                      }}>{label}</span>
                      {shortcut && (
                        <span className="text-[10px] font-mono" style={{ color: 'rgba(255,255,255,0.20)' }}>{shortcut}</span>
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
              style={{ background: 'rgba(255,184,0,0.04)', border: `1px solid ${AMBER_BORDER}` }}
            >
              {/* top shimmer */}
              <div className="pointer-events-none absolute top-0 left-0 right-0 h-px"
                style={{ background: 'linear-gradient(90deg, transparent, rgba(255,184,0,0.28), transparent)' }}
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
                        <span style={{
                          fontFamily:    'JetBrains Mono, monospace',
                          fontSize:      '9px',
                          fontWeight:    500,
                          letterSpacing: '0.11em',
                          textTransform: 'uppercase',
                          color:         'rgba(255,184,0,0.62)',
                        }}>
                          Self Model
                        </span>
                      </div>
                      <span
                        className="text-[10px] font-mono tabular-nums font-semibold"
                        style={{ color: modelDepth > 60 ? 'rgba(52,211,153,0.80)' : modelDepth > 30 ? AMBER : 'rgba(229,226,225,0.35)' }}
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
                      <span className="text-[9px]" style={{ fontFamily: 'JetBrains Mono, monospace', color: 'rgba(229,226,225,0.22)' }}>
                        {profile.evidenceCount} reflection{profile.evidenceCount !== 1 ? 's' : ''}
                      </span>
                      <span
                        style={{
                          fontFamily:    'JetBrains Mono, monospace',
                          fontSize:      '8px',
                          fontWeight:    500,
                          letterSpacing: '0.07em',
                          textTransform: 'uppercase',
                          padding:       '2px 6px',
                          borderRadius:  '99px',
                          color:         modelDepth > 60 ? 'rgba(52,211,153,0.8)' : modelDepth > 30 ? 'rgba(255,184,0,0.8)' : 'rgba(229,226,225,0.28)',
                          background:    modelDepth > 60 ? 'rgba(16,185,129,0.08)' : modelDepth > 30 ? 'rgba(255,184,0,0.08)' : 'rgba(255,255,255,0.04)',
                        }}
                      >
                        {modelDepth > 60 ? 'Strong' : modelDepth > 30 ? 'Growing' : 'Early'}
                      </span>
                    </div>

                    {/* Description */}
                    <p style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '8px', letterSpacing: '0.04em', lineHeight: 1.5, color: 'rgba(229,226,225,0.16)' }}>
                      Built from your own words.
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
          background: '#0D0D0D',
          border:     '1px solid rgba(255,255,255,0.09)',
          boxShadow:  '0 2px 12px rgba(0,0,0,0.9)',
          color:      'rgba(229,226,225,0.28)',
        }}
        whileHover={{ scale: 1.15, color: AMBER }}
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
