import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { BookOpen, RefreshCw, Flame, BarChart2, Lightbulb, Calendar, ChevronDown, Star, Target, TrendingUp, Zap } from 'lucide-react'
import { format, formatDistanceToNow } from 'date-fns'
import type { WeeklyDigest, DigestMemoryEntry } from '../../../../shared/types'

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

const TYPE_LABEL: Record<string, string> = {
  journal:        'Journal',
  goal:           'Goal',
  decision:       'Decision',
  reflection:     'Reflection',
  habit:          'Habit',
  note:           'Note',
  project_update: 'Project',
  chat:           'Chat',
  upload:         'Upload',
  conversation:   'Conversation'
}

function weekLabel(start: number, end: number): string {
  // Rolling window — show "Last 7 days" for the most recent digest
  const age = Date.now() - end
  if (age < 60_000) return 'Last 7 days'
  return `${format(new Date(start), 'MMM d')} – ${format(new Date(end), 'MMM d, yyyy')}`
}

function emotionColor(score: number): string {
  if (score > 0.25) return '#4ade80'
  if (score < -0.2) return '#f87171'
  return '#9ca3af'
}

// ── MemoryRow ─────────────────────────────────────────────────────────────────

function MemoryRow({ mem }: { mem: DigestMemoryEntry }) {
  return (
    <div className="flex gap-3 py-2.5 border-b border-white/[0.03] last:border-0">
      {/* Type dot */}
      <div className="flex flex-col items-center pt-0.5 flex-shrink-0">
        <div
          className="w-1.5 h-1.5 rounded-full mt-0.5"
          style={{ backgroundColor: TYPE_COLORS[mem.type] ?? '#6b7280' }}
        />
      </div>

      {/* Content — full text, never truncated */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 mb-0.5">
          <span
            className="text-[9px] uppercase tracking-wider font-medium"
            style={{ color: TYPE_COLORS[mem.type] ?? '#6b7280' }}
          >
            {TYPE_LABEL[mem.type] ?? mem.type}
          </span>
          <span className="text-[9px] text-white/15">
            {formatDistanceToNow(new Date(mem.createdAt), { addSuffix: true })}
          </span>
          {mem.importance >= 0.7 && (
            <Star size={8} className="text-amber-400/60 fill-amber-400/40" />
          )}
        </div>
        <p className="text-[12px] text-white/60 leading-relaxed break-words">
          {mem.content}
        </p>
      </div>

      {/* Emotion indicator */}
      <div className="flex-shrink-0 pt-0.5">
        <div
          className="w-1 h-1 rounded-full"
          style={{ backgroundColor: emotionColor(mem.emotionScore) }}
          title={`Emotion: ${mem.emotionScore > 0 ? '+' : ''}${mem.emotionScore.toFixed(2)}`}
        />
      </div>
    </div>
  )
}

// ── DigestCard ────────────────────────────────────────────────────────────────

function DigestCard({ digest, isLatest, index = 0 }: { digest: WeeklyDigest; isLatest: boolean; index?: number }) {
  const [open, setOpen] = useState(isLatest)
  const [showAllMems, setShowAllMems] = useState(false)
  const typeEntries = Object.entries(digest.memoriesByType).sort((a, b) => b[1] - a[1])
  const shownMems = showAllMems ? digest.topMemories : digest.topMemories?.slice(0, 5) ?? []

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="relative rounded-xl border border-white/[0.055] bg-white/[0.018] overflow-hidden"
    >
      {/* Shimmer sweep — diagonal light that glides across every ~7s */}
      <motion.div
        className="pointer-events-none absolute inset-y-0 w-[70%]"
        style={{
          background: 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.032) 50%, transparent 100%)',
          skewX: -10,
        }}
        animate={{ x: ['-100%', '210%'] }}
        transition={{
          duration: 1.1,
          repeat: Infinity,
          repeatDelay: 5.8,
          delay: index * 2.1,
          ease: 'easeInOut',
        }}
      />
      {/* Header row */}
      <button
        onClick={() => setOpen(v => !v)}
        className="w-full flex items-center justify-between px-5 py-4 text-left group hover:bg-white/[0.02] transition-colors"
      >
        <div className="flex items-center gap-3">
          {isLatest && (
            <div className="w-1.5 h-1.5 rounded-full bg-amber-400/80" />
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
          <ChevronDown size={12} />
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
                <div className="w-6 h-6 rounded-lg bg-amber-500/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Lightbulb size={11} className="text-amber-400/70" />
                </div>
                <p className="text-[12px] text-white/55 leading-relaxed">{digest.insightOfTheWeek}</p>
              </div>

              {/* Personal recommendation */}
              {digest.personalRecommendation && (
                <div className="flex gap-3 px-3 py-3 rounded-xl bg-amber-950/20 border border-amber-500/[0.14]">
                  <div className="w-6 h-6 rounded-lg bg-amber-500/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <Target size={11} className="text-amber-400/75" />
                  </div>
                  <div>
                    <p className="text-[9.5px] text-amber-400/55 uppercase tracking-wider font-semibold mb-1">Next Week Focus</p>
                    <p className="text-[12px] text-white/55 leading-relaxed">{digest.personalRecommendation}</p>
                  </div>
                </div>
              )}

              {/* Stats row — 4 cols when mood available */}
              <div className={`grid gap-2 ${digest.moodSummary ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'}`}>
                <div className="rounded-lg bg-white/[0.025] px-3 py-2.5 text-center">
                  <p className="text-[18px] font-mono font-semibold text-white/65 tabular-nums">{digest.memoriesLogged}</p>
                  <p className="text-[10px] text-white/25 mt-0.5">Memories</p>
                </div>
                <div className="rounded-lg bg-white/[0.025] px-3 py-2.5 text-center">
                  <p className="text-[18px] font-mono font-semibold text-amber-400/75 tabular-nums">{digest.streakDays}</p>
                  <p className="text-[10px] text-white/25 mt-0.5">Day streak</p>
                </div>
                <div className="rounded-lg bg-white/[0.025] px-3 py-2.5 text-center">
                  <p className="text-[18px] font-mono font-semibold text-red-400/60 tabular-nums">{digest.newBlindSpotsCount}</p>
                  <p className="text-[10px] text-white/25 mt-0.5">Blind spots</p>
                </div>
                {digest.moodSummary && (
                  <div className="rounded-lg bg-white/[0.025] px-3 py-2.5 text-center">
                    <p className={`text-[13px] font-semibold tabular-nums ${
                      digest.moodSummary === 'Energized' || digest.moodSummary === 'Positive' ? 'text-emerald-400/80'
                      : digest.moodSummary === 'Stressed' || digest.moodSummary === 'Low' ? 'text-red-400/70'
                      : 'text-white/50'
                    }`}>{digest.moodSummary}</p>
                    <p className="text-[10px] text-white/25 mt-0.5">Mood</p>
                  </div>
                )}
              </div>

              {/* Key win */}
              {digest.keyWin && (
                <div className="flex gap-3">
                  <div className="w-6 h-6 rounded-lg bg-emerald-500/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <Zap size={11} className="text-emerald-400/70" />
                  </div>
                  <div>
                    <p className="text-[9.5px] text-emerald-400/50 uppercase tracking-wider font-semibold mb-1">Key Entry</p>
                    <p className="text-[12px] text-white/48 leading-relaxed italic">"{digest.keyWin}"</p>
                  </div>
                </div>
              )}

              {/* Focus areas for next week */}
              {digest.focusAreas && digest.focusAreas.length > 0 && (
                <div className="flex gap-3">
                  <div className="w-6 h-6 rounded-lg bg-amber-500/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <TrendingUp size={11} className="text-amber-400/70" />
                  </div>
                  <div>
                    <p className="text-[9.5px] text-violet-400/50 uppercase tracking-wider font-semibold mb-1.5">Active Themes</p>
                    <div className="flex flex-wrap gap-1.5">
                      {digest.focusAreas.map(area => (
                        <span key={area} className="text-[10px] px-2 py-0.5 rounded-full bg-violet-950/40 border border-violet-500/[0.15] text-violet-300/60">
                          {area}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}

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
                  <p className="text-[10px] text-white/20 uppercase tracking-widest mb-2">By type</p>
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

              {/* ── Actual memories ─────────────────────────────────────────── */}
              {digest.topMemories && digest.topMemories.length > 0 && (
                <div>
                  <p className="text-[10px] text-white/20 uppercase tracking-widest mb-2">
                    Top entries this period
                  </p>
                  <div className="rounded-lg bg-white/[0.02] border border-white/[0.04] px-3 py-1">
                    {shownMems.map(mem => (
                      <MemoryRow key={mem.id} mem={mem} />
                    ))}
                  </div>
                  {digest.topMemories.length > 5 && (
                    <button
                      onClick={() => setShowAllMems(v => !v)}
                      className="mt-2 text-[10px] text-white/25 hover:text-white/45 transition-colors w-full text-center"
                    >
                      {showAllMems
                        ? 'Show fewer'
                        : `Show all ${digest.topMemories.length} entries`}
                    </button>
                  )}
                </div>
              )}

              {/* No memories message */}
              {digest.memoriesLogged === 0 && (
                <div className="text-center py-3">
                  <p className="text-[11px] text-white/25">No memories logged in this period.</p>
                  <p className="text-[10px] text-white/15 mt-0.5">Log memories to see them here.</p>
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
        Generate your first insights digest to see a summary of your reflections, patterns, and growth from the past 7 days.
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
      setDigests(list ?? [])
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

      {/* ── Cinematic header ── */}
      <div className="relative overflow-hidden px-6 pt-6 pb-5" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
        <div className="pointer-events-none absolute -top-8 -right-8 w-40 h-28 rounded-full opacity-18"
          style={{ background: 'radial-gradient(ellipse, rgba(217,119,6,0.30) 0%, transparent 70%)' }}
        />
        <div className="pointer-events-none absolute top-0 left-0 right-0 h-px"
          style={{ background: 'linear-gradient(90deg, rgba(217,119,6,0.25) 0%, transparent 55%)' }}
        />
        <div className="flex items-center justify-between relative">
          <div>
            <div className="flex items-center gap-2.5 mb-1">
              <div className="p-1.5 rounded-lg bg-amber-950/40">
                <BookOpen size={13} className="text-amber-400/80" />
              </div>
              <h2
                className="text-[18px] font-bold"
                style={{
                  background: 'linear-gradient(180deg, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0.55) 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  letterSpacing: '-0.03em',
                }}
              >
                Insights Digest
              </h2>
            </div>
            <p className="text-[11.5px] text-white/30">
              Weekly summary of your reflections, themes, and growth
            </p>
          </div>
          <motion.button
            onClick={handleGenerate}
            disabled={generating}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.95 }}
            className="flex items-center gap-1.5 text-[11px] transition-all px-3 py-1.5 rounded-lg border disabled:opacity-50"
            style={{
              color: 'rgba(217,119,6,0.80)',
              background: 'rgba(217,119,6,0.08)',
              border: '1px solid rgba(217,119,6,0.18)',
            }}
          >
            <motion.div
              animate={{ rotate: generating ? 360 : 0 }}
              transition={{ duration: 1, repeat: generating ? Infinity : 0, ease: 'linear' }}
            >
              <RefreshCw size={10} />
            </motion.div>
            {generating ? 'Generating…' : digests.length === 0 ? 'Generate digest' : 'Regenerate'}
          </motion.button>
        </div>
      </div>

      <div className="p-6 space-y-6 max-w-3xl mx-auto">

        {/* Streak banner */}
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
              <DigestCard key={d.id} digest={d} isLatest={i === 0} index={i} />
            ))}
          </div>
        )}

      </div>
    </div>
  )
}
