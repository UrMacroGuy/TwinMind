import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard, User, ScrollText, Zap, FolderOpen,
  Eye, Network, Settings, ChevronRight, BookOpen,
  Target, Sparkles, BarChart2, Users,
} from 'lucide-react'
import { useAppStore } from '@store/appStore'
import { useTwinStore } from '@store/twinStore'
import { ClerkUserButton } from '@components/auth/AuthGate'
import type { LucideIcon } from 'lucide-react'

interface NavItem {
  path:  string
  icon:  LucideIcon
  label: string
}

const NAV_ITEMS: NavItem[] = [
  { path: '/dashboard',  icon: LayoutDashboard, label: 'Overview'    },
  { path: '/today',      icon: BookOpen,        label: 'Journal'     },
  { path: '/twin',       icon: User,            label: 'Self Model'  },
  { path: '/memories',   icon: ScrollText,      label: 'Reflections' },
  { path: '/goals',      icon: Target,          label: 'Goals'       },
  { path: '/digest',     icon: Sparkles,        label: 'Insights'    },
  { path: '/future',     icon: Zap,             label: 'Futures'     },
  { path: '/projects',   icon: FolderOpen,      label: 'Projects'    },
  { path: '/blindspots', icon: Eye,             label: 'Blind Spots' },
  { path: '/graph',      icon: Network,         label: 'Mind Map'    },
  { path: '/guide',      icon: BookOpen,        label: 'Guide'       },
  { path: '/contact',    icon: Users,           label: 'Community'   },
  { path: '/settings',   icon: Settings,        label: 'Settings'    },
]

const ACCENT    = '#C47F17'
const ACCENT_BG = 'rgba(196,127,23,0.13)'

