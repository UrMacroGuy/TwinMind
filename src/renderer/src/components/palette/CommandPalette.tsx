import { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import {
  Search, LayoutDashboard, User, Clock, Zap, Rewind, FolderOpen,
  Eye, Network, BookOpen, Settings, Plus, RefreshCw, Brain, ArrowRight
} from 'lucide-react'
import { useTwinStore } from '@store/twinStore'
import type { LucideIcon } from 'lucide-react'

// ── Item definitions ────────────────────────────────────────────────────────

interface PaletteItem {
  id:           string
  label:        string
  description?: string
  icon:         LucideIcon
  group:        'navigate' | 'action'
  shortcut?:    string
  action:       () => void
}

// ── Main component ──────────────────────────────────────────────────────────

export default function CommandPalette() {
  const [open,        setOpen]        = useState(false)
  const [query,       setQuery]       = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef  = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  const recompute = useTwinStore(s => s.recompute)

  const close = useCallback(() => {
    setOpen(false)
    setQuery('')
    setActiveIndex(0)
  }, [])

  // Global Cmd+K / Ctrl+K listener
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setOpen(o => !o)
      }
      if (e.key === 'Escape') close()
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [close])

  // Autofocus input when opened
  useEffect(() => {
    if (open) {
      const t = setTimeout(() => inputRef.current?.focus(), 30)
      return () => clearTimeout(t)
    }
  }, [open])

  const go = useCallback((path: string) => {
    navigate(path)
    close()
  }, [navigate, close])

  const ITEMS: PaletteItem[] = useMemo(() => [
    {
      id: 'dashboard', label: 'Dashboard', description: 'Psychological insights and overview',
      icon: LayoutDashboard, group: 'navigate', shortcut: '⌘1',
      action: () => go('/dashboard')
    },
    {
      id: 'twin', label: 'Self Model', description: 'Personality dimensions and traits',
      icon: User, group: 'navigate', shortcut: '⌘2',
      action: () => go('/twin')
    },
    {
      id: 'memories', label: 'Reflections', description: 'Browse and filter your reflections',
      icon: Clock, group: 'navigate', shortcut: '⌘3',
      action: () => go('/memories')
    },
    {
      id: 'future', label: 'Future Simulator', description: 'Model future scenarios from your patterns',
      icon: Zap, group: 'navigate', shortcut: '⌘4',
      action: () => go('/future')
    },
    {
      id: 'past', label: 'Past Simulator', description: 'Revisit past decisions with your model',
      icon: Rewind, group: 'navigate', shortcut: '⌘5',
      action: () => go('/past')
    },
    {
      id: 'projects', label: 'Projects', description: 'Track active projects and milestones',
      icon: FolderOpen, group: 'navigate', shortcut: '⌘6',
      action: () => go('/projects')
    },
    {
      id: 'blindspots', label: 'Blind Spots', description: 'Evidence-based patterns to review',
      icon: Eye, group: 'navigate', shortcut: '⌘7',
      action: () => go('/blindspots')
    },
    {
      id: 'graph', label: 'Mind Map', description: 'Living map of your goals and beliefs',
      icon: Network, group: 'navigate', shortcut: '⌘8',
      action: () => go('/graph')
    },
    {
      id: 'guide', label: 'How It Works', description: 'Learn about the Orivane engine',
      icon: BookOpen, group: 'navigate',
      action: () => go('/guide')
    },
    {
      id: 'settings', label: 'Settings', description: 'Configure Orivane and manage data',
      icon: Settings, group: 'navigate', shortcut: '⌘9',
      action: () => go('/settings')
    },
    {
      id: 'add-memory', label: 'Add Reflection', description: 'Capture a journal, goal, or decision',
      icon: Plus, group: 'action',
      action: () => { document.getElementById('add-memory-btn')?.click(); close() }
    },
    {
      id: 'recompute', label: 'Refresh Analysis', description: 'Rebuild personality profile from all reflections',
      icon: RefreshCw, group: 'action',
      action: () => { recompute(); close() }
    },
  ], [go, recompute, close])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return ITEMS
    return ITEMS.filter(item =>
      item.label.toLowerCase().includes(q) ||
      item.description?.toLowerCase().includes(q)
    )
  }, [query, ITEMS])

  // Reset index when filter changes
  useEffect(() => setActiveIndex(0), [query])

  // Keyboard navigation inside list
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex(i => (i + 1) % filtered.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex(i => (i - 1 + filtered.length) % filtered.length)
    } else if (e.key === 'Enter') {
      filtered[activeIndex]?.action()
    }
  }

  // Scroll active item into view
  useEffect(() => {
    const list = listRef.current
    const active = list?.querySelector<HTMLElement>('[data-active="true"]')
    if (active && list) {
      const { top, bottom } = active.getBoundingClientRect()
      const { top: lt, bottom: lb } = list.getBoundingClientRect()
      if (bottom > lb) active.scrollIntoView({ block: 'end' })
      if (top < lt)    active.scrollIntoView({ block: 'start' })
    }
  }, [activeIndex])

  const navItems    = filtered.filter(i => i.group === 'navigate')
  const actionItems = filtered.filter(i => i.group === 'action')

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            key="palette-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-[9300] bg-black/60 backdrop-blur-[2px]"
            onClick={close}
          />

          {/* Panel */}
          <motion.div
            key="palette-panel"
            initial={{ opacity: 0, scale: 0.96, y: -12 }}
            animate={{ opacity: 1, scale: 1,    y: 0   }}
            exit={{    opacity: 0, scale: 0.97, y: -6  }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="fixed z-[9400] top-[18%] left-1/2 -translate-x-1/2"
            onClick={e => e.stopPropagation()}
          >
            <div
              className="w-[540px] rounded-2xl bg-[#0b0b0b]/98 border border-white/[0.10]
                         shadow-modal backdrop-blur-[24px] overflow-hidden"
            >
              {/* Top shimmer */}
              <div className="pointer-events-none absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/[0.10] to-transparent" />

              {/* Search input */}
              <div className="flex items-center gap-3 px-4 py-3.5 border-b border-white/[0.06]">
                <Search size={14} className="text-white/28 flex-shrink-0" />
                <input
                  ref={inputRef}
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Search pages, actions…"
                  className="flex-1 bg-transparent text-[14px] text-white/75 placeholder:text-white/20
                             outline-none caret-white/40"
                />
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <kbd className="px-1.5 py-0.5 text-[10px] text-white/20 bg-white/[0.05] rounded border border-white/[0.07] font-mono">
                    ESC
                  </kbd>
                </div>
              </div>

              {/* Results */}
              <div
                ref={listRef}
                className="max-h-[360px] overflow-y-auto scrollbar-none py-2"
              >
                {filtered.length === 0 && (
                  <div className="flex flex-col items-center justify-center py-10 text-center">
                    <Brain size={20} className="text-white/14 mb-2" />
                    <p className="text-[12px] text-white/25">No results for "{query}"</p>
                  </div>
                )}

                {navItems.length > 0 && (
                  <div>
                    <p className="px-4 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/18">
                      Navigate
                    </p>
                    {navItems.map((item, idx) => {
                      const globalIdx = filtered.indexOf(item)
                      return (
                        <PaletteRow
                          key={item.id}
                          item={item}
                          active={globalIdx === activeIndex}
                          onHover={() => setActiveIndex(globalIdx)}
                        />
                      )
                    })}
                  </div>
                )}

                {actionItems.length > 0 && (
                  <div className={navItems.length > 0 ? 'mt-1 pt-1 border-t border-white/[0.05]' : ''}>
                    <p className="px-4 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/18">
                      Actions
                    </p>
                    {actionItems.map(item => {
                      const globalIdx = filtered.indexOf(item)
                      return (
                        <PaletteRow
                          key={item.id}
                          item={item}
                          active={globalIdx === activeIndex}
                          onHover={() => setActiveIndex(globalIdx)}
                        />
                      )
                    })}
                  </div>
                )}
              </div>

              {/* Footer hint */}
              <div className="px-4 py-2.5 border-t border-white/[0.05] flex items-center gap-4">
                {[
                  { keys: ['↑', '↓'], label: 'navigate' },
                  { keys: ['↵'],       label: 'open' },
                  { keys: ['ESC'],     label: 'close' },
                ].map(({ keys, label }) => (
                  <div key={label} className="flex items-center gap-1.5">
                    <div className="flex items-center gap-1">
                      {keys.map(k => (
                        <kbd key={k} className="px-1.5 py-0.5 text-[10px] text-white/22 bg-white/[0.04] rounded border border-white/[0.07] font-mono leading-none">
                          {k}
                        </kbd>
                      ))}
                    </div>
                    <span className="text-[10px] text-white/18">{label}</span>
                  </div>
                ))}
                <div className="ml-auto flex items-center gap-1.5">
                  <kbd className="px-1.5 py-0.5 text-[10px] text-white/22 bg-white/[0.04] rounded border border-white/[0.07] font-mono leading-none">
                    ⌘K
                  </kbd>
                  <span className="text-[10px] text-white/18">toggle</span>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}

