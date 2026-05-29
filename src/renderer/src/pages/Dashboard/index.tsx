import { useEffect, useState, useRef } from 'react'
import { motion, useInView, AnimatePresence } from 'framer-motion'
import {
  Brain, AlertTriangle, ArrowRight, Eye,
  Zap, Lock, ChevronRight, Network, Flame, TrendingUp
} from 'lucide-react'
import { deduplicateInsights, deduplicateBlindSpots } from '../../lib/dedup'
import { Link, useNavigate } from 'react-router-dom'
import ConfidenceRing from '@components/ui/ConfidenceRing'
import EmptyState from '@components/ui/EmptyState'
import { SkeletonDashboard } from '@components/ui/Skeleton'
import { useTwinStore } from '@store/twinStore'
import { useMemoryStore } from '@store/memoryStore'
import { TRAIT_LABELS } from '../../../../shared/constants'
import type { TwinProfile, TraitScore, Insight, BlindSpot, BehaviorPattern, Memory, UserGoal } from '../../../../shared/types'

// ── Count-up hook ───────────────────────────────────────────────────────────

function useCountUp(target: number, duration = 750, delay = 200) {
  const [value, setValue] = useState(0)
  useEffect(() => {
    if (target === 0) { setValue(0); return }
    let raf: number
    let startTime: number | null = null
    const timer = setTimeout(() => {
      const tick = (ts: number) => {
        if (!startTime) startTime = ts
        const progress = Math.min((ts - startTime) / duration, 1)
        const eased = 1 - Math.pow(1 - progress, 3)
        setValue(Math.round(eased * target))
        if (progress < 1) raf = requestAnimationFrame(tick)
      }
      raf = requestAnimationFrame(tick)
    }, delay)
    return () => { clearTimeout(timer); cancelAnimationFrame(raf) }
  }, [target, duration, delay])
  return value
}

// ── Utilities ──────────────────────────────────────────────────────────────

function getTopTrait(profile: TwinProfile): { label: string; trait: TraitScore } | null {
  const entries = Object.entries(profile.personalityTraits) as [string, TraitScore][]
  const withData = entries.filter(([, t]) => t.evidenceCount > 0)
  if (withData.length === 0) return null
  const [key, trait] = withData.sort((a, b) => b[1].confidence - a[1].confidence)[0]
  return { label: TRAIT_LABELS[key] ?? key, trait }
}

function fmt(v: number) { return `${Math.round(v * 100)}%` }