export default function Sidebar() {
  const collapsed  = useAppStore(s => s.sidebarCollapsed)
  const toggle     = useAppStore(s => s.toggleSidebar)
  const profile    = useTwinStore(s => s.profile)
  const blindSpots = useTwinStore(s => s.blindSpots)
  const location   = useLocation()
  const navigate   = useNavigate()

  const confidence = profile ? Math.round(profile.confidence * 100) : 0

  return (
    <motion.aside
      className="flex flex-col h-full flex-shrink-0 relative"
      style={{
        background: '#0E0D0B',
        borderRight: '1px solid rgba(255,235,205,0.07)',
      }}
      animate={{ width: collapsed ? 64 : 220 }}
      transition={{ duration: 0.24, ease: [0.4, 0, 0.2, 1] }}
    >
      {/* Logo */}
      <div
        className="flex items-center gap-3 px-4 h-[52px] drag-region flex-shrink-0 overflow-hidden"
        style={{ borderBottom: '1px solid rgba(255,235,205,0.06)' }}
      >
        <button
          onClick={() => navigate('/')}
          className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 no-drag transition-opacity duration-150 hover:opacity-80"
          style={{
            background: ACCENT_BG,
            border: `1px solid rgba(196,127,23,0.32)`,
          }}
        >
          <span className="text-[12px] font-bold" style={{ color: ACCENT }}>O</span>
        </button>

        <AnimatePresence>
          {!collapsed && (
            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.14 }}
              className="text-[13px] font-semibold whitespace-nowrap overflow-hidden"
              style={{ color: 'rgba(255,255,255,0.75)', letterSpacing: '-0.01em' }}
            >
              Orivane
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-2.5 py-3 space-y-0.5 overflow-y-auto scrollbar-none no-drag">
        {NAV_ITEMS.map(({ path, icon: Icon, label }) => {
          const isActive = location.pathname === path
          const badge    = path === '/blindspots' && blindSpots.length > 0 ? blindSpots.length : null

          return (
            <NavLink key={path} to={path} className="block">
              <div className="relative group">
                <div
                  className={`flex items-center gap-2.5 rounded-md px-2.5 py-[7px] cursor-pointer transition-colors duration-150 ${
                    isActive
                      ? 'text-white/88'
                      : 'text-white/42 hover:text-white/70 hover:bg-white/[0.04]'
                  }`}
                  style={isActive ? { background: ACCENT_BG } : {}}
                >
                  {/* Active stripe */}
                  {isActive && (
                    <div
                      className="absolute left-0 top-[5px] bottom-[5px] w-[2px] rounded-full"
                      style={{ background: ACCENT }}
                    />
                  )}

                  <Icon
                    size={14}
                    className="flex-shrink-0 relative z-10"
                    style={{ color: isActive ? ACCENT : 'inherit' }}
                  />

                  <AnimatePresence>
                    {!collapsed && (
                      <motion.span
                        className="text-[12.5px] whitespace-nowrap overflow-hidden flex-1 relative z-10 leading-none"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.14 }}
                      >
                        {label}
                      </motion.span>
                    )}
                  </AnimatePresence>

                  {/* Badge expanded */}
                  {badge !== null && !collapsed && (
                    <span
                      className="relative z-10 flex-shrink-0 text-[10px] font-semibold tabular-nums px-1.5 py-0.5 rounded-full"
                      style={{
                        background: 'rgba(196,127,23,0.13)',
                        color: '#E49A2A',
                        border: '1px solid rgba(196,127,23,0.24)',
                      }}
                    >
                      {badge}
                    </span>
                  )}

                  {/* Badge collapsed */}
                  {badge !== null && collapsed && (
                    <div
                      className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full z-20"
                      style={{ background: ACCENT }}
                    />
                  )}
                </div>

                {/* Tooltip */}
                {collapsed && (
                  <div className="absolute left-full top-1/2 -translate-y-1/2 ml-3 z-[300] pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150">
                    <div
                      className="px-2.5 py-1.5 rounded-lg whitespace-nowrap"
                      style={{
                        background: '#1D1A16',
                        border: '1px solid rgba(255,235,205,0.11)',
                        boxShadow: '0 4px 16px rgba(0,0,0,0.65)',
                        fontSize: 12,
                        color: 'rgba(255,255,255,0.75)',
                      }}
                    >
                      {label}
                    </div>
                    <div
                      className="absolute top-1/2 -translate-y-1/2 -left-[5px] w-2.5 h-2.5 rotate-45"
                      style={{
                        background: '#1D1A16',
                        borderLeft: '1px solid rgba(255,235,205,0.11)',
                        borderBottom: '1px solid rgba(255,235,205,0.11)',
                      }}
                    />
                  </div>
                )}
              </div>
            </NavLink>
          )
        })}
      </nav>

      {/* Self Model depth */}
      {profile && profile.evidenceCount > 0 && (
        <div className="px-2.5 pb-2 no-drag flex-shrink-0">
          <div
            className="rounded-xl overflow-hidden"
            style={{
              background: 'rgba(196,127,23,0.06)',
              border: '1px solid rgba(196,127,23,0.11)',
            }}
          >
            {!collapsed ? (
              <div className="p-2.5 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <BarChart2 size={9} style={{ color: ACCENT }} />
                    <span
                      className="text-[10px] font-semibold uppercase tracking-wider"
                      style={{ color: 'rgba(196,127,23,0.65)' }}
                    >
                      Self Model
                    </span>
                  </div>
                  <span
                    className="text-[11px] font-mono tabular-nums font-semibold"
                    style={{ color: ACCENT }}
                  >
                    {confidence}%
                  </span>
                </div>

                <div className="h-[3px] rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.07)' }}>
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{
                      width: `${confidence}%`,
                      background: `linear-gradient(90deg, rgba(196,127,23,0.55) 0%, ${ACCENT} 100%)`,
                    }}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-[10px]" style={{ color: 'rgba(255,255,255,0.28)' }}>
                    {profile.evidenceCount} reflection{profile.evidenceCount !== 1 ? 's' : ''}
                  </span>
                  <span
                    className="text-[9.5px] font-semibold px-1.5 py-0.5 rounded-full"
                    style={{
                      color:       confidence > 60 ? 'rgba(52,211,153,0.85)' : 'rgba(196,127,23,0.80)',
                      background:  confidence > 60 ? 'rgba(16,185,129,0.08)' : 'rgba(196,127,23,0.08)',
                    }}
                  >
                    {confidence > 60 ? 'Strong' : confidence > 30 ? 'Growing' : 'Early'}
                  </span>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-1 py-2">
                <BarChart2 size={11} style={{ color: ACCENT }} />
                <span className="text-[9px] font-mono tabular-nums font-semibold" style={{ color: ACCENT }}>
                  {confidence}%
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* User avatar */}
      <div className="px-2.5 pb-3 no-drag flex-shrink-0">
        {!collapsed ? (
          <div
            className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl"
            style={{
              background: 'rgba(255,255,255,0.02)',
              border: '1px solid rgba(255,235,205,0.06)',
            }}
          >
            <ClerkUserButton />
          </div>
        ) : (
          <div className="flex justify-center py-1">
            <ClerkUserButton />
          </div>
        )}
      </div>

      {/* Collapse toggle */}
      <button
        onClick={toggle}
        className="absolute -right-3 top-[72px] z-20 w-6 h-6 rounded-full flex items-center justify-center no-drag transition-colors duration-150"
        style={{
          background: '#1D1A16',
          border: '1px solid rgba(255,235,205,0.12)',
          boxShadow: '0 2px 8px rgba(0,0,0,0.55)',
          color: 'rgba(255,255,255,0.35)',
        }}
        onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.65)' }}
        onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.35)' }}
      >
        <motion.div
          animate={{ rotate: collapsed ? 0 : 180 }}
          transition={{ duration: 0.24, ease: [0.4, 0, 0.2, 1] }}
        >
          <ChevronRight size={10} />
        </motion.div>
      </button>
    </motion.aside>
  )
}
