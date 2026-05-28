import { useEffect, useState, useMemo, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Search, Plus, Zap, Calendar, X, TrendingUp, Flame, BookOpen, Download, Upload } from 'lucide-react'
import { Input } from '@components/ui/Input'
import Button from '@components/ui/Button'
import Modal from '@components/ui/Modal'
import MemoryCard from '@components/memory/MemoryCard'
import MemoryForm from '@components/memory/MemoryForm'
import { useMemoryStore } from '@store/memoryStore'
import { useToastStore } from '@store/toastStore'
import type { Memory, MemoryType, TimelineEntry } from '../../../../shared/types'
import { MEMORY_TYPES } from '../../../../shared/constants'

const ALL_TYPES = ['all', ...MEMORY_TYPES] as const

const TYPE_COLORS: Record<string, string> = {
  milestone: '#a78bfa',
  shift:     '#fb923c',
  habit:     '#4ade80',
  project:   '#60a5fa',
  belief:    '#facc15',
  growth:    '#34d399'
}

// ─── Timeline dot component with pulse ──────────────────────────────────────

function TimelineDot({ color, index }: { color: string; index: number }) {
  return (
    <div className="relative flex-shrink-0">
      {/* Pulse ring */}
      <motion.div
        className="absolute rounded-full"
        style={{
          width: 10, height: 10, top: 2, left: 0,
          backgroundColor: color,
          opacity: 0.25
        }}
        animate={{ scale: [1, 1.8, 1], opacity: [0.25, 0, 0.25] }}
        transition={{
          duration: 2.8,
          repeat: Infinity,
          delay: (index % 5) * 0.5,
          ease: 'easeOut'
        }}
      />
      {/* Core dot */}
      <div
        className="w-2.5 h-2.5 rounded-full mt-1 relative z-10"
        style={{ backgroundColor: color }}
      />
    </div>
  )
}

// ─── Timeline entry card ─────────────────────────────────────────────────────

function TimelineEntryCard({ entry, index }: { entry: TimelineEntry; index: number }) {
  const color = TYPE_COLORS[entry.type] ?? '#6b7280'
  const significance = Math.round(entry.significance * 100)

  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.35, delay: index * 0.05, ease: [0.16, 1, 0.3, 1] }}
      className="flex gap-4"
    >
      <div className="flex flex-col items-center">
        <TimelineDot color={color} index={index} />
        <div className="w-px flex-1 mt-1" style={{ backgroundColor: `${color}22` }} />
      </div>
      <motion.div
        className="pb-5 flex-1 min-w-0 group"
        whileHover={{ x: 2 }}
        transition={{ duration: 0.15 }}
      >
        <div className="flex items-start justify-between gap-2 mb-1">
          <span className="text-[11px] font-mono text-white/32">{entry.period}</span>
          <span
            className="text-[10px] px-1.5 py-0.5 rounded font-medium flex-shrink-0"
            style={{ backgroundColor: `${color}1a`, color }}
          >
            {entry.type}
          </span>
        </div>
        <p className="text-[13px] text-white/72 font-medium mb-1">{entry.title}</p>
        <p className="text-[12px] text-white/40 leading-relaxed">{entry.description}</p>
        <div className="mt-2.5 flex items-center gap-2.5">
          <div className="h-[3px] w-20 rounded-full bg-white/[0.05] overflow-hidden">
            <motion.div
              className="h-full rounded-full"
              style={{ backgroundColor: color }}
              initial={{ width: 0 }}
              animate={{ width: `${significance}%` }}
              transition={{ duration: 0.7, delay: index * 0.04 + 0.2, ease: [0.16, 1, 0.3, 1] }}
            />
          </div>
          <span className="text-[11px] text-white/28">{significance}% significance</span>
          {entry.evidenceIds.length > 0 && (
            <span className="text-[11px] text-white/22">{entry.evidenceIds.length} evidence</span>
          )}
        </div>
      </motion.div>
    </motion.div>
  )
}