function relativeTime(ts: number) {
  const diff = Date.now() - ts
  const m = Math.floor(diff / 60000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  return `${Math.floor(h / 24)}d ago`
}

// ── Insight accent colors (amber for strength, rest stay distinct) ──────────

const INSIGHT_ACCENTS: Record<string, { border: string; badge: string; dot: string; glow: string; dotGlow: string }> = {
  strength:   { border: 'border-l-amber-500/60',   badge: 'text-amber-300',   dot: 'bg-amber-400',   glow: '217,119,6',   dotGlow: 'rgba(251,191,36,0.55)' },
  pattern:    { border: 'border-l-sky-500/60',     badge: 'text-sky-300',     dot: 'bg-sky-400',     glow: '56,189,248',  dotGlow: 'rgba(125,211,252,0.5)'  },
  risk:       { border: 'border-l-red-500/60',     badge: 'text-red-300',     dot: 'bg-red-400',     glow: '239,68,68',   dotGlow: 'rgba(248,113,113,0.5)'  },
  growth:     { border: 'border-l-emerald-500/60', badge: 'text-emerald-300', dot: 'bg-emerald-400', glow: '16,185,129',  dotGlow: 'rgba(52,211,153,0.5)'   },
  prediction: { border: 'border-l-cyan-500/60',    badge: 'text-cyan-300',    dot: 'bg-cyan-400',    glow: '6,182,212',   dotGlow: 'rgba(34,211,238,0.5)'   },
}

// ── Milestone configs (amber replaces violet for first milestone) ───────────

const MILESTONES_ORDERED = [
  { at: 5,  label: 'Personality Traits',  icon: Brain,   color: 'text-amber-400',   bg: 'bg-amber-950/40',   path: '/twin',       barGrad: 'linear-gradient(90deg, rgba(217,119,6,0.5) 0%, rgba(251,191,36,0.9) 100%)' },
  { at: 10, label: 'Blind Spot Detection', icon: Eye,    color: 'text-red-400',     bg: 'bg-red-950/40',     path: '/blindspots', barGrad: 'linear-gradient(90deg, rgba(239,68,68,0.5) 0%, rgba(248,113,113,0.9) 100%)' },
  { at: 15, label: 'Future Simulator',    icon: Zap,     color: 'text-cyan-400',   bg: 'bg-cyan-950/40',   path: '/future',     barGrad: 'linear-gradient(90deg, rgba(6,182,212,0.5) 0%, rgba(34,211,238,0.9) 100%)' },
  { at: 10, label: 'Mind Map',            icon: Network, color: 'text-emerald-400', bg: 'bg-emerald-950/40', path: '/graph',      barGrad: 'linear-gradient(90deg, rgba(16,185,129,0.5) 0%, rgba(52,211,153,0.9) 100%)' },
]

const MILESTONES = [
  { at: 5,  label: 'Personality Traits',  sub: '8 dimensions from your writing', icon: Brain,   color: 'text-amber-400',   bg: 'bg-amber-950/40',   path: '/twin' },
  { at: 10, label: 'Blind Spot Detection', sub: 'Patterns backed by exact quotes', icon: Eye,   color: 'text-red-400',     bg: 'bg-red-950/40',     path: '/blindspots' },
  { at: 15, label: 'Future Simulator',    sub: 'Probability-weighted scenarios',  icon: Zap,    color: 'text-cyan-400',   bg: 'bg-cyan-950/40',   path: '/future' },
  { at: 10, label: 'Mind Map',            sub: 'Your goals as a living map',      icon: Network, color: 'text-emerald-400', bg: 'bg-emerald-950/40', path: '/graph' },
]

// ── Pattern bar gradients (amber first) ───────────────────────────────────

const PATTERN_GRADIENTS = [
  'linear-gradient(90deg, rgba(217,119,6,0.5) 0%, rgba(251,191,36,0.85) 100%)',
  'linear-gradient(90deg, rgba(56,189,248,0.5) 0%, rgba(125,211,252,0.85) 100%)',
  'linear-gradient(90deg, rgba(52,211,153,0.5) 0%, rgba(110,231,183,0.85) 100%)',
  'linear-gradient(90deg, rgba(251,191,36,0.5) 0%, rgba(252,211,77,0.85)  100%)',
]

// ── Mood clusters ──────────────────────────────────────────────────────────

const MOOD_CLUSTERS: Array<{ label: string; color: string; keywords: string[] }> = [
  { label: 'Energized',  color: 'text-emerald-400', keywords: ['energy','motivated','excited','productive','crushing','accomplished','amazing','on fire','pumped','inspired','incredible','unstoppable'] },
  { label: 'Focused',    color: 'text-sky-400',     keywords: ['focused','deep work','flow','locked in','working','building','shipping','grinding','discipline','consistent','completed','finished'] },
  { label: 'Stressed',   color: 'text-red-400',     keywords: ['overwhelmed','too much','exhausted','burnout','burned out','pressure','swamped','chaos','drowning','can\'t keep','too many'] },
  { label: 'Anxious',    color: 'text-orange-400',  keywords: ['anxious','anxiety','nervous','worried','worry','scared','fear','uncertain','unsure','doubt','hesitant','second-guess','overthinking'] },
  { label: 'Reflective', color: 'text-amber-400',   keywords: ['realized','realize','learned','wondering','reflecting','noticed','observe','thinking about','contemplating','insight','perspective','understand','appreciate'] },
  { label: 'Determined', color: 'text-amber-300',   keywords: ['push','keep going','persist','commit','won\'t stop','determined','not giving up','resilient','despite','still going','pushing through'] },
  { label: 'Content',    color: 'text-emerald-300', keywords: ['grateful','happy','enjoying','satisfied','peaceful','calm','proud','good day','feeling good','fulfilled','blessed','great mood'] },
  { label: 'Frustrated', color: 'text-red-300',     keywords: ['frustrated','annoyed','stuck','blocked','struggling','can\'t figure','hard time','failing','doesn\'t work','giving up','pointless'] },
]

function deriveMoodFromContent(memories: Memory[]): { label: string; color: string } {
  // Sort by most recent, take last 7, weight the most recent 3 entries 3×
  const sorted = [...memories].sort((a, b) => b.createdAt - a.createdAt).slice(0, 7)
  if (sorted.length === 0) return { label: '—', color: 'text-white/40' }

  // Build weighted text: most recent entry gets 3× representation
  const weighted = sorted.map((m, i) => {
    const text = (m.content ?? '').toLowerCase()
    return i < 3 ? text + ' ' + text + ' ' + text : text
  }).join(' ')

  const scores = MOOD_CLUSTERS.map(c => ({
    ...c,
    score: c.keywords.filter(kw => weighted.includes(kw)).length
  })).sort((a, b) => b.score - a.score)

  const top = scores[0]
  if (top.score === 0) {
    // Fall back to recency-weighted emotion score
    const weightedEmo = sorted.reduce((s, m, i) => s + (m.emotionScore ?? 0) * (i < 3 ? 2 : 1), 0)
    const weightSum   = sorted.reduce((s, _, i) => s + (i < 3 ? 2 : 1), 0)
    const avg = weightedEmo / weightSum
    if (avg >  0.2) return { label: 'Positive', color: 'text-emerald-400' }
    if (avg < -0.2) return { label: 'Low',      color: 'text-red-400'     }
    return { label: 'Neutral', color: 'text-white/55' }
  }
  return { label: top.label, color: top.color }
}

// ── Stat computations ──────────────────────────────────────────────────────

function computePulse(memories: Memory[]) {
  const now     = Date.now()
  const weekAgo = now - 7 * 86400000
  const prev    = now - 14 * 86400000

  const thisWeek = memories.filter(m => m.createdAt >= weekAgo)
  const lastWeek = memories.filter(m => m.createdAt >= prev && m.createdAt < weekAgo)

  const avgEmo = (arr: Memory[]) =>
    arr.length ? arr.reduce((s, m) => s + (m.emotionScore ?? 0), 0) / arr.length : null

  const avgEmoThis = avgEmo(thisWeek) ?? 0
  const avgEmoLast = avgEmo(lastWeek)

  const daySet = new Set(memories.map(m => {
    const d = new Date(m.createdAt); d.setHours(0, 0, 0, 0); return d.getTime()
  }))
  const todayStart = (() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime() })()
  let streak = 0
  let cursor = daySet.has(todayStart) ? todayStart : todayStart - 86400000
  while (daySet.has(cursor)) { streak++; cursor -= 86400000 }

  const dayCount = new Array(7).fill(0)
  memories.forEach(m => { dayCount[new Date(m.createdAt).getDay()]++ })
  const bestDayIdx = dayCount.indexOf(Math.max(...dayCount))
  const DAY_NAMES = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat']
  const bestDay = dayCount[bestDayIdx] > 0 ? DAY_NAMES[bestDayIdx] : null

  const typeCounts: Record<string, number> = {}
  thisWeek.forEach(m => { typeCounts[m.type] = (typeCounts[m.type] ?? 0) + 1 })

  return { thisWeekCount: thisWeek.length, avgEmoThis, avgEmoLast, streak, bestDay }
}

// ── Activity Heatmap ──────────────────────────────────────────────────────

