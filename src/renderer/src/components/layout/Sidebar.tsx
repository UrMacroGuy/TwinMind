import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard, User, Clock, Zap, MessageSquare, FolderOpen,
  Eye, Network, Settings, ChevronRight, BookOpen, Sparkles, Home,
  Target, Newspaper
} from 'lucide-react'
import { useAppStore } from '@store/appStore'
import { useTwinStore } from '@store/twinStore'
import { useLicenseStore } from '@store/licenseStore'
import { ClerkUserButton } from '@components/auth/AuthGate'
import type { LucideIcon } from 'lucide-react'

interface NavItem {
  path:      string
  icon:      LucideIcon
  label:     string
  shortcut?: string
}

const NAV_ITEMS: NavItem[] = [
  { path: '/dashboard',  icon: LayoutDashboard, label: 'Dashboard',    shortcut: '⌘1' },
  { path: '/twin',       icon: User,            label: 'Twin Profile', shortcut: '⌘2' },
  { path: '/memories',   icon: Clock,           label: 'Memory',       shortcut: '⌘3' },
  { path: '/goals',      icon: Target,          label: 'Goals'                        },
  { path: '/digest',     icon: Newspaper,       label: 'Weekly Digest'                },
  { path: '/future',     icon: Zap,             label: 'Future Self',  shortcut: '⌘4' },
  { path: '/chat',       icon: MessageSquare,   label: 'Twin Chat',    shortcut: '⌘5' },
  { path: '/projects',   icon: FolderOpen,      label: 'Projects',     shortcut: '⌘6' },
  { path: '/blindspots', icon: Eye,             label: 'Blind Spots',  shortcut: '⌘7' },
  { path: '/graph',      icon: Network,         label: 'Knowledge',    shortcut: '⌘8' },
  { path: '/guide',      icon: BookOpen,        label: 'How It Works' },
  { path: '/settings',   icon: Settings,        label: 'Settings',     shortcut: '⌘9' },
]

// All routes use the same neutral Apple-style active treatment
const NAV_ACCENT_INACTIVE = 'text-white/35'
const NAV_ACCENT_ACTIVE   = 'text-white/85'

const PRO_ROUTES = new Set(['/future', '/chat', '/graph', '/blindspots'])