// ─── Sliding tab indicator ────────────────────────────────────────────────────

function TabSwitcher({
  active,
  onChange
}: {
  active: 'memories' | 'timeline'
  onChange: (t: 'memories' | 'timeline') => void
}) {
  const tabs = [
    { id: 'memories' as const, label: 'Memories' },
    { id: 'timeline' as const, label: 'Timeline' }
  ]

  return (
    <div className="flex rounded-lg overflow-hidden border border-white/[0.06] mb-3 relative p-0.5 bg-white/[0.02]">
      {/* Sliding pill — CSS transition only, no layoutId (avoids AnimatePresence deadlock) */}
      <div
        className="absolute inset-0.5 rounded-md bg-white/[0.09] transition-all duration-200"
        style={{
          width: 'calc(50% - 2px)',
          left: active === 'memories' ? '2px' : 'calc(50%)'
        }}
      />

      {tabs.map(tab => (
        <button
          key={tab.id}
          onClick={() => onChange(tab.id)}
          className={`
            relative z-10 flex-1 py-1.5 text-[11.5px] font-medium transition-colors duration-150
            ${active === tab.id ? 'text-white/78' : 'text-white/30 hover:text-white/52'}
          `}
        >
          {tab.label}
        </button>
      ))}
    </div>
  )
}

// ─── Memory stats bar ────────────────────────────────────────────────────────

