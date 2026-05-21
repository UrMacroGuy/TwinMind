import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { BookOpen, RefreshCw, Flame, BarChart2, Lightbulb, Calendar } from 'lucide-react'
import { format } from 'date-fns'
import type { WeeklyDigest } from '../../../../shared/types'

// ── Helpers ───────────────────────────────────────────────────────────────────

const TYPE_COLORS: Record<string, string> = {
  journal:        '#60a5fa',
  goal:           '#a78bfa',
  decision:       '#fb923c',
  reflection:     '#2dd4bf',
  habit:          '#4ade80',
  note:           '#9ca3af',
  project_update: '#818cf8',
  chat:           '#f472b6',
  upload:         '#fbbf24',
  conversation:   '#22d3ee'
}

function weekLabel(start: number, end: number): string {
  const s = new Date(start)
  const e = new Date(end)
  const now = new Date()
  const thisWeekStart = new Date(now)
  const day = thisWeekStart.getDay()
  const diff = day === 0 ? -6 : 1 - day
  thisWeekStart.setDate(thisWeekStart.getDate() + diff)
  thisWeekStart.setHours(0, 0, 0, 0)

  if (s.getTime() === thisWeekStart.getTime()) return 'This Week'
  return `${format(s, 'MMM d')} – ${format(e, 'MMM d, yyyy')}`
}

// ── DigestCard ────────────────────────────────────────────────────────────────

function DigestCard({ digest, isLatest }: { digest: WeeklyDigest; isLatest: boolean }) {
  const [open, setOpen] = useState(isLatest)
  const typeEntries = Object.entries(digest.memoriesByType).sort((a, b) => b[1] - a[1])

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="rounded-xl border border-white/[0.055] bg-white/[0.018] overflow-hidden"
    >
      {/* Header row */}
      <button
        onClick={() => setOpen(v => !v)}
        className="w-full flex items-center justify-between px-5 py-4 text-left group hover:bg-white/[0.02] transition-colors"
      >
        <div className="flex items-center gap-3">
          {isLatest && (
            <div className="w-1.5 h-1.5 rounded-full bg-sky-400/70" />
          )}
          <div>
            <p className="text-[13px] font-semibold text-white/75">
              {weekLabel(digest.weekStart, digest.weekEnd)}
            </p>
            <p className="text-[11px] text-white/28 mt-0.5">
              {digest.memoriesLogged} memor{digest.memoriesLogged !== 1 ? 'ies' : 'y'} logged
              {digest.streakDays > 0 && ` · ${digest.streakDays}d streak`}
            </p>
          </div>
        </div>
        <motion.div
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.2 }}
          className="text-white/20 group-hover:text-white/40 transition-colors"
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            <path d="M2 4l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </motion.div>
      </button>

      {/* Body */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-5 space-y-4 border-t border-white/[0.04] pt-4">

              {/* Insight of the week */}
              <div className="flex gap-3">
                <div className="w-6 h-6 rounded-lg bg-amber-500/10 flex items-center justify-center flex-shrink-0">
                  <Lightbulb size={11} className="text-amber-400/70" />
                </div>
                <p className="text-[12px] text-white/55 leading-relaxed">{digest.insightOfTheWeek}</p>
              </div>

              {/* Stats row */}
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-lg bg-white/[0.025] px-3 py-2.5 text-center">
                  <p className="text-[18px] font-mono font-semibold text-white/65 tabular-nums">{digest.memoriesLogged}</p>
                  <p className="text-[10px] text-white/25 mt-0.5">Memories</p>
                </div>
                <div className="rounded-lg bg-white/[0.025] px-3 py-2.5 text-center">
                  <p className="text-[18px] font-mono font-semibold text-sky-400/70 tabular-nums">{digest.streakDays}</p>
                  <p className="text-[10px] text-white/25 mt-0.5">Day streak</p>
                </div>
                <div className="rounded-lg bg-white/[0.025] px-3 py-2.5 text-center">
                  <p className="text-[18px] font-mono font-semibold text-red-400/60 tabular-nums">{digest.newBlindSpotsCount}</p>
                  <p className="text-[10px] text-white/25 mt-0.5">Blind spots</p>
                </div>
              </div>

              {/* Top theme */}
              {digest.topTheme && (
                <div className="flex items-center gap-2.5">
                  <BarChart2 size={11} className="text-white/20 flex-shrink-0" />
                  <span className="text-[11px] text-white/35">Top theme:</span>
                  <span className="text-[11px] text-white/60 font-medium">{digest.topTheme}</span>
                  <span className="text-[10px] text-white/20">({digest.topThemeCount} entries)</span>
                </div>
              )}

              {/* Memory breakdown */}
              {typeEntries.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[10px] text-white/20 uppercase tracking-widest mb-2">Breakdown</p>
                  {typeEntries.map(([type, count]) => {
                    const maxCount = typeEntries[0][1]
                    const pct = (count / maxCount) * 100
                    return (
                      <div key={type} className="flex items-center gap-2.5">
                        <span className="text-[10px] text-white/30 w-24 flex-shrink-0">{type.replace('_', ' ')}</span>
                        <div className="flex-1 h-1 bg-white/[0.04] rounded-full overflow-hidden">
                          <motion.div
                            className="h-full rounded-full"
                            style={{ backgroundColor: TYPE_COLORS[type] ?? '#6b7280' }}
                            initial={{ width: 0 }}
                            animate={{ width: `${pct}%` }}
                            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                          />
                        </div>
                        <span className="text-[10px] text-white/30 w-4 text-right tabular-nums">{count}</span>
                      </div>
                    )
                  })}
                </div>
              )}

              {/* Generated at */}
              <p className="text-[10px] text-white/15 text-right">
                Generated {format(new Date(digest.generatedAt), 'MMM d, HH:mm')}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