// ── Row component ──────────────────────────────────────────────────────────

function PaletteRow({
  item,
  active,
  onHover
}: {
  item: PaletteItem
  active: boolean
  onHover: () => void
}) {
  const Icon = item.icon

  return (
    <button
      data-active={active}
      onClick={item.action}
      onMouseEnter={onHover}
      className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors duration-100 relative ${
        active ? 'bg-white/[0.055]' : 'hover:bg-white/[0.03]'
      }`}
    >
      {/* Active left stripe */}
      {active && (
        <div className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-full bg-white/40" />
      )}

      <div className={`p-1.5 rounded-lg flex-shrink-0 transition-colors ${active ? 'bg-white/[0.08]' : 'bg-white/[0.04]'}`}>
        <Icon size={13} className={active ? 'text-white/72' : 'text-white/35'} />
      </div>

      <div className="flex-1 min-w-0">
        <p className={`text-[13px] font-medium transition-colors ${active ? 'text-white/82' : 'text-white/45'}`}>
          {item.label}
        </p>
        {item.description && (
          <p className="text-[11px] text-white/25 break-words">{item.description}</p>
        )}
      </div>

      {item.shortcut && (
        <kbd className="flex-shrink-0 px-1.5 py-0.5 text-[10px] text-white/20 bg-white/[0.04] rounded border border-white/[0.06] font-mono">
          {item.shortcut}
        </kbd>
      )}

      {active && (
        <ArrowRight size={11} className="flex-shrink-0 text-white/25" />
      )}
    </button>
  )
}