function MemoryStatsBar({ memories }: { memories: Memory[] }) {
  if (memories.length === 0) return null

  const avgEmo      = memories.reduce((s, m) => s + (m.emotionScore ?? 0), 0) / memories.length
  const thisWeek    = memories.filter(m => m.createdAt >= Date.now() - 7 * 86400000).length
  const avgImp      = memories.reduce((s, m) => s + (m.importance ?? 0), 0) / memories.length

  const moodLabel   = avgEmo >  0.2 ? 'Positive' : avgEmo < -0.15 ? 'Stressed' : 'Neutral'
  const moodColor   = avgEmo >  0.2 ? 'text-emerald-400/80' : avgEmo < -0.15 ? 'text-red-400/70' : 'text-white/45'

  const chips = [
    { icon: <BookOpen size={10} />,  label: 'total',      value: String(memories.length), color: 'text-white/62'        },
    { icon: <TrendingUp size={10} />, label: 'this week', value: String(thisWeek),         color: 'text-amber-400/80'   },
    { icon: <Flame size={10} />,     label: 'mood',       value: moodLabel,                color: moodColor             },
    { icon: <Zap size={10} />,       label: 'avg signal', value: `${Math.round(avgImp * 100)}%`, color: 'text-amber-400/75' },
  ]

  return (
    <div className="flex items-center gap-2 px-4 py-2 border-b border-white/[0.04] bg-white/[0.01] overflow-x-auto scrollbar-none">
      {chips.map((c, i) => (
        <div key={i} className="flex-shrink-0 flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.03] border border-white/[0.05]">
          <span className={c.color}>{c.icon}</span>
          <span className={`text-[11px] font-medium tabular-nums ${c.color}`}>{c.value}</span>
          <span className="text-[9.5px] text-white/20">{c.label}</span>
        </div>
      ))}
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function MemoryTimeline() {
  const { memories, isLoading, loadMemories, searchMemories } = useMemoryStore()
  const { addToast } = useToastStore()
  const [searchQuery, setSearchQuery]   = useState('')
  const [activeType, setActiveType]     = useState<string>('all')
  const [searchResults, setSearchResults] = useState<typeof memories | null>(null)
  const [searching, setSearching]       = useState(false)
  const [addOpen, setAddOpen]           = useState(false)
  const [sortBy, setSortBy]             = useState<'date' | 'importance'>('date')
  const [activeTab, setActiveTab]       = useState<'memories' | 'timeline'>('memories')
  const [timelineEntries, setTimelineEntries] = useState<TimelineEntry[]>([])
  const [timelineLoading, setTimelineLoading] = useState(false)
  const [autoGenerating, setAutoGenerating]   = useState(false)
  const [importing, setImporting]             = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // ── Export: download all memories as JSON ───────────────────────────────────
  const handleExport = async () => {
    try {
      const all = await window.api.memory.list({})
      const blob = new Blob([JSON.stringify(all, null, 2)], { type: 'application/json' })
      const url  = URL.createObjectURL(blob)
      const a    = document.createElement('a')
      a.href     = url
      a.download = `orivane-reflections-${new Date().toISOString().slice(0, 10)}.json`
      a.click()
      URL.revokeObjectURL(url)
      addToast({ type: 'success', message: `Exported ${all.length} memories` })
    } catch (e) {
      addToast({ type: 'error', message: 'Export failed' })
    }
  }

  // ── Import: read JSON file and create each memory ───────────────────────────
  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    e.target.value = ''   // reset so same file can be re-selected
    setImporting(true)
    try {
      const text = await file.text()
      const parsed = JSON.parse(text)
      // Accept both bare array and { memories: [...] } (Settings export format)
      const items: unknown[] = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.memories)
          ? parsed.memories
          : []

      if (items.length === 0) {
        addToast({ type: 'error', message: 'No memories found in this file' })
        return
      }

      let created = 0
      let failed  = 0
      for (const item of items) {
        const m = item as Record<string, unknown>
        if (!m.content || typeof m.content !== 'string') { failed++; continue }
        try {
          await window.api.memory.create({
            content:      m.content,
            type:         (m.type as MemoryType) ?? 'note',
            importance:   typeof m.importance === 'number' ? m.importance : undefined,
            emotionScore: typeof m.emotionScore === 'number' ? m.emotionScore : undefined,
            tags:         Array.isArray(m.tags) ? m.tags : [],
            source:       typeof m.source === 'string' ? m.source : 'import',
            metadata:     (m.metadata as Record<string, unknown>) ?? {},
          })
          created++
        } catch { failed++ }
      }

      await loadMemories({ limit: 500 })
      addToast({
        type: created > 0 ? 'success' : 'error',
        message: failed > 0
          ? `Imported ${created} memories (${failed} skipped)`
          : `Imported ${created} memories`
      })
    } catch {
      addToast({ type: 'error', message: 'Invalid JSON file' })
    } finally {
      setImporting(false)
    }
  }

  useEffect(() => { loadMemories({ limit: 500 }) }, [])

  useEffect(() => {
    if (activeTab === 'timeline' && timelineEntries.length === 0) loadTimeline()
  }, [activeTab])

  const loadTimeline = async () => {
    setTimelineLoading(true)
    try {
      const entries = await window.api.timeline.list()
      setTimelineEntries(entries)
    } finally {
      setTimelineLoading(false)
    }
  }

  const handleAutoGenerate = async () => {
    setAutoGenerating(true)
    try {
      const entries = await window.api.timeline.autoGenerate()
      setTimelineEntries(entries)
    } finally {
      setAutoGenerating(false)
    }
  }

  const handleSearch = async () => {
    if (!searchQuery.trim()) { setSearchResults(null); return }
    setSearching(true)
    try {
      const results = await searchMemories(searchQuery)
      setSearchResults(results)
    } finally {
      setSearching(false)
    }
  }

  useEffect(() => {
    if (!searchQuery.trim()) setSearchResults(null)
  }, [searchQuery])

  const displayed = useMemo(() => {
    // Exclude internal onboarding entries from the user-facing memories list
    const base = (searchResults ?? memories).filter(m => (m as any).source !== 'onboarding')
    let filtered = base
    if (activeType !== 'all') filtered = filtered.filter(m => m.type === activeType)
    if (sortBy === 'importance') filtered = [...filtered].sort((a, b) => b.importance - a.importance)
    return filtered
  }, [searchResults, memories, activeType, sortBy])

  const groupedTimeline = useMemo(() => {
    const years: Record<string, TimelineEntry[]> = {}
    timelineEntries.forEach(e => {
      const year = e.period.split('-')[0]
      if (!years[year]) years[year] = []
      years[year].push(e)
    })
    return Object.entries(years).sort((a, b) => b[0].localeCompare(a[0]))
  }, [timelineEntries])

  return (
    <div className="flex flex-col md:flex-row h-full">

      {/* ── Mobile filter strip (hidden on desktop) ─────────────────────── */}
      <div className="md:hidden flex-shrink-0">
        <div className="px-3 pt-3">
          <TabSwitcher active={activeTab} onChange={setActiveTab} />
        </div>
        {activeTab === 'memories' && (
          <div className="flex gap-1.5 px-3 pb-2 overflow-x-auto scrollbar-none">
            {ALL_TYPES.map(t => (
              <button
                key={t}
                onClick={() => setActiveType(t)}
                className={`flex-shrink-0 px-2.5 py-1 rounded-full text-[11px] border transition-all ${
                  activeType === t
                    ? 'text-white/80 bg-white/[0.08] border-white/[0.10]'
                    : 'text-white/28 border-white/[0.05]'
                }`}
              >
                {t === 'all' ? 'All' : t}
              </button>
            ))}
            <div className="flex-shrink-0 w-px mx-0.5 bg-white/[0.06]" />
            {(['date', 'importance'] as const).map(s => (
              <button
                key={s}
                onClick={() => setSortBy(s)}
                className={`flex-shrink-0 px-2.5 py-1 rounded-full text-[11px] border transition-all ${
                  sortBy === s
                    ? 'text-white/80 bg-white/[0.08] border-white/[0.10]'
                    : 'text-white/28 border-white/[0.05]'
                }`}
              >
                By {s}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ── Desktop Sidebar (hidden on mobile) ──────────────────────────── */}
      <div className="hidden md:block w-48 flex-shrink-0 border-r border-white/[0.04] p-3 space-y-0.5 overflow-y-auto scrollbar-none bg-white/[0.008]">
        <TabSwitcher active={activeTab} onChange={setActiveTab} />

        {activeTab === 'memories' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.2 }}
            className="space-y-0.5"
          >
            <p className="text-[10px] text-white/25 font-semibold uppercase tracking-widest px-2 pt-1 pb-2">
              Filter by type
            </p>
            {ALL_TYPES.map(t => (
              <motion.button
                key={t}
                onClick={() => setActiveType(t)}
                whileTap={{ scale: 0.97 }}
                className={`w-full text-left px-2.5 py-1.5 rounded-md text-[11.5px] transition-all duration-150 relative group ${
                  activeType === t
                    ? 'text-amber-300/85'
                    : 'text-white/30 hover:text-white/55'
                }`}
              >
                {activeType === t && (
                  <div className="absolute inset-0 rounded-md" style={{ background: 'rgba(217,119,6,0.09)', border: '1px solid rgba(217,119,6,0.15)' }} />
                )}
                <span className="relative z-10">{t === 'all' ? 'All memories' : t.replace('_', ' ')}</span>
              </motion.button>
            ))}
            <div className="pt-2 mt-1 border-t border-white/[0.04] space-y-0.5">
              <p className="text-[10px] text-white/25 font-semibold uppercase tracking-widest px-2 pt-1 pb-1.5">Sort</p>
              {(['date', 'importance'] as const).map(s => (
                <motion.button
                  key={s}
                  onClick={() => setSortBy(s)}
                  whileTap={{ scale: 0.97 }}
                  className={`w-full text-left px-2.5 py-1.5 rounded-md text-[11.5px] transition-all relative ${
                    sortBy === s ? 'text-amber-300/85' : 'text-white/30 hover:text-white/55'
                  }`}
                >
                  {sortBy === s && (
                    <div className="absolute inset-0 rounded-md" style={{ background: 'rgba(217,119,6,0.09)', border: '1px solid rgba(217,119,6,0.15)' }} />
                  )}
                  <span className="relative z-10">By {s}</span>
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}

        {activeTab === 'timeline' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.2 }}
            className="space-y-2 px-2 pt-1"
          >
            <p className="text-[10px] text-white/25 font-semibold uppercase tracking-widest pb-1">Legend</p>
            {Object.entries(TYPE_COLORS).map(([type, color]) => (
              <div key={type} className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: color }} />
                <span className="text-[11px] text-white/30">{type}</span>
              </div>
            ))}
            <p className="text-[11px] text-white/22 pt-1">{timelineEntries.length} entries</p>
          </motion.div>
        )}
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <AnimatePresence mode="wait">
          {activeTab === 'memories' ? (
            <motion.div
              key="memories"
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col h-full"
            >
              {/* Hidden file input for import */}
              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                className="hidden"
                onChange={handleImportFile}
              />

              {/* Search bar */}
              <div className="p-3 border-b border-white/[0.04] flex items-center gap-2">
                <div className="flex-1 min-w-0">
                  <Input
                    placeholder="Search memories…"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleSearch()}
                    icon={<Search size={13} />}
                  />
                </div>
                <Button variant="secondary" size="sm" onClick={handleSearch} loading={searching}>
                  Search
                </Button>
                {/* Export */}
                <motion.button
                  onClick={handleExport}
                  whileHover={{ scale: 1.06 }} whileTap={{ scale: 0.94 }}
                  title="Export memories as JSON"
                  className="flex-shrink-0 p-1.5 rounded-lg border border-white/[0.07] text-white/30 hover:text-white/60 hover:border-white/[0.12] transition-all"
                >
                  <Download size={13} />
                </motion.button>
                {/* Import */}
                <motion.button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={importing}
                  whileHover={{ scale: 1.06 }} whileTap={{ scale: 0.94 }}
                  title="Import memories from JSON"
                  className="flex-shrink-0 p-1.5 rounded-lg border border-white/[0.07] text-white/30 hover:text-white/60 hover:border-white/[0.12] transition-all disabled:opacity-40"
                >
                  {importing ? (
                    <motion.div animate={{ rotate: 360 }} transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}>
                      <Upload size={13} />
                    </motion.div>
                  ) : (
                    <Upload size={13} />
                  )}
                </motion.button>
                <Button variant="primary" size="sm" icon={<Plus size={13} />} onClick={() => setAddOpen(true)}>
                  <span className="hidden sm:inline">Add</span>
                </Button>
              </div>

              {/* Aggregate stats chips */}
              {!searchResults && <MemoryStatsBar memories={memories} />}

              {/* Filter result count */}
              <div className="px-4 py-2 border-b border-white/[0.04] flex items-center gap-2">
                <motion.span
                  key={displayed.length}
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                  className="text-[11.5px] text-white/30"
                >
                  {displayed.length} memor{displayed.length !== 1 ? 'ies' : 'y'}
                  {searchResults && ` matching "${searchQuery}"`}
                </motion.span>
                <AnimatePresence>
                  {searchResults && (
                    <motion.button
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      onClick={() => { setSearchResults(null); setSearchQuery('') }}
                      className="flex items-center gap-1 text-[11px] text-white/30 hover:text-white/55 transition-colors px-1.5 py-0.5 rounded border border-white/[0.05] hover:border-white/[0.09]"
                    >
                      <X size={9} /> Clear
                    </motion.button>
                  )}
                </AnimatePresence>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-2 scrollbar-none">
                {isLoading ? (
                  <div className="space-y-2">
                    {[...Array(4)].map((_, i) => (
                      <motion.div
                        key={i}
                        className="h-20 rounded-xl bg-white/[0.02] border border-white/[0.04]"
                        animate={{ opacity: [0.4, 0.7, 0.4] }}
                        transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.15 }}
                      />
                    ))}
                  </div>
                ) : displayed.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full py-16 text-center">
                    <div className="text-white/15 mb-3">
                      <Search size={28} />
                    </div>
                    <p className="text-[13px] text-white/35 mb-1">No memories found</p>
                    <p className="text-[11px] text-white/20">
                      {memories.length === 0
                        ? 'Start adding reflections to build your psychological profile.'
                        : 'Try a different search or filter.'}
                    </p>
                  </div>
                ) : (
                  <AnimatePresence mode="popLayout">
                    {displayed.map((m, i) => (
                      <MemoryCard key={m.id} memory={m} index={i} />
                    ))}
                  </AnimatePresence>
                )}
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="timeline"
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col h-full"
            >
              {/* Timeline toolbar */}
              <div className="p-4 border-b border-white/[0.04] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Calendar size={13} className="text-white/30" />
                  <span className="text-[11.5px] text-white/30">
                    {timelineEntries.length} event{timelineEntries.length !== 1 ? 's' : ''}
                  </span>
                </div>
                <Button variant="primary" size="sm" icon={<Zap size={12} />} onClick={handleAutoGenerate} loading={autoGenerating}>
                  Auto-Generate
                </Button>
              </div>

              <div className="flex-1 overflow-y-auto p-5 scrollbar-none">
                {timelineLoading ? (
                  <div className="space-y-6">
                    {[...Array(3)].map((_, i) => (
                      <div key={i} className="space-y-3">
                        <motion.div
                          className="h-3 w-12 bg-white/[0.04] rounded"
                          animate={{ opacity: [0.4, 0.7, 0.4] }}
                          transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.2 }}
                        />
                        {[...Array(2)].map((_, j) => (
                          <motion.div
                            key={j}
                            className="h-16 bg-white/[0.02] rounded-xl border border-white/[0.04]"
                            animate={{ opacity: [0.35, 0.6, 0.35] }}
                            transition={{ duration: 1.5, repeat: Infinity, delay: (i + j) * 0.15 }}
                          />
                        ))}
                      </div>
                    ))}
                  </div>
                ) : timelineEntries.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full py-16 text-center">
                    <motion.div
                      animate={{ rotate: [0, 5, -5, 0], scale: [1, 1.05, 1] }}
                      transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                      className="text-white/12 mb-4"
                    >
                      <Calendar size={32} />
                    </motion.div>
                    <p className="text-[13px] text-white/35 mb-1">No timeline events yet</p>
                    <p className="text-[11px] text-white/22 mb-5 max-w-[220px] leading-relaxed">
                      Auto-generate detects milestones, habit shifts, and growth moments from your memories.
                    </p>
                    <Button variant="primary" size="sm" icon={<Zap size={12} />} onClick={handleAutoGenerate} loading={autoGenerating}>
                      Auto-Generate
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {groupedTimeline.map(([year, entries], yi) => (
                      <motion.div
                        key={year}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.35, delay: yi * 0.08 }}
                      >
                        <h3 className="text-[10px] font-semibold text-white/25 uppercase tracking-widest mb-4 flex items-center gap-3">
                          <span className="font-mono">{year}</span>
                          <div className="flex-1 h-px bg-white/[0.05]" />
                          <span className="font-normal">{entries.length} event{entries.length !== 1 ? 's' : ''}</span>
                        </h3>
                        <div>
                          {entries.map((entry, i) => (
                            <TimelineEntryCard key={entry.id} entry={entry} index={i} />
                          ))}
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add Memory" width="md">
        <MemoryForm onSaved={() => { setAddOpen(false); loadMemories() }} />
      </Modal>
    </div>
  )
}