// ── Empty state ───────────────────────────────────────────────────────────────

function EmptyDigest() {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="w-16 h-16 rounded-2xl bg-white/[0.025] border border-white/[0.06] flex items-center justify-center mb-5">
        <Calendar size={22} className="text-white/20" />
      </div>
      <p className="text-[13px] font-medium text-white/40 mb-1.5">No digests yet</p>
      <p className="text-[11px] text-white/22 max-w-xs leading-relaxed">
        Generate your first weekly digest to see a summary of your memories, patterns, and insights from the past 7 days.
      </p>
    </div>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function Digest() {
  const [digests, setDigests]   = useState<WeeklyDigest[]>([])
  const [loading, setLoading]   = useState(true)
  const [generating, setGenerating] = useState(false)

  useEffect(() => { loadDigests() }, [])

  const loadDigests = async () => {
    setLoading(true)
    try {
      const list = await window.api.digest.list()
      setDigests(list)
    } finally {
      setLoading(false)
    }
  }

  const handleGenerate = async () => {
    setGenerating(true)
    try {
      const digest = await window.api.digest.generate()
      setDigests(prev => {
        const filtered = prev.filter(d => d.weekStart !== digest.weekStart)
        return [digest, ...filtered].sort((a, b) => b.generatedAt - a.generatedAt)
      })
    } finally {
      setGenerating(false)
    }
  }

  return (
    <div className="h-full overflow-y-auto scrollbar-none">
      <div className="p-6 space-y-6 max-w-3xl mx-auto">

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="flex items-center justify-between"
        >
          <div>
            <h2 className="text-[15px] font-semibold text-white/82 flex items-center gap-2">
              <BookOpen size={14} className="text-white/30" />
              Weekly Digest
            </h2>
            <p className="text-[11px] text-white/25 mt-0.5">
              A reflection on your patterns, themes, and momentum each week.
            </p>
          </div>
          <motion.button
            onClick={handleGenerate}
            disabled={generating}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.95 }}
            className="flex items-center gap-1.5 text-[11px] text-white/28 hover:text-white/60 transition-colors px-3 py-1.5 rounded-lg border border-white/[0.06] hover:border-white/[0.10]"
          >
            <motion.div
              animate={{ rotate: generating ? 360 : 0 }}
              transition={{ duration: 1, repeat: generating ? Infinity : 0, ease: 'linear' }}
            >
              <RefreshCw size={10} />
            </motion.div>
            {generating ? 'Generating…' : digests.length === 0 ? 'Generate digest' : 'Regenerate'}
          </motion.button>
        </motion.div>

        {/* Streak banner (if latest digest has streak) */}
        {digests[0]?.streakDays >= 3 && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.1 }}
            className="flex items-center gap-3 px-4 py-3 rounded-xl border border-amber-500/[0.12] bg-amber-950/20"
          >
            <Flame size={14} className="text-amber-400/70 flex-shrink-0" />
            <div>
              <span className="text-[12px] font-semibold text-amber-400/80">
                {digests[0].streakDays}-day streak
              </span>
              <span className="text-[11px] text-white/30 ml-2">
                Keep logging daily to maintain it.
              </span>
            </div>
          </motion.div>
        )}

        {/* Loading */}
        {loading && (
          <div className="flex items-center justify-center py-16">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1.2, repeat: Infinity, ease: 'linear' }}
              className="w-5 h-5 rounded-full border border-white/10 border-t-white/40"
            />
          </div>
        )}

        {/* Empty state */}
        {!loading && digests.length === 0 && <EmptyDigest />}

        {/* Digest list */}
        {!loading && digests.length > 0 && (
          <div className="space-y-3">
            {digests.map((d, i) => (
              <DigestCard key={d.id} digest={d} isLatest={i === 0} />
            ))}
          </div>
        )}

      </div>
    </div>
  )
}
