import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard, User, Clock, Zap, FolderOpen,
  Eye, Network, Settings, ChevronRight, BookOpen, Sparkles,
  Target, CalendarDays, Flame
} from 'lucide-react'
import { useAppStore } from '@store/appStore'
import { useTwinStore } from '@store/twinStore'
import { useLicenseStore } from '@store/licenseStore'
import { useMemoryStore } from '@store/memoryStore'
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
  { path: '/future',     icon: Zap,             label: 'Future Self',  shortcut: '⌘4' },
  { path: '/projects',   icon: FolderOpen,      label: 'Projects',     shortcut: '⌘5' },
  { path: '/blindspots', icon: Eye,             label: 'Blind Spots',  shortcut: '⌘6' },
  { path: '/goals',      icon: Target,          label: 'Goals',        shortcut: '⌘7' },
  { path: '/digest',     icon: CalendarDays,    label: 'Weekly Digest',shortcut: '⌘8' },
  { path: '/graph',      icon: Network,         label: 'Knowledge'                    },
  { path: '/guide',      icon: BookOpen,        label: 'How It Works'                 },
  { path: '/settings',   icon: Settings,        label: 'Settings'                     },
]

const NAV_ACCENT: Record<string, { icon: string; stripe: string; bg: string; glow: string }> = {
  '/dashboard':  { icon: 'text-sky-400',     stripe: 'bg-sky-400/60',     bg: 'bg-sky-950/50',     glow: '56,189,248'  },
  '/twin':       { icon: 'text-violet-400',  stripe: 'bg-violet-400/60',  bg: 'bg-violet-950/50',  glow: '167,139,250' },
  '/memories':   { icon: 'text-teal-400',    stripe: 'bg-teal-400/60',    bg: 'bg-teal-950/50',    glow: '45,212,191'  },
  '/future':     { icon: 'text-cyan-400',    stripe: 'bg-cyan-400/60',    bg: 'bg-cyan-950/50',    glow: '34,211,238'  },
  '/projects':   { icon: 'text-orange-400',  stripe: 'bg-orange-400/60',  bg: 'bg-orange-950/50',  glow: '251,146,60'  },
  '/blindspots': { icon: 'text-red-400',     stripe: 'bg-red-400/60',     bg: 'bg-red-950/50',     glow: '248,113,113' },
  '/goals':      { icon: 'text-sky-400',     stripe: 'bg-sky-400/60',     bg: 'bg-sky-950/50',     glow: '56,189,248'  },
  '/digest':     { icon: 'text-indigo-400',  stripe: 'bg-indigo-400/60',  bg: 'bg-indigo-950/50',  glow: '129,140,248' },
  '/graph':      { icon: 'text-amber-400',   stripe: 'bg-amber-400/60',   bg: 'bg-amber-950/50',   glow: '251,191,36'  },
  '/guide':      { icon: 'text-slate-400',   stripe: 'bg-slate-400/50',   bg: 'bg-slate-900/30',   glow: '148,163,184' },
  '/settings':   { icon: 'text-zinc-400',    stripe: 'bg-zinc-400/50',    bg: 'bg-zinc-900/30',    glow: '161,161,170' },
}

const PRO_ROUTES = new Set(['/future', '/graph', '/blindspots'])