function buildHeatmapCells(memories: Memory[], days = 28) {
  const now    = Date.now()
  const cutoff = now - days * 86400000
  const cellMap = new Map<number, { count: number; emotion: number }>()

  memories.forEach(m => {
    if (m.createdAt < cutoff) return
    const d = new Date(m.createdAt); d.setHours(0, 0, 0, 0)
    const key = d.getTime()
    const ex = cellMap.get(key) ?? { count: 0, emotion: 0 }
    cellMap.set(key, { count: ex.count + 1, emotion: ex.emotion + (m.emotionScore ?? 0) })
  })

  return Array.from({ length: days }, (_, i) => {
    const d = new Date(now - (days - 1 - i) * 86400000); d.setHours(0, 0, 0, 0)
    const cell = cellMap.get(d.getTime())
    return { date: d, count: cell?.count ?? 0, avgEmotion: cell ? cell.emotion / cell.count : 0 }
  })
}

function heatCell(count: number, emo: number) {
  if (count === 0) return 'bg-white/[0.05]'
  if (emo >  0.3)  return count >= 3 ? 'bg-amber-400/70' : 'bg-amber-400/35'
  if (emo < -0.3)  return 'bg-red-400/45'
  return count >= 3 ? 'bg-white/[0.30]' : 'bg-white/[0.16]'
}

function ActivityHeatmap({ memories }: { memories: Memory[] }) {
  const DAYS  = 30
  const cells = buildHeatmapCells(memories, DAYS)
  // 30 days: 4 rows of 7 + 1 row of 2 → pad to 5 rows of 6 for cleaner layout
  // Actually use 5 rows × 6 columns = 30 cells
  const rows  = [cells.slice(0,6), cells.slice(6,12), cells.slice(12,18), cells.slice(18,24), cells.slice(24,30)]
  const DAY   = ['D1','D2','D3','D4','D5','D6']

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <p className="text-[10px] uppercase tracking-wider font-semibold text-white/28">30-day activity</p>
        <div className="flex items-center gap-1.5">
          <span className="text-[9px] text-white/20">low</span>
          {['bg-white/[0.05]','bg-white/[0.16]','bg-amber-400/35','bg-amber-400/70'].map((c, i) => (
            <div key={i} className={`w-2 h-2 rounded-sm ${c}`} />
          ))}
          <span className="text-[9px] text-white/20">high</span>
        </div>
      </div>
      <div className="space-y-1">
        {rows.map((row, ri) => (
          <div key={ri} className="flex gap-1">
            {row.map((cell, ci) => {
              const isToday = cell.date.toDateString() === new Date().toDateString()
              return (
                <motion.div
                  key={ci}
                  title={`${cell.date.toLocaleDateString('en', { month:'short', day:'numeric' })}: ${cell.count} entr${cell.count === 1 ? 'y' : 'ies'}`}
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: (ri * 7 + ci) * 0.01, ease: [0.16, 1, 0.3, 1] }}
                  className={`flex-1 h-[18px] rounded-sm ${heatCell(cell.count, cell.avgEmotion)}
                    cursor-default transition-all duration-150 hover:ring-1 hover:ring-amber-400/30
                    ${isToday ? 'ring-1 ring-amber-400/50' : ''}`}
                />
              )
            })}
          </div>
        ))}
        <div className="flex items-center justify-between mt-1.5 px-0.5">
          <span className="text-[8px] text-white/18">30 days ago</span>
          <span className="text-[8px] text-white/18">today</span>
        </div>
      </div>
    </div>
  )
}

// ── Pulse Strip ─────────────────────────────────────────────────────────────

function PulseStrip({ memories }: { memories: Memory[] }) {
  const p    = computePulse(memories)
  const mood = deriveMoodFromContent(memories)

  const chips = [
    { label: 'this week',     value: String(p.thisWeekCount), sub: p.thisWeekCount === 1 ? 'reflection' : 'reflections', color: 'text-white/88',                              icon: <TrendingUp size={10} className="text-white/25" /> },
    { label: 'current mood',  value: mood.label,              sub: 'emotional tone',                                      color: mood.color,                                   icon: <Flame size={10} className="text-white/25" /> },
    { label: 'writing streak', value: String(p.streak),       sub: p.streak === 1 ? 'day' : 'days',                      color: p.streak >= 3 ? 'text-amber-400' : 'text-white/88', icon: <Flame size={10} className={p.streak >= 3 ? 'text-amber-400/60' : 'text-white/25'} /> },
    { label: 'peak day',      value: p.bestDay ?? '—',        sub: 'most active',                                         color: 'text-white/88',                              icon: <Brain size={10} className="text-white/25" /> },
  ]

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
      {chips.map((c, i) => (
        <motion.div
          key={c.label}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.05, ease: [0.16, 1, 0.3, 1] }}
          className="rounded-xl border border-white/[0.06] bg-white/[0.025] px-3 pt-3 pb-2.5 relative overflow-hidden group"
        >
          <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-400 pointer-events-none"
            style={{ background: 'radial-gradient(circle at center, rgba(217,119,6,0.04) 0%, transparent 70%)' }}
          />
          <div className="flex items-center justify-between mb-2">{c.icon}<span /></div>
          <p className={`text-[18px] font-semibold leading-none mb-1.5 ${c.color}`} style={{ letterSpacing: '-0.03em' }}>{c.value}</p>
          <p className="text-[9px] text-white/28 uppercase tracking-wider">{c.label}</p>
        </motion.div>
      ))}
    </div>
  )
}

// ── Goals strip ──────────────────────────────────────────────────────────────