export default function Sidebar() {
  const collapsed  = useAppStore(s => s.sidebarCollapsed)
  const toggle     = useAppStore(s => s.toggleSidebar)
  const profile    = useTwinStore(s => s.profile)
  const blindSpots = useTwinStore(s => s.blindSpots)
  const isPro      = useLicenseStore(s => s.isPro)
  const location   = useLocation()
  const navigate   = useNavigate()

  return (
    <motion.aside
      className="flex flex-col h-full bg-black border-r flex-shrink-0 relative"
      style={{ borderColor: 'rgba(255,255,255,0.07)' }}
      animate={{ width: collapsed ? 64 : 220 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-4 border-b h-[52px] drag-region flex-shrink-0 overflow-hidden" style={{ borderColor: 'rgba(255,255,255,0.07)' }}>
        <motion.button
          onClick={() => navigate('/')}
          className="relative w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 overflow-hidden no-drag bg-white/[0.06] border border-white/[0.10]"
          whileHover={{ scale: 1.06 }}
          transition={{ duration: 0.15 }}
        >
          <span className="relative z-10 text-[11px] font-bold text-white/80">
            T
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
              <span className="text-[13px] font-semibold text-white/75 whitespace-nowrap" style={{ letterSpacing: '-0.02em' }}>
                TwinMind
              </span>
              {isPro && (
                <span className="text-[9px] font-semibold text-white/55 bg-white/[0.06] border border-white/[0.10] px-1.5 py-0.5 rounded-full uppercase tracking-wider flex-shrink-0">
                  Pro
                </span>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-2.5 py-3 space-y-px overflow-y-auto scrollbar-none no-drag">
        {NAV_ITEMS.map(({ path, icon: Icon, label, shortcut }) => {
          const isActive  = location.pathname === path
          const badge     = path === '/blindspots' && blindSpots.length > 0 ? blindSpots.length : null
          const needsPro  = PRO_ROUTES.has(path) && !isPro

          return (
            <NavLink key={path} to={path} className="block">
              <div className="relative group">
                <motion.div
                  className={`
                    relative flex items-center gap-2.5 rounded-lg px-2.5 py-[7px] cursor-pointer
                    transition-colors duration-150
                    ${isActive ? 'text-white/90' : 'text-white/38 hover:text-white/60'}
                  `}
                  whileTap={{ scale: 0.97 }}
                  transition={{ duration: 0.12 }}
                >
                  {/* Active bg */}
                  {isActive && (
                    <motion.div
                      layoutId="nav-active-bg"
                      className="absolute inset-0 rounded-lg"
                      style={{ background: 'rgba(255,255,255,0.05)' }}
                      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                    />
                  )}

                  {/* Active stripe — Apple #0071e3 */}
                  {isActive && (
                    <motion.div
                      layoutId="nav-active-stripe"
                      className="absolute left-0 top-[5px] bottom-[5px] w-[2px] rounded-full"
                      style={{ background: '#0071e3' }}
                      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                    />
                  )}

                  <Icon
                    size={14}
                    className={`flex-shrink-0 relative z-10 transition-colors duration-150 ${isActive ? NAV_ACCENT_ACTIVE : NAV_ACCENT_INACTIVE}`}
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

                  {/* Pro lock dot (collapsed) */}
                  {needsPro && collapsed && (
                    <div className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-violet-500/70" />
                  )}

                  {/* Pro tag (expanded) */}
                  {needsPro && !collapsed && (
                    <motion.span
                      initial={{ opacity: 0, scale: 0 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="relative z-10 flex-shrink-0 text-[9px] font-medium px-1.5 py-0.5 rounded-full text-white/30 border border-white/[0.10]"
                    >
                      Pro
                    </motion.span>
                  )}

                  {/* Count badge (expanded) */}
                  {badge !== null && !collapsed && (
                    <motion.span
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="relative z-10 flex-shrink-0 text-[9px] font-semibold tabular-nums px-1.5 py-0.5 rounded-full bg-white/[0.06] text-white/50 border border-white/[0.10]"
                    >
                      {badge}
                    </motion.span>
                  )}

                  {/* Dot badge (collapsed) */}
                  {badge !== null && collapsed && (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-amber-400/70 z-20"
                    >
                      <motion.div
                        className="absolute inset-0 rounded-full bg-amber-400/50"
                        animate={{ scale: [1, 1.8, 1], opacity: [0.7, 0, 0.7] }}
                        transition={{ duration: 2.5, repeat: Infinity }}
                      />
                    </motion.div>
                  )}
                </motion.div>

                {/* Tooltip — only when collapsed */}
                {collapsed && (
                  <div
                    className="absolute left-full top-1/2 -translate-y-1/2 ml-3 z-[300]
                               pointer-events-none opacity-0 group-hover:opacity-100
                               transition-opacity duration-150"
                  >
                    <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg
                                    bg-[#111111] border border-white/[0.08]
                                    whitespace-nowrap"
                      style={{ boxShadow: '0 8px 32px rgba(0,0,0,0.8)' }}
                    >
                      <span className="text-[12px] text-white/72">{label}</span>
                      {needsPro && <span className="text-[9px] text-white/35 font-medium">Pro</span>}
                      {shortcut && (
                        <span className="text-[10px] text-white/22 font-mono">{shortcut}</span>
                      )}
                    </div>
                    <div className="absolute top-1/2 -translate-y-1/2 -left-[5px] w-2.5 h-2.5
                                    bg-[#111111] border-l border-b border-white/[0.08]
                                    rotate-45" />
                  </div>
                )}
              </div>
            </NavLink>
          )
        })}
      </nav>

      {/* Twin confidence widget */}
      <AnimatePresence>
        {profile && profile.evidenceCount > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="px-2.5 pb-2 no-drag flex-shrink-0"
          >
            <div className="rounded-xl bg-white/[0.03] border p-2.5 overflow-hidden relative" style={{ borderColor: 'rgba(255,255,255,0.07)' }}>

              <AnimatePresence mode="wait">
                {!collapsed ? (
                  <motion.div key="exp" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-white/28">Confidence</span>
                      <motion.span className="text-[10px] font-mono text-white/45" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}>
                        {Math.round(profile.confidence * 100)}%
                      </motion.span>
                    </div>
                    <div className="h-[2px] bg-white/[0.05] rounded-full overflow-hidden">
                      <motion.div
                        className="h-full rounded-full"
                        style={{
                          background: profile.confidence > 0.65
                            ? 'linear-gradient(90deg, rgba(52,211,153,0.7), rgba(110,231,183,0.9))'
                            : profile.confidence > 0.3
                            ? 'linear-gradient(90deg, rgba(251,191,36,0.7), rgba(252,211,77,0.9))'
                            : 'rgba(255,255,255,0.35)'
                        }}
                        initial={{ width: 0 }}
                        animate={{ width: `${profile.confidence * 100}%` }}
                        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
                      />
                    </div>
                    <p className="text-[10px] text-white/22">{profile.evidenceCount} memories</p>
                  </motion.div>
                ) : (
                  <motion.div key="col" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} className="flex justify-center">
                    <span className="text-[9px] font-mono text-white/32">{Math.round(profile.confidence * 100)}%</span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* User avatar + sign-out (Clerk mode only — null in Electron) */}
      <div className="px-2.5 pb-2 no-drag flex-shrink-0">
        <AnimatePresence>
          {!collapsed ? (
            <motion.div
              key="user-expanded"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl border"
              style={{ background: 'rgba(255,255,255,0.02)', borderColor: 'rgba(255,255,255,0.06)' }}
            >
              <ClerkUserButton />
              <div className="min-w-0 flex-1">
                <p className="text-[11px] text-white/40 truncate">Your account</p>
              </div>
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

      {/* Upgrade button — shown when not Pro */}
      {!isPro && (
        <div className="px-2.5 pb-3 no-drag flex-shrink-0">
          <motion.button
            onClick={() => navigate('/pricing')}
            whileHover={{ scale: 1.015, y: -0.5 }}
            whileTap={{ scale: 0.97 }}
            className="relative w-full overflow-hidden rounded-[8px]"
            style={{
              background: '#0071e3',
            }}
          >
            <AnimatePresence mode="wait">
              {!collapsed ? (
                <motion.div
                  key="expanded"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="relative z-10 flex items-center justify-between px-3 py-2.5"
                >
                  <div className="flex items-center gap-2">
                    <Sparkles size={12} className="text-white/90" />
                    <div>
                      <p className="text-[11px] font-semibold text-white leading-none">Upgrade to Pro</p>
                      <p className="text-[9px] text-white/60 mt-0.5">Unlock all features</p>
                    </div>
                  </div>
                  <ChevronRight size={12} className="text-white/60" />
                </motion.div>
              ) : (
                <motion.div
                  key="collapsed"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="relative z-10 flex items-center justify-center py-2.5"
                >
                  <Sparkles size={14} className="text-white/90" />
                </motion.div>
              )}
            </AnimatePresence>
          </motion.button>
        </div>
      )}

      {/* Collapse toggle */}
      <motion.button
        onClick={toggle}
        className="absolute -right-3 top-[72px] z-20 w-6 h-6 rounded-full bg-black border border-white/[0.10] flex items-center justify-center text-white/30 hover:text-white/65 transition-all duration-200 no-drag"
        style={{ boxShadow: '0 2px 12px rgba(0,0,0,0.7)' }}
        whileHover={{ scale: 1.15 }}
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