export default function Sidebar() {
  const collapsed  = useAppStore(s => s.sidebarCollapsed)
  const toggle     = useAppStore(s => s.toggleSidebar)
  const profile    = useTwinStore(s => s.profile)
  const blindSpots = useTwinStore(s => s.blindSpots)
  const isPro      = useLicenseStore(s => s.isPro)
  const memories   = useMemoryStore(s => s.memories)
  const location   = useLocation()
  const navigate   = useNavigate()

  // Live streak computed from available memories
  const liveStreak = (() => {
    if (memories.length === 0) return 0
    const daySet = new Set(memories.map(m => {
      const d = new Date(m.createdAt)
      return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
    }))
    let s = 0
    const cursor = new Date()
    for (let i = 0; i < 365; i++) {
      const key = `${cursor.getFullYear()}-${cursor.getMonth()}-${cursor.getDate()}`
      if (daySet.has(key)) { s++; cursor.setDate(cursor.getDate() - 1) }
      else { if (i === 0) { cursor.setDate(cursor.getDate() - 1); continue } break }
    }
    return s
  })()

  return (
    <motion.aside
      className="flex flex-col h-full bg-[#070707] border-r border-white/[0.04] flex-shrink-0 relative"
      animate={{ width: collapsed ? 64 : 224 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
    >
      {/* Ambient glow top */}
      <div className="pointer-events-none absolute top-0 left-0 right-0 h-32 bg-gradient-to-b from-white/[0.012] to-transparent" />

      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-4 border-b border-white/[0.04] h-[52px] drag-region flex-shrink-0 overflow-hidden">
        <motion.button
          onClick={() => navigate('/')}
          className="relative w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 overflow-hidden no-drag"
          style={{ background: 'linear-gradient(135deg, rgba(139,92,246,0.25) 0%, rgba(56,189,248,0.15) 100%)', border: '1px solid rgba(139,92,246,0.30)' }}
          whileHover={{ scale: 1.08 }}
          transition={{ duration: 0.18 }}
        >
          <motion.div
            className="absolute inset-0 rounded-lg"
            style={{ background: 'radial-gradient(circle at 30% 30%, rgba(167,139,250,0.3) 0%, transparent 70%)' }}
            animate={{ opacity: [0.4, 1, 0.4] }}
            transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut', repeatDelay: 0.5 }}
          />
          <span
            className="relative z-10 text-xs font-bold"
            style={{ background: 'linear-gradient(135deg, #c4b5fd 0%, #7dd3fc 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}
          >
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
              <span className="text-[13px] font-semibold text-white/68 whitespace-nowrap tracking-tight">
                TwinMind
              </span>
              {isPro && (
                <span className="text-[8px] font-bold text-violet-400 bg-violet-500/10 border border-violet-500/20 px-1.5 py-0.5 rounded-full uppercase tracking-wider flex-shrink-0">
                  Pro
                </span>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-2 py-3 space-y-0.5 overflow-y-auto scrollbar-none no-drag">
        {NAV_ITEMS.map(({ path, icon: Icon, label, shortcut }) => {
          const isActive  = location.pathname === path
          const badge     = path === '/blindspots' && blindSpots.length > 0 ? blindSpots.length : null
          const accent    = NAV_ACCENT[path] ?? { icon: 'text-white/60', stripe: 'bg-white/50', bg: 'bg-white/[0.07]', glow: '255,255,255' }
          const needsPro  = PRO_ROUTES.has(path) && !isPro

          return (
            <NavLink key={path} to={path} className="block">
              <div className="relative group">
                <motion.div
                  className={`
                    relative flex items-center gap-3 rounded-lg px-2.5 py-[7px] cursor-pointer
                    transition-colors duration-150
                    ${isActive ? 'text-white/85' : 'text-white/28 hover:text-white/60'}
                  `}
                  whileHover={!isActive ? { x: 1.5 } : {}}
                  whileTap={{ scale: 0.97 }}
                  transition={{ duration: 0.12 }}
                >
                  {/* Active bg */}
                  {isActive && (
                    <motion.div
                      layoutId="nav-active-bg"
                      className={`absolute inset-0 ${accent.bg} rounded-lg overflow-hidden`}
                      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                    >
                      <div
                        className="absolute -top-3 -right-3 w-14 h-14 rounded-full opacity-70"
                        style={{ background: `radial-gradient(circle, rgba(${accent.glow},0.22) 0%, transparent 70%)` }}
                      />
                    </motion.div>
                  )}

                  {/* Hover bg */}
                  {!isActive && (
                    <div className="absolute inset-0 bg-white/0 group-hover:bg-white/[0.03] rounded-lg transition-colors duration-150" />
                  )}

                  {/* Active stripe */}
                  {isActive && (
                    <motion.div
                      layoutId="nav-active-stripe"
                      className={`absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-full ${accent.stripe}`}
                      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                    />
                  )}

                  <Icon
                    size={14}
                    className={`flex-shrink-0 relative z-10 transition-all duration-150 group-hover:scale-105 ${isActive ? accent.icon : ''}`}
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
                      className="relative z-10 flex-shrink-0 text-[8px] font-bold px-1.5 py-0.5 rounded-full bg-violet-500/10 text-violet-400/60 border border-violet-500/15"
                    >
                      Pro
                    </motion.span>
                  )}

                  {/* Count badge (expanded) */}
                  {badge !== null && !collapsed && (
                    <motion.span
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="relative z-10 flex-shrink-0 text-[9px] font-bold tabular-nums px-1.5 py-0.5 rounded-full bg-amber-400/15 text-amber-400/75 border border-amber-400/20"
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
                                    bg-[#161616] border border-white/[0.09] shadow-deep
                                    whitespace-nowrap"
                    >
                      <span className="text-[12px] text-white/70">{label}</span>
                      {needsPro && <span className="text-[9px] text-violet-400/60 font-medium">Pro</span>}
                      {shortcut && (
                        <span className="text-[10px] text-white/25 font-mono">{shortcut}</span>
                      )}
                    </div>
                    <div className="absolute top-1/2 -translate-y-1/2 -left-[5px] w-2.5 h-2.5
                                    bg-[#161616] border-l border-b border-white/[0.09]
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
            <div className="rounded-lg bg-white/[0.02] border border-white/[0.05] p-2.5 overflow-hidden relative">
              <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/[0.08] to-transparent" />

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
                    <div className="flex items-center justify-between">
                      <p className="text-[10px] text-white/22">{profile.evidenceCount} memories</p>
                      {liveStreak > 0 && (
                        <div className="flex items-center gap-1">
                          <Flame size={9} className={liveStreak >= 7 ? 'text-amber-400/80' : 'text-white/25'} />
                          <span className={`text-[10px] font-mono tabular-nums ${liveStreak >= 7 ? 'text-amber-400/70' : 'text-white/28'}`}>
                            {liveStreak}d
                          </span>
                        </div>
                      )}
                    </div>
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

      {/* Upgrade button — shown when not Pro */}
      {!isPro && (
        <div className="px-2.5 pb-3 no-drag flex-shrink-0">
          <motion.button
            onClick={() => navigate('/pricing')}
            whileHover={{ scale: 1.02, y: -0.5 }}
            whileTap={{ scale: 0.97 }}
            className="relative w-full overflow-hidden rounded-xl"
            style={{
              background: 'linear-gradient(135deg, rgba(109,40,217,0.75) 0%, rgba(139,92,246,0.85) 50%, rgba(56,189,248,0.6) 100%)',
              border: '1px solid rgba(139,92,246,0.35)',
              boxShadow: '0 0 18px rgba(139,92,246,0.18)',
            }}
          >
            {/* Shimmer sweep */}
            <motion.div
              className="absolute inset-0 pointer-events-none"
              style={{ background: 'linear-gradient(105deg, transparent 30%, rgba(255,255,255,0.10) 50%, transparent 70%)' }}
              animate={{ x: ['-100%', '100%'] }}
              transition={{ duration: 2.8, repeat: Infinity, ease: 'linear', repeatDelay: 2 }}
            />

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
                    <Sparkles size={12} className="text-white/80" />
                    <div>
                      <p className="text-[11px] font-semibold text-white/88 leading-none">Upgrade to Pro</p>
                      <p className="text-[9px] text-white/45 mt-0.5">Unlock all features</p>
                    </div>
                  </div>
                  <ChevronRight size={12} className="text-white/50" />
                </motion.div>
              ) : (
                <motion.div
                  key="collapsed"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="relative z-10 flex items-center justify-center py-2.5"
                >
                  <Sparkles size={14} className="text-white/80" />
                </motion.div>
              )}
            </AnimatePresence>
          </motion.button>

          {/* Collapsed tooltip */}
          {collapsed && (
            <div className="absolute left-full bottom-16 ml-3 z-[300] pointer-events-none opacity-0 group-hover:opacity-100">
              <div className="px-2.5 py-1.5 rounded-lg bg-[#161616] border border-violet-500/20 whitespace-nowrap">
                <span className="text-[12px] text-violet-300/80">Upgrade to Pro</span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Collapse toggle */}
      <motion.button
        onClick={toggle}
        className="absolute -right-3 top-[72px] z-20 w-6 h-6 rounded-full bg-[#0d0d0d] border border-white/[0.10] flex items-center justify-center text-white/25 hover:text-white/65 hover:border-violet-500/[0.25] transition-all duration-200 no-drag"
        style={{ boxShadow: '0 2px 12px rgba(0,0,0,0.5)' }}
        whileHover={{ scale: 1.18, boxShadow: '0 2px 16px rgba(139,92,246,0.15)' }}
        whileTap={{ scale: 0.88 }}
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