function GoalProgressStrip({ goals }: { goals: UserGoal[] }) {
  const active = goals.filter(g => g.status === 'active').slice(0, 3)
  if (active.length === 0) return null

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <p className="text-[10px] uppercase tracking-wider font-semibold text-white/28">Active Goals</p>
        <Link to="/goals" className="text-[10px] text-white/22 hover:text-white/50 transition-colors flex items-center gap-1">
          All <ArrowRight size={9} />
        </Link>
      </div>
      <div className="space-y-4">
        {active.map((g, i) => (
          <motion.div
            key={g.id}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 + i * 0.07, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="flex items-baseline justify-between mb-1.5 gap-3">
              <p className="text-[12.5px] text-white/75 font-medium leading-snug truncate flex-1">{g.title}</p>
              <span className="text-[10px] font-mono text-white/32 flex-shrink-0">{g.progress}%</span>
            </div>
            <div className="h-[3px] rounded-full bg-white/[0.06] overflow-hidden">
              <motion.div
                className="h-full rounded-full"
                style={{
                  background: g.progress >= 80
                    ? 'linear-gradient(90deg, rgba(52,211,153,0.6), rgba(110,231,183,0.9))'
                    : g.progress >= 40
                    ? 'linear-gradient(90deg, rgba(56,189,248,0.5), rgba(125,211,252,0.85))'
                    : 'linear-gradient(90deg, rgba(217,119,6,0.5), rgba(251,191,36,0.85))'
                }}
                initial={{ width: 0 }}
                animate={{ width: `${g.progress}%` }}
                transition={{ duration: 0.9, delay: 0.2 + i * 0.1, ease: [0.16, 1, 0.3, 1] }}
              />
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  )
}

// ── Insight cards ────────────────────────────────────────────────────────────

function FeaturedInsight({ insight, index = 0 }: { insight: Insight; index?: number }) {
  const accent = INSIGHT_ACCENTS[insight.type] ?? INSIGHT_ACCENTS['pattern']
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.08, ease: [0.16, 1, 0.3, 1] }}
      whileHover={{ y: -2 }}
      className={`rounded-xl border-l-2 ${accent.border} bg-white/[0.025] p-4 relative overflow-hidden group cursor-default`}
      style={{ border: '1px solid rgba(255,255,255,0.06)', borderLeftWidth: '2px' }}
    >
      <div className="absolute -top-8 -left-8 w-28 h-28 rounded-full pointer-events-none opacity-8 group-hover:opacity-18 transition-opacity duration-300"
        style={{ background: `radial-gradient(circle, rgba(${accent.glow},0.6) 0%, transparent 70%)` }}
      />
      <div className="pointer-events-none absolute top-0 left-0 right-0 h-px opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        style={{ background: `linear-gradient(90deg, rgba(${accent.glow},0.25) 0%, transparent 60%)` }}
      />
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="flex items-start gap-2.5 flex-1 min-w-0">
          <div className={`w-1.5 h-1.5 rounded-full ${accent.dot} mt-[4px] flex-shrink-0`}
            style={{ boxShadow: `0 0 4px ${accent.dotGlow}` }}
          />
          <div className="min-w-0 flex-1">
            <span className={`text-[9.5px] font-semibold uppercase tracking-wider ${accent.badge} block mb-1 opacity-70`}>{insight.type}</span>
            <p className="text-[13px] font-semibold text-white/88 leading-snug">{insight.title}</p>
          </div>
        </div>
        <span className={`text-[10px] font-mono font-semibold flex-shrink-0 mt-0.5 ${accent.badge}`}>
          {fmt(insight.confidence)}
        </span>
      </div>
      <p className="text-[11.5px] text-white/45 leading-relaxed pl-4">{insight.body}</p>
    </motion.div>
  )
}

// ── Building state ────────────────────────────────────────────────────────────

function BuildingInsightsCard({ evidenceCount }: { evidenceCount: number }) {
  const navigate  = useNavigate()
  const threshold = 5
  const pct       = Math.min((evidenceCount / threshold) * 100, 100)
  const remaining = Math.max(threshold - evidenceCount, 0)

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-5 relative overflow-hidden"
    >
      <div className="pointer-events-none absolute -top-8 -right-8 w-24 h-24 rounded-full opacity-15"
        style={{ background: 'radial-gradient(circle, rgba(217,119,6,0.25) 0%, transparent 70%)' }}
      />
      <div className="flex items-start gap-3 mb-4">
        <div className="p-2 rounded-lg bg-amber-950/40 flex-shrink-0">
          <Brain size={13} className="text-amber-400" />
        </div>
        <div>
          <p className="text-[13px] font-medium text-white/72">Building your first insight</p>
          <p className="text-[11px] text-white/30 mt-0.5">
            {remaining > 0
              ? `${remaining} more reflection${remaining !== 1 ? 's' : ''} needed`
              : 'Processing now…'}
          </p>
        </div>
      </div>
      <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden mb-4">
        <motion.div
          className="h-full rounded-full"
          style={{ background: 'linear-gradient(90deg, rgba(217,119,6,0.5), rgba(251,191,36,0.85))' }}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
        />
      </div>
      <button
        onClick={() => navigate('/memories')}
        className="text-[11px] text-white/35 hover:text-white/60 transition-colors flex items-center gap-1.5"
      >
        <ChevronRight size={10} /> Add a reflection
      </button>
    </motion.div>
  )
}

// ── Next milestone chip ───────────────────────────────────────────────────────

function NextMilestoneChip({ memoryCount }: { memoryCount: number }) {
  const next = MILESTONES_ORDERED.find(m => memoryCount < m.at)
  if (!next) return null

  const remaining = next.at - memoryCount
  const pct       = (memoryCount / next.at) * 100
  const Icon      = next.icon

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="px-4 py-4 rounded-xl border border-white/[0.07] bg-white/[0.025] relative overflow-hidden"
    >
      <div className="pointer-events-none absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/[0.05] to-transparent" />
      <div className="flex items-center gap-2.5 mb-2.5">
        <div className={`p-1.5 rounded-md ${next.bg} flex-shrink-0`}>
          <Icon size={10} className={next.color} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[11px] text-white/40 font-medium">Next: {next.label}</p>
          <p className="text-[10px] text-white/22">{remaining} more {remaining === 1 ? 'reflection' : 'reflections'}</p>
        </div>
      </div>
      <div className="h-[2px] rounded-full bg-white/[0.05] overflow-hidden">
        <motion.div
          className="h-full rounded-full"
          style={{ background: next.barGrad }}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: 0.5 }}
        />
      </div>
    </motion.div>
  )
}

// ── Model Hero ─────────────────────────────────────────────────────────────────
// Full-width amber-accented header showing confidence + key stats

function ModelHero({ profile, memoryCount, memories }: { profile: TwinProfile; memoryCount: number; memories: Memory[] }) {
  const pulse = computePulse(memories)
  const mood  = deriveMoodFromContent(memories)

  return (
    <div
      className="flex-shrink-0 flex items-center gap-6 px-6 py-4 relative overflow-hidden"
      style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}
    >
      {/* Amber ambient glow */}
      <div className="pointer-events-none absolute -left-8 top-1/2 -translate-y-1/2 w-48 h-24 rounded-full opacity-20"
        style={{ background: 'radial-gradient(ellipse, rgba(217,119,6,0.3) 0%, transparent 70%)' }}
      />
      <div className="pointer-events-none absolute top-0 left-0 right-0 h-px"
        style={{ background: 'linear-gradient(90deg, rgba(217,119,6,0.25) 0%, transparent 50%)' }}
      />

      {/* Confidence ring */}
      <div className="relative flex-shrink-0">
        <div className="absolute -inset-2 rounded-full opacity-25 pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(217,119,6,0.4) 0%, transparent 70%)' }}
        />
        <ConfidenceRing value={profile.confidence} size={52}>
          <span
            className="text-[12px] font-bold tabular-nums leading-none"
            style={{
              background: 'linear-gradient(180deg, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0.6) 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              letterSpacing: '-0.04em',
            }}
          >
            {fmt(profile.confidence)}
          </span>
        </ConfidenceRing>
      </div>

      {/* Model label */}
      <div className="flex-shrink-0">
        <p className="text-[13px] font-semibold text-white/80" style={{ letterSpacing: '-0.02em' }}>Self Model</p>
        <p className="text-[10.5px] text-white/30 mt-0.5">
          {memoryCount} reflection{memoryCount !== 1 ? 's' : ''} · updated {relativeTime(profile.updatedAt)}
        </p>
      </div>

      {/* Divider */}
      <div className="h-8 w-px bg-white/[0.06] flex-shrink-0" />

      {/* Quick stats row */}
      <div className="flex items-center gap-5 flex-1 min-w-0">
        {[
          { label: 'this week',  value: String(pulse.thisWeekCount), color: 'text-white/75' },
          { label: 'streak',     value: `${pulse.streak}d`, color: pulse.streak >= 3 ? 'text-amber-400' : 'text-white/75' },
          { label: 'mood',       value: mood.label, color: mood.color },
          { label: 'peak day',   value: pulse.bestDay ?? '—', color: 'text-white/75' },
        ].map((stat, i) => (
          <div key={i} className="flex-shrink-0">
            <p className={`text-[14px] font-semibold leading-none ${stat.color}`} style={{ letterSpacing: '-0.03em' }}>{stat.value}</p>
            <p className="text-[9px] text-white/25 uppercase tracking-wider mt-0.5">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Right: actions hint */}
      <div className="flex items-center gap-1.5 flex-shrink-0 opacity-30">
        <kbd className="px-1.5 py-0.5 text-[9.5px] text-white/55 bg-white/[0.05] rounded border border-white/[0.08] font-mono">⌘K</kbd>
        <span className="text-[10px] text-white/30">actions</span>
      </div>
    </div>
  )
}

// ── Insights Main Column (left) ────────────────────────────────────────────────

function InsightsMain({
  insights,
  memories,
  profile,
}: {
  insights: Insight[]
  memories: Memory[]
  profile: TwinProfile
}) {
  const [goals, setGoals] = useState<UserGoal[]>([])
  useEffect(() => {
    const api = (window as Window & { api?: { goals?: { userList?: () => Promise<UserGoal[]> } } }).api
    api?.goals?.userList?.().then(setGoals).catch(() => {})
  }, [])

  const dedupedInsights = deduplicateInsights(insights)
  const topInsight      = dedupedInsights[0] ?? null
  const restInsights    = dedupedInsights.slice(1, 5)

  return (
    <div className="h-full overflow-y-auto scrollbar-none">

      {/* Pulse stats */}
      <div className="px-6 pt-6 pb-5" style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
        <div className="flex items-center justify-between mb-3.5">
          <h3 className="text-[10px] font-semibold uppercase tracking-wider text-white/30">Your Pulse</h3>
          <Link to="/twin" className="text-[10px] text-white/22 hover:text-amber-400/60 transition-colors flex items-center gap-1">
            Full profile <ArrowRight size={9} />
          </Link>
        </div>
        {memories.length > 0
          ? <PulseStrip memories={memories} />
          : <p className="text-[12px] text-white/25">Add reflections to see your pulse.</p>
        }
      </div>

      {/* Insights section */}
      <div className="px-6 pt-5 pb-5" style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-[10px] font-semibold uppercase tracking-wider text-white/30">Insights</h3>
          {dedupedInsights.length > 0 && (
            <Link to="/digest" className="text-[10px] text-white/22 hover:text-amber-400/60 transition-colors flex items-center gap-1">
              All <ArrowRight size={9} />
            </Link>
          )}
        </div>

        {!topInsight ? (
          <BuildingInsightsCard evidenceCount={profile.evidenceCount} />
        ) : (
          <div className="space-y-3">
            <FeaturedInsight insight={topInsight} index={0} />
            {restInsights.map((ins, i) => (
              <FeaturedInsight key={ins.id} insight={ins} index={i + 1} />
            ))}
          </div>
        )}
      </div>

      {/* Activity heatmap */}
      {memories.length > 0 && (
        <div className="px-6 py-5" style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
          <ActivityHeatmap memories={memories} />
        </div>
      )}

      {/* Active goals */}
      {goals.filter(g => g.status === 'active').length > 0 && (
        <div className="px-6 py-5">
          <GoalProgressStrip goals={goals} />
        </div>
      )}
    </div>
  )
}

// ── Analysis Sidebar (right) ───────────────────────────────────────────────────
// Combines identity (drive, trait) + milestone + risk + patterns

function AnalysisSidebar({
  profile,
  memoryCount,
  blindSpots,
  patterns,
}: {
  profile: TwinProfile
  memoryCount: number
  blindSpots: BlindSpot[]
  patterns: BehaviorPattern[]
}) {
  const topTrait  = getTopTrait(profile)
  const topDriver = profile.motivationDrivers[0] ?? null
  const dedupedSpots  = deduplicateBlindSpots(blindSpots)
  const highSeverity  = dedupedSpots.filter(b => b.severity >= 0.6).length
  const ref   = useRef(null)
  const inView = useInView(ref, { once: true })

  return (
    <div ref={ref} className="h-full overflow-y-auto scrollbar-none">

      {/* ── Identity: Primary Drive ── */}
      <motion.div
        initial={{ opacity: 0, x: 8 }}
        animate={inView ? { opacity: 1, x: 0 } : {}}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className="px-5 pt-6 pb-5"
        style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}
      >
        {topDriver ? (
          <>
            <p className="text-[10px] uppercase tracking-wider text-white/25 font-semibold mb-3">Primary Drive</p>
            <p className="text-[13px] text-white/88 font-medium mb-1.5">{topDriver.label}</p>
            <p className="text-[11px] text-white/35 leading-relaxed mb-3">{topDriver.description}</p>
            <div className="h-[2px] rounded-full bg-white/[0.05] overflow-hidden">
              <motion.div
                className="h-full rounded-full"
                style={{ background: 'linear-gradient(90deg, rgba(217,119,6,0.5) 0%, rgba(251,191,36,0.85) 100%)' }}
                initial={{ width: 0 }}
                animate={{ width: `${topDriver.strength * 100}%` }}
                transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: 0.4 }}
              />
            </div>
          </>
        ) : (
          <>
            <p className="text-[10px] uppercase tracking-wider text-white/25 font-semibold mb-2">Primary Drive</p>
            <p className="text-[11.5px] text-white/25">Not enough evidence yet</p>
          </>
        )}
      </motion.div>

      {/* ── Identity: Dominant Trait ── */}
      <motion.div
        initial={{ opacity: 0, x: 8 }}
        animate={inView ? { opacity: 1, x: 0 } : {}}
        transition={{ duration: 0.4, delay: 0.07, ease: [0.16, 1, 0.3, 1] }}
        className="px-5 py-5"
        style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}
      >
        {topTrait ? (
          <>
            <p className="text-[10px] uppercase tracking-wider text-white/25 font-semibold mb-3">Dominant Trait</p>
            <div className="flex items-baseline justify-between mb-1">
              <p className="text-[13px] text-white/88 font-medium">{topTrait.label}</p>
              <span className="text-[11px] font-mono text-amber-400/70">{fmt(topTrait.trait.value)}</span>
            </div>
            <p className="text-[11px] text-white/28">{topTrait.trait.evidenceCount} data point{topTrait.trait.evidenceCount !== 1 ? 's' : ''}</p>
          </>
        ) : (
          <>
            <p className="text-[10px] uppercase tracking-wider text-white/25 font-semibold mb-2">Dominant Trait</p>
            <p className="text-[11.5px] text-white/25">Add more reflections to detect traits</p>
          </>
        )}
      </motion.div>

      {/* ── Next milestone ── */}
      <div className="px-5 py-5" style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
        <NextMilestoneChip memoryCount={memoryCount} />
      </div>

      {/* ── Risk signals ── */}
      <motion.div
        initial={{ opacity: 0, x: 8 }}
        animate={inView ? { opacity: 1, x: 0 } : {}}
        transition={{ duration: 0.4, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
        className="px-5 pt-5 pb-5"
        style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}
      >
        {highSeverity > 0 && (
          <div className="pointer-events-none absolute -top-4 -right-4 w-20 h-20 rounded-full opacity-15"
            style={{ background: 'radial-gradient(circle, rgba(251,191,36,0.25) 0%, transparent 70%)' }}
          />
        )}
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-[10px] font-semibold uppercase tracking-wider text-white/30">Risk Signals</h3>
          {dedupedSpots.length > 0 && (
            <Link to="/blindspots" className="text-[10px] text-white/22 hover:text-amber-400/60 transition-colors flex items-center gap-1">
              All <ArrowRight size={9} />
            </Link>
          )}
        </div>

        {dedupedSpots.length === 0 ? (
          <EmptyState
            compact
            icon={<Eye size={16} />}
            title="No risks detected"
            description="Risk signals emerge from contradictions and repeated patterns."
          />
        ) : (
          <div className="space-y-3">
            {highSeverity > 0 && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-500/[0.05] border border-amber-500/[0.12]">
                <AlertTriangle size={10} className="text-amber-400/60 flex-shrink-0" />
                <span className="text-[10.5px] text-white/38">
                  {highSeverity} high-severity signal{highSeverity !== 1 ? 's' : ''}
                </span>
              </div>
            )}
            {dedupedSpots.slice(0, 2).map((spot, i) => (
              <motion.div
                key={spot.title}
                initial={{ opacity: 0, x: 6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.08 }}
                className="rounded-xl border border-l-2 border-white/[0.05] border-l-amber-500/40 bg-white/[0.02] p-4
                  hover:bg-white/[0.035] transition-all duration-200"
              >
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <p className="text-[12px] font-medium text-white/80 leading-snug">{spot.title}</p>
                  <span className="text-[9.5px] font-mono text-amber-400/55 flex-shrink-0">
                    {Math.round(spot.severity * 100)}%
                  </span>
                </div>
                <p className="text-[11px] text-white/30 leading-relaxed">{spot.description.slice(0, 90)}{spot.description.length > 90 ? '…' : ''}</p>
                <div className="mt-2.5 h-[2px] rounded-full bg-white/[0.05] overflow-hidden">
                  <motion.div
                    className="h-full bg-amber-400/30 rounded-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${spot.severity * 100}%` }}
                    transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: 0.3 + i * 0.1 }}
                  />
                </div>
              </motion.div>
            ))}
            {dedupedSpots.length > 2 && (
              <Link to="/blindspots" className="text-[11px] text-white/22 hover:text-amber-400/50 transition-colors block">
                +{dedupedSpots.length - 2} more blind spot{dedupedSpots.length - 2 !== 1 ? 's' : ''}
              </Link>
            )}
          </div>
        )}
      </motion.div>

      {/* ── Recurring patterns ── */}
      <motion.div
        initial={{ opacity: 0, x: 8 }}
        animate={inView ? { opacity: 1, x: 0 } : {}}
        transition={{ duration: 0.4, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
        className="px-5 pt-5 pb-6"
      >
        <h3 className="text-[10px] font-semibold uppercase tracking-wider text-white/30 mb-4">Recurring Patterns</h3>
        {patterns.length === 0 ? (
          <p className="text-[11px] text-white/25 leading-relaxed">Patterns emerge after more data is captured.</p>
        ) : (
          <div className="space-y-4">
            {patterns.slice(0, 3).map((p, i) => (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, x: 6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.22 + i * 0.07, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-1.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[11.5px] text-white/55 leading-snug flex-1 min-w-0">{p.title}</p>
                  <span className="text-[10px] font-mono text-white/22 flex-shrink-0 mt-0.5">{p.frequency.toFixed(1)}×/mo</span>
                </div>
                <div className="h-[2px] rounded-full bg-white/[0.05] overflow-hidden">
                  <motion.div
                    className="h-full rounded-full"
                    style={{ background: PATTERN_GRADIENTS[i % PATTERN_GRADIENTS.length] }}
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(p.frequency / 5, 1) * 100}%` }}
                    transition={{ duration: 0.8, delay: 0.3 + i * 0.09, ease: [0.16, 1, 0.3, 1] }}
                  />
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  )
}

// ── Onboarding empty state ─────────────────────────────────────────────────────

function OnboardingState({ memoryCount }: { memoryCount: number }) {
  const navigate = useNavigate()

  return (
    <div className="h-full overflow-y-auto scrollbar-none">
      <div className="flex flex-col items-center justify-start min-h-full px-6 py-10">
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-2xl w-full"
        >
          {/* Amber orb */}
          <div className="flex justify-center mb-8">
            <div className="relative w-28 h-28">
              <div className="absolute -inset-6 rounded-full opacity-25 pointer-events-none"
                style={{ background: 'radial-gradient(circle, rgba(217,119,6,0.3) 0%, rgba(251,191,36,0.1) 50%, transparent 70%)' }}
              />
              <motion.div
                className="absolute -inset-3 rounded-full"
                style={{ border: '1px dashed rgba(217,119,6,0.15)' }}
                animate={{ rotate: 360 }}
                transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
              />
              {[0, 1, 2, 3].map(i => (
                <motion.div key={i} className="absolute rounded-full"
                  style={{
                    inset: `${i * 10}px`,
                    border: `1px solid rgba(${i === 0 ? '217,119,6' : i === 1 ? '251,191,36' : i === 2 ? '56,189,248' : '52,211,153'},${0.14 - i * 0.02})`
                  }}
                  animate={{ opacity: [0.3, 0.8, 0.3], scale: [1, 1.025, 1] }}
                  transition={{ duration: 3.5, repeat: Infinity, delay: i * 0.6, ease: 'easeInOut' }}
                />
              ))}
              {[
                { color: 'rgba(251,191,36,0.75)', r: 48 },
                { color: 'rgba(56,189,248,0.6)',  r: 44 },
                { color: 'rgba(52,211,153,0.5)',  r: 40 },
              ].map(({ color, r }, i) => {
                const base  = (i * 2.1 * Math.PI) / 3
                const steps = 16
                const xs = Array.from({ length: steps + 1 }, (_, s) => Math.cos(base + (s / steps) * Math.PI * 2) * r)
                const ys = Array.from({ length: steps + 1 }, (_, s) => Math.sin(base + (s / steps) * Math.PI * 2) * r)
                return (
                  <motion.div
                    key={`p${i}`}
                    className="absolute w-1.5 h-1.5 rounded-full"
                    style={{ top: '50%', left: '50%', marginTop: -3, marginLeft: -3, background: color, boxShadow: `0 0 6px ${color}` }}
                    animate={{ x: xs, y: ys, opacity: [0.3, 0.9, 0.5, 0.9, 0.3] }}
                    transition={{ duration: 7 + i * 1.5, repeat: Infinity, ease: 'linear', delay: (i * (7 + i * 1.5)) / 3 }}
                  />
                )
              })}
              <div className="absolute inset-0 flex items-center justify-center">
                <motion.div
                  animate={{ opacity: [0.15, 0.35, 0.15] }}
                  transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                >
                  <Brain size={26} style={{ color: 'rgba(251,191,36,0.55)' }} />
                </motion.div>
              </div>
            </div>
          </div>

          <motion.h2
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="text-[22px] font-bold text-center mb-2"
            style={{
              background: 'linear-gradient(180deg, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0.55) 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              letterSpacing: '-0.03em',
            }}
          >
            Your analysis starts here
          </motion.h2>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.22 }}
            className="text-[13px] text-white/35 leading-relaxed mb-8 text-center max-w-md mx-auto"
          >
            Orivane builds a psychological model from what you write. Add reflections and your self-understanding deepens — nothing invented.
          </motion.p>

          {/* Milestone grid */}
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.28 }} className="mb-8">
            <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-white/18 mb-4 text-center">What unlocks as you write</p>
            <div className="grid grid-cols-2 gap-2.5">
              {MILESTONES.map((m, i) => {
                const Icon     = m.icon
                const unlocked = memoryCount >= m.at
                return (
                  <motion.div
                    key={m.label}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.32 + i * 0.06 }}
                    onClick={() => unlocked && navigate(m.path)}
                    className={`group relative flex items-start gap-3 p-3.5 rounded-xl border transition-all duration-200 overflow-hidden ${
                      unlocked
                        ? 'border-white/[0.08] bg-white/[0.03] cursor-pointer hover:bg-white/[0.05] hover:border-amber-400/[0.15]'
                        : 'border-white/[0.04] bg-white/[0.01] cursor-default'
                    }`}
                  >
                    <div className={`p-1.5 rounded-lg ${unlocked ? m.bg : 'bg-white/[0.04]'} flex-shrink-0`}>
                      <Icon size={11} className={unlocked ? m.color : 'text-white/18'} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <p className={`text-[12px] font-medium ${unlocked ? 'text-white/68' : 'text-white/30'}`}>{m.label}</p>
                        {!unlocked && <Lock size={9} className="text-white/15 flex-shrink-0" />}
                      </div>
                      <p className={`text-[10px] leading-snug ${unlocked ? 'text-white/30' : 'text-white/18'}`}>
                        {unlocked ? m.sub : `Unlocks at ${m.at} reflections`}
                      </p>
                    </div>
                  </motion.div>
                )
              })}
            </div>
          </motion.div>

          {/* Quick add */}
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/18 mb-3 text-center">Start with one of these</p>
            <div className="grid grid-cols-2 gap-2">
              {[
                { icon: '◈', label: 'Write a journal entry', sub: 'What happened today?' },
                { icon: '◎', label: 'Set a growth goal',    sub: 'What are you working toward?' },
                { icon: '⟡', label: 'Record a decision',    sub: 'A choice you made and why' },
                { icon: '◇', label: 'Capture a reflection', sub: 'What did you learn recently?' },
              ].map((item, i) => (
                <motion.button
                  key={item.label}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.45 + i * 0.06, ease: [0.16, 1, 0.3, 1] }}
                  whileHover={{ y: -1.5 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => navigate('/memories')}
                  className="group text-left flex items-start gap-2.5 px-3.5 py-3 rounded-xl border border-white/[0.07] bg-white/[0.025] hover:bg-white/[0.045] hover:border-amber-400/[0.15] transition-all duration-200 cursor-pointer relative overflow-hidden"
                >
                  <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-400 pointer-events-none"
                    style={{ background: 'radial-gradient(circle at left center, rgba(217,119,6,0.04) 0%, transparent 60%)' }}
                  />
                  <span className="text-sm text-white/20 mt-0.5 flex-shrink-0 group-hover:text-amber-400/40 transition-colors">{item.icon}</span>
                  <div>
                    <p className="text-[12px] text-white/55 group-hover:text-white/90 transition-colors font-medium leading-snug">{item.label}</p>
                    <p className="text-[10px] text-white/28 mt-0.5 leading-snug">{item.sub}</p>
                  </div>
                </motion.button>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}

// ── Mobile identity card ─────────────────────────────────────────────────────

function MobileIdentityCard({ profile, memoryCount }: { profile: TwinProfile; memoryCount: number }) {
  const topTrait = getTopTrait(profile)

  return (
    <div className="px-4 pt-5 pb-4" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
      <div className="flex items-center gap-4">
        <div className="relative flex-shrink-0">
          <div className="absolute -inset-2 rounded-full opacity-20 pointer-events-none"
            style={{ background: 'radial-gradient(circle, rgba(217,119,6,0.35) 0%, transparent 70%)' }}
          />
          <ConfidenceRing value={profile.confidence} size={60}>
            <span
              className="text-[13px] font-bold tabular-nums"
              style={{
                background: 'linear-gradient(180deg,rgba(255,255,255,.9) 0%,rgba(255,255,255,.55) 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                letterSpacing: '-0.04em',
              }}
            >
              {Math.round(profile.confidence * 100)}%
            </span>
          </ConfidenceRing>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[13px] font-semibold text-white/75" style={{ letterSpacing: '-0.02em' }}>Self Model</p>
          <p className="text-[11px] text-white/28 mt-0.5">
            {memoryCount === 0 ? 'No reflections yet' : `${memoryCount} reflection${memoryCount === 1 ? '' : 's'}`}
          </p>
          {topTrait && (
            <p className="text-[11px] text-white/40 mt-1 truncate">
              Top trait: <span className="text-white/60">{topTrait.label}</span>
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

// ── Main Dashboard ─────────────────────────────────────────────────────────────

export default function Dashboard() {
  const { profile, insights, blindSpots, patterns, isLoading, loadInsights, loadBlindSpots, loadPatterns } = useTwinStore()
  const { memories: allMemories, isLoading: memoriesLoading, loadMemories } = useMemoryStore()
  // Exclude internal onboarding-seeded entries from user-facing counts and displays
  const memories = allMemories.filter(m => (m as any).source !== 'onboarding')

  useEffect(() => {
    loadMemories()   // no limit — all memories needed for accurate heatmap, pulse, mood and insights
    loadInsights()
    loadBlindSpots()
    loadPatterns()
  }, [])

  if (isLoading || memoriesLoading) return <SkeletonDashboard />
  if (memories.length === 0) return <OnboardingState memoryCount={0} />
  if (!profile) return <SkeletonDashboard />

  return (
    <div className="h-full flex flex-col overflow-hidden">

      {/* ── Model hero bar (desktop) ── */}
      <div className="hidden md:block">
        <ModelHero profile={profile} memoryCount={memories.length} memories={memories} />
      </div>

      {/* ── Desktop: 2-column grid ─────────────────────────────────────── */}
      <div className="hidden md:flex flex-1 overflow-hidden" style={{ borderTop: '0px' }}>
        {/* Left: insights + heatmap + goals */}
        <div className="flex-1 min-w-0 overflow-hidden" style={{ borderRight: '1px solid rgba(255,255,255,0.05)' }}>
          <InsightsMain insights={insights} memories={memories} profile={profile} />
        </div>
        {/* Right: identity + risk sidebar (fixed 272px) */}
        <div className="w-[272px] flex-shrink-0 overflow-hidden">
          <AnalysisSidebar
            profile={profile}
            memoryCount={memories.length}
            blindSpots={blindSpots}
            patterns={patterns}
          />
        </div>
      </div>

      {/* ── Mobile: stacked ────────────────────────────────────────────── */}
      <div className="md:hidden flex-1 overflow-y-auto scrollbar-none">
        <MobileIdentityCard profile={profile} memoryCount={memories.length} />
        <InsightsMain insights={insights} memories={memories} profile={profile} />
        <AnalysisSidebar profile={profile} memoryCount={memories.length} blindSpots={blindSpots} patterns={patterns} />
      </div>
    </div>
  )
}
