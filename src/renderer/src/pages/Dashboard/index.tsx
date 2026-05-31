import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Brain, AlertTriangle, ArrowRight, Eye,
  Zap, Lock, Network, ChevronRight,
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

// ─────────────────────────────────────────────────────────────────
// Utilities
// ─────────────────────────────────────────────────────────────────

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
  if (m < 1)  return 'just now'
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  return `${Math.floor(h / 24)}d ago`
}

const INSIGHT_COLORS: Record<string, { left: string; badge: string; dot: string }> = {
  strength:   { left: '#C47F17', badge: '#E49A2A', dot: '#C47F17' },
  pattern:    { left: '#38BDF8', badge: '#7DD3FC', dot: '#38BDF8' },
  risk:       { left: '#EF4444', badge: '#F87171', dot: '#EF4444' },
  growth:     { left: '#10B981', badge: '#34D399', dot: '#10B981' },
  prediction: { left: '#06B6D4', badge: '#22D3EE', dot: '#06B6D4' },
}

const MILESTONES = [
  { at: 5,  label: 'Personality Traits',   sub: '8 dimensions from your writing',    icon: Brain,   color: '#C47F17', path: '/twin'       },
  { at: 10, label: 'Blind Spot Detection', sub: 'Patterns backed by exact quotes',   icon: Eye,     color: '#EF4444', path: '/blindspots' },
  { at: 15, label: 'Future Simulator',     sub: 'Probability-weighted scenarios',    icon: Zap,     color: '#06B6D4', path: '/future'     },
  { at: 10, label: 'Mind Map',             sub: 'Your goals as a living map',        icon: Network, color: '#10B981', path: '/graph'      },
]

const MOOD_CLUSTERS = [
  { label: 'Energized',  color: '#34D399', keywords: ['energy','motivated','excited','productive','crushing','accomplished','amazing','on fire','pumped','inspired'] },
  { label: 'Focused',    color: '#7DD3FC', keywords: ['focused','deep work','flow','locked in','working','building','shipping','grinding'] },
  { label: 'Stressed',   color: '#F87171', keywords: ['overwhelmed','too much','exhausted','burnout','burned out','pressure','swamped','chaos'] },
  { label: 'Anxious',    color: '#FBA34B', keywords: ['anxious','anxiety','nervous','worried','worry','scared','fear','uncertain','doubt'] },
  { label: 'Reflective', color: '#E49A2A', keywords: ['realized','realize','learned','wondering','reflecting','noticed','contemplating'] },
  { label: 'Determined', color: '#FCD34D', keywords: ['push','keep going','persist','commit','determined','not giving up','resilient'] },
  { label: 'Content',    color: '#6EE7B7', keywords: ['grateful','happy','enjoying','satisfied','peaceful','calm','proud','fulfilled'] },
  { label: 'Frustrated', color: '#FCA5A5', keywords: ['frustrated','annoyed','stuck','blocked','struggling','failing','giving up'] },
]

function deriveMoodFromContent(memories: Memory[]): { label: string; color: string } {
  const sorted = [...memories].sort((a, b) => b.createdAt - a.createdAt).slice(0, 7)
  if (sorted.length === 0) return { label: '—', color: 'rgba(255,255,255,0.40)' }
  const weighted = sorted.map((m, i) => {
    const text = (m.content ?? '').toLowerCase()
    return i < 3 ? `${text} ${text} ${text}` : text
  }).join(' ')
  const scores = MOOD_CLUSTERS
    .map(c => ({ ...c, score: c.keywords.filter(kw => weighted.includes(kw)).length }))
    .sort((a, b) => b.score - a.score)
  const top = scores[0]
  if (top.score === 0) {
    const weightedEmo = sorted.reduce((s, m, i) => s + (m.emotionScore ?? 0) * (i < 3 ? 2 : 1), 0)
    const weightSum   = sorted.reduce((s, _, i) => s + (i < 3 ? 2 : 1), 0)
    const avg = weightedEmo / weightSum
    if (avg >  0.2) return { label: 'Positive', color: '#34D399' }
    if (avg < -0.2) return { label: 'Low',      color: '#F87171' }
    return { label: 'Neutral', color: 'rgba(255,255,255,0.55)' }
  }
  return { label: top.label, color: top.color }
}

function computePulse(memories: Memory[]) {
  const now     = Date.now()
  const weekAgo = now - 7 * 86400000
  const thisWeek = memories.filter(m => m.createdAt >= weekAgo)

  const daySet = new Set(memories.map(m => {
    const d = new Date(m.createdAt); d.setHours(0,0,0,0); return d.getTime()
  }))
  const todayStart = (() => { const d = new Date(); d.setHours(0,0,0,0); return d.getTime() })()
  let streak = 0
  let cursor = daySet.has(todayStart) ? todayStart : todayStart - 86400000
  while (daySet.has(cursor)) { streak++; cursor -= 86400000 }

  const dayCount = new Array(7).fill(0)
  memories.forEach(m => { dayCount[new Date(m.createdAt).getDay()]++ })
  const bestDayIdx = dayCount.indexOf(Math.max(...dayCount))
  const DAY_NAMES  = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat']
  const bestDay    = dayCount[bestDayIdx] > 0 ? DAY_NAMES[bestDayIdx] : null

  return { thisWeekCount: thisWeek.length, streak, bestDay }
}

function buildHeatmapCells(memories: Memory[], days = 30) {
  const now    = Date.now()
  const cutoff = now - days * 86400000
  const cellMap = new Map<number, { count: number; emotion: number }>()
  memories.forEach(m => {
    if (m.createdAt < cutoff) return
    const d = new Date(m.createdAt); d.setHours(0,0,0,0)
    const key = d.getTime()
    const ex  = cellMap.get(key) ?? { count: 0, emotion: 0 }
    cellMap.set(key, { count: ex.count + 1, emotion: ex.emotion + (m.emotionScore ?? 0) })
  })
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(now - (days - 1 - i) * 86400000); d.setHours(0,0,0,0)
    const cell = cellMap.get(d.getTime())
    return { date: d, count: cell?.count ?? 0, avgEmotion: cell ? cell.emotion / cell.count : 0 }
  })
}

function heatCellColor(count: number, emo: number): string {
  if (count === 0) return 'rgba(255,255,255,0.05)'
  if (emo >  0.3)  return count >= 3 ? 'rgba(196,127,23,0.70)' : 'rgba(196,127,23,0.38)'
  if (emo < -0.3)  return 'rgba(239,68,68,0.38)'
  return count >= 3 ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.14)'
}

// ─────────────────────────────────────────────────────────────────
// Activity heatmap
// ─────────────────────────────────────────────────────────────────

function ActivityHeatmap({ memories }: { memories: Memory[] }) {
  const cells = buildHeatmapCells(memories, 30)
  const rows  = [cells.slice(0,6), cells.slice(6,12), cells.slice(12,18), cells.slice(18,24), cells.slice(24,30)]

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <p className="section-label">30-day activity</p>
        <div className="flex items-center gap-1">
          <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.22)' }}>less</span>
          {[0.05, 0.15, 0.38, 0.70].map((o, i) => (
            <div key={i} className="w-2 h-2 rounded-sm" style={{ background: `rgba(196,127,23,${o})` }} />
          ))}
          <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.22)' }}>more</span>
        </div>
      </div>
      <div className="space-y-1">
        {rows.map((row, ri) => (
          <div key={ri} className="flex gap-1">
            {row.map((cell, ci) => {
              const isToday = cell.date.toDateString() === new Date().toDateString()
              return (
                <div
                  key={ci}
                  title={`${cell.date.toLocaleDateString('en', { month: 'short', day: 'numeric' })}: ${cell.count} entr${cell.count === 1 ? 'y' : 'ies'}`}
                  className="flex-1 h-[18px] rounded-sm cursor-default transition-opacity duration-150 hover:opacity-75"
                  style={{
                    background: heatCellColor(cell.count, cell.avgEmotion),
                    outline: isToday ? '1px solid rgba(196,127,23,0.45)' : 'none',
                  }}
                />
              )
            })}
          </div>
        ))}
        <div className="flex justify-between mt-1" style={{ fontSize: 10, color: 'rgba(255,255,255,0.22)' }}>
          <span>30 days ago</span>
          <span>today</span>
        </div>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────
// Pulse stats strip
// ─────────────────────────────────────────────────────────────────

function PulseStrip({ memories }: { memories: Memory[] }) {
  const p    = computePulse(memories)
  const mood = deriveMoodFromContent(memories)

  const stats = [
    { label: 'This week',    value: String(p.thisWeekCount), color: 'rgba(255,255,255,0.85)' },
    { label: 'Current mood', value: mood.label,              color: mood.color               },
    { label: 'Streak',       value: `${p.streak}d`,          color: p.streak >= 3 ? '#C47F17' : 'rgba(255,255,255,0.85)' },
    { label: 'Peak day',     value: p.bestDay ?? '—',         color: 'rgba(255,255,255,0.85)' },
  ]

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
      {stats.map(s => (
        <div
          key={s.label}
          className="rounded-xl px-3 pt-3 pb-2.5 cursor-default"
          style={{ background: '#1D1A16', border: '1px solid rgba(255,235,205,0.08)' }}
        >
          <p
            className="text-[18px] font-semibold leading-none mb-1.5"
            style={{ color: s.color, letterSpacing: '-0.03em' }}
          >
            {s.value}
          </p>
          <p className="text-[10px] uppercase tracking-wider font-medium" style={{ color: 'rgba(255,255,255,0.30)' }}>
            {s.label}
          </p>
        </div>
      ))}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────
// Goal progress strip
// ─────────────────────────────────────────────────────────────────

function GoalProgressStrip({ goals }: { goals: UserGoal[] }) {
  const active = goals.filter(g => g.status === 'active').slice(0, 3)
  if (active.length === 0) return null

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <p className="section-label">Active Goals</p>
        <Link
          to="/goals"
          className="flex items-center gap-1 transition-colors duration-150 hover:text-white/55"
          style={{ fontSize: 11, color: 'rgba(255,255,255,0.28)' }}
        >
          All <ArrowRight size={9} />
        </Link>
      </div>
      <div className="space-y-4">
        {active.map(g => (
          <div key={g.id}>
            <div className="flex items-baseline justify-between mb-1.5 gap-3">
              <p className="truncate flex-1" style={{ fontSize: 13, color: 'rgba(255,255,255,0.72)', fontWeight: 500 }}>
                {g.title}
              </p>
              <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.35)', fontFamily: 'monospace' }}>{g.progress}%</span>
            </div>
            <div className="h-1 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.07)' }}>
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${g.progress}%`,
                  background: g.progress >= 80
                    ? 'linear-gradient(90deg, #10B981, #34D399)'
                    : g.progress >= 40
                    ? 'linear-gradient(90deg, #38BDF8, #7DD3FC)'
                    : 'linear-gradient(90deg, rgba(196,127,23,0.6), #C47F17)',
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────
// Insight card
// ─────────────────────────────────────────────────────────────────

function FeaturedInsight({ insight, index = 0 }: { insight: Insight; index?: number }) {
  const c = INSIGHT_COLORS[insight.type] ?? INSIGHT_COLORS['pattern']

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.22, delay: index * 0.05 }}
      className="rounded-xl p-4 cursor-default"
      style={{
        background: '#1D1A16',
        border: '1px solid rgba(255,235,205,0.08)',
        borderLeftWidth: 3,
        borderLeftColor: c.left,
      }}
    >
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="flex items-start gap-2 flex-1 min-w-0">
          <div className="w-1.5 h-1.5 rounded-full mt-[5px] flex-shrink-0" style={{ background: c.dot }} />
          <div className="min-w-0 flex-1">
            <span className="block text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: c.badge }}>
              {insight.type}
            </span>
            <p style={{ fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,0.85)', lineHeight: 1.4 }}>
              {insight.title}
            </p>
          </div>
        </div>
        <span style={{ fontSize: 11, fontFamily: 'monospace', color: c.badge, flexShrink: 0, marginTop: 2 }}>
          {fmt(insight.confidence)}
        </span>
      </div>
      <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.48)', lineHeight: 1.6, paddingLeft: 14 }}>
        {insight.body}
      </p>
    </motion.div>
  )
}

// ─────────────────────────────────────────────────────────────────
// Building insights card
// ─────────────────────────────────────────────────────────────────

function BuildingInsightsCard({ evidenceCount }: { evidenceCount: number }) {
  const navigate  = useNavigate()
  const threshold = 5
  const pct       = Math.min((evidenceCount / threshold) * 100, 100)
  const remaining = Math.max(threshold - evidenceCount, 0)

  return (
    <div className="rounded-xl p-5" style={{ background: '#1D1A16', border: '1px solid rgba(255,235,205,0.08)' }}>
      <div className="flex items-start gap-3 mb-4">
        <div className="p-2 rounded-lg flex-shrink-0" style={{ background: 'rgba(196,127,23,0.10)' }}>
          <Brain size={14} style={{ color: '#C47F17' }} />
        </div>
        <div>
          <p style={{ fontSize: 13, fontWeight: 500, color: 'rgba(255,255,255,0.70)' }}>Building your first insight</p>
          <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.32)', marginTop: 2 }}>
            {remaining > 0
              ? `${remaining} more reflection${remaining !== 1 ? 's' : ''} needed`
              : 'Processing now…'}
          </p>
        </div>
      </div>
      <div className="h-1 rounded-full overflow-hidden mb-4" style={{ background: 'rgba(255,255,255,0.06)' }}>
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: `${pct}%`, background: 'linear-gradient(90deg, rgba(196,127,23,0.5), #C47F17)' }}
        />
      </div>
      <button
        onClick={() => navigate('/memories')}
        className="flex items-center gap-1.5 transition-colors duration-150"
        style={{ fontSize: 11, color: 'rgba(255,255,255,0.35)' }}
        onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.62)' }}
        onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.35)' }}
      >
        <ChevronRight size={10} /> Add a reflection
      </button>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────
// Next milestone chip
// ─────────────────────────────────────────────────────────────────

function NextMilestoneChip({ memoryCount }: { memoryCount: number }) {
  const next = MILESTONES.find(m => memoryCount < m.at)
  if (!next) return null
  const remaining = next.at - memoryCount
  const pct       = (memoryCount / next.at) * 100
  const Icon      = next.icon

  return (
    <div className="px-4 py-3.5 rounded-xl" style={{ background: '#1D1A16', border: '1px solid rgba(255,235,205,0.08)' }}>
      <div className="flex items-center gap-2.5 mb-2.5">
        <div className="p-1.5 rounded-lg flex-shrink-0" style={{ background: `${next.color}18` }}>
          <Icon size={10} style={{ color: next.color }} />
        </div>
        <div className="flex-1 min-w-0">
          <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.48)', fontWeight: 500 }}>Next: {next.label}</p>
          <p style={{ fontSize: 10, color: 'rgba(255,255,255,0.26)', marginTop: 1 }}>
            {remaining} more {remaining === 1 ? 'reflection' : 'reflections'}
          </p>
        </div>
      </div>
      <div className="h-[2px] rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.07)' }}>
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: `${pct}%`, background: next.color }}
        />
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────
// Onboarding empty state
// ─────────────────────────────────────────────────────────────────

function OnboardingState({ memoryCount }: { memoryCount: number }) {
  const navigate = useNavigate()

  return (
    <div className="h-full overflow-y-auto scrollbar-none">
      <div className="flex flex-col items-center justify-start min-h-full px-6 py-12 max-w-2xl mx-auto">

        <div
          className="mb-8 p-4 rounded-2xl"
          style={{ background: 'rgba(196,127,23,0.08)', border: '1px solid rgba(196,127,23,0.15)' }}
        >
          <Brain size={32} style={{ color: '#C47F17' }} />
        </div>

        <h2
          style={{
            fontSize: 22, fontWeight: 700, color: 'rgba(255,255,255,0.88)',
            letterSpacing: '-0.03em', marginBottom: 8, textAlign: 'center',
          }}
        >
          Your analysis starts here
        </h2>
        <p
          style={{
            fontSize: 13, color: 'rgba(255,255,255,0.42)', lineHeight: 1.6,
            marginBottom: 36, textAlign: 'center', maxWidth: 380,
          }}
        >
          Orivane builds a psychological model from what you write. Add reflections and your self-understanding deepens — nothing invented.
        </p>

        {/* Milestone grid */}
        <div className="w-full mb-8">
          <p className="section-label mb-4 text-center">What unlocks as you write</p>
          <div className="grid grid-cols-2 gap-2">
            {MILESTONES.map(m => {
              const Icon     = m.icon
              const unlocked = memoryCount >= m.at
              return (
                <div
                  key={m.label}
                  onClick={() => unlocked && navigate(m.path)}
                  className="flex items-start gap-3 p-3.5 rounded-xl transition-colors duration-150"
                  style={{
                    background: unlocked ? '#1D1A16' : 'rgba(255,255,255,0.02)',
                    border: `1px solid ${unlocked ? 'rgba(255,235,205,0.10)' : 'rgba(255,255,255,0.05)'}`,
                    cursor: unlocked ? 'pointer' : 'default',
                  }}
                  onMouseEnter={(e) => {
                    if (unlocked) (e.currentTarget as HTMLDivElement).style.borderColor = `${m.color}30`
                  }}
                  onMouseLeave={(e) => {
                    if (unlocked) (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(255,235,205,0.10)'
                  }}
                >
                  <div
                    className="p-1.5 rounded-lg flex-shrink-0"
                    style={{ background: unlocked ? `${m.color}18` : 'rgba(255,255,255,0.04)' }}
                  >
                    <Icon size={11} style={{ color: unlocked ? m.color : 'rgba(255,255,255,0.20)' }} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <p style={{ fontSize: 12, fontWeight: 500, color: unlocked ? 'rgba(255,255,255,0.70)' : 'rgba(255,255,255,0.30)' }}>
                        {m.label}
                      </p>
                      {!unlocked && <Lock size={8} style={{ color: 'rgba(255,255,255,0.18)', flexShrink: 0 }} />}
                    </div>
                    <p style={{ fontSize: 10, color: unlocked ? 'rgba(255,255,255,0.32)' : 'rgba(255,255,255,0.18)', lineHeight: 1.4 }}>
                      {unlocked ? m.sub : `Unlocks at ${m.at} reflections`}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Quick starters */}
        <div className="w-full">
          <p className="section-label mb-3 text-center">Start with one of these</p>
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: 'Write a journal entry', sub: 'What happened today?' },
              { label: 'Set a growth goal',     sub: 'What are you working toward?' },
              { label: 'Record a decision',     sub: 'A choice you made and why' },
              { label: 'Capture a reflection',  sub: 'What did you learn recently?' },
            ].map(item => (
              <button
                key={item.label}
                onClick={() => navigate('/memories')}
                className="text-left flex flex-col px-3.5 py-3 rounded-xl transition-colors duration-150"
                style={{ background: '#1D1A16', border: '1px solid rgba(255,235,205,0.08)' }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(196,127,23,0.22)' }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(255,235,205,0.08)' }}
              >
                <p style={{ fontSize: 12, fontWeight: 500, color: 'rgba(255,255,255,0.62)', lineHeight: 1.4, marginBottom: 2 }}>
                  {item.label}
                </p>
                <p style={{ fontSize: 10, color: 'rgba(255,255,255,0.30)', lineHeight: 1.4 }}>
                  {item.sub}
                </p>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────
// InsightsMain — left column
// ─────────────────────────────────────────────────────────────────

function InsightsMain({
  insights, memories, profile,
}: {
  insights: Insight[]; memories: Memory[]; profile: TwinProfile
}) {
  const [goals, setGoals] = useState<UserGoal[]>([])
  useEffect(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const api = (window as any).api
    api?.goals?.userList?.().then(setGoals).catch(() => {})
  }, [])

  const dedupedInsights = deduplicateInsights(insights)
  const topInsight      = dedupedInsights[0] ?? null
  const restInsights    = dedupedInsights.slice(1, 5)

  const divider = { borderBottom: '1px solid rgba(255,235,205,0.05)' }

  return (
    <div className="h-full overflow-y-auto scrollbar-none">

      {/* Self Model overview strip */}
      <div className="px-6 py-4 flex items-center gap-5" style={divider}>
        <ConfidenceRing value={profile.confidence} size={48}>
          <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '-0.03em', color: 'rgba(255,255,255,0.85)' }}>
            {fmt(profile.confidence)}
          </span>
        </ConfidenceRing>
        <div>
          <p style={{ fontSize: 14, fontWeight: 600, color: 'rgba(255,255,255,0.80)', letterSpacing: '-0.01em' }}>
            Self Model
          </p>
          <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.35)', marginTop: 2 }}>
            {memories.length} reflection{memories.length !== 1 ? 's' : ''} · updated {relativeTime(profile.updatedAt)}
          </p>
        </div>
      </div>

      {/* Pulse stats */}
      <div className="px-6 pt-5 pb-5" style={divider}>
        <div className="flex items-center justify-between mb-3.5">
          <h3 className="section-label">Your Pulse</h3>
          <Link
            to="/twin"
            className="flex items-center gap-1 transition-colors duration-150 hover:text-white/55"
            style={{ fontSize: 11, color: 'rgba(255,255,255,0.28)' }}
          >
            Full profile <ArrowRight size={9} />
          </Link>
        </div>
        {memories.length > 0
          ? <PulseStrip memories={memories} />
          : <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.30)' }}>Add reflections to see your pulse.</p>
        }
      </div>

      {/* Insights */}
      <div className="px-6 pt-5 pb-5" style={divider}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="section-label">Insights</h3>
          {dedupedInsights.length > 0 && (
            <Link
              to="/digest"
              className="flex items-center gap-1 transition-colors duration-150 hover:text-white/55"
              style={{ fontSize: 11, color: 'rgba(255,255,255,0.28)' }}
            >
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
        <div className="px-6 py-5" style={divider}>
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

// ─────────────────────────────────────────────────────────────────
// AnalysisSidebar — right column
// ─────────────────────────────────────────────────────────────────

function AnalysisSidebar({
  profile, memoryCount, blindSpots, patterns,
}: {
  profile: TwinProfile; memoryCount: number; blindSpots: BlindSpot[]; patterns: BehaviorPattern[]
}) {
  const topTrait  = getTopTrait(profile)
  const topDriver = profile.motivationDrivers[0] ?? null
  const dedupedSpots = deduplicateBlindSpots(blindSpots)
  const highSeverity = dedupedSpots.filter(b => b.severity >= 0.6).length

  const section  = { borderBottom: '1px solid rgba(255,235,205,0.05)', padding: '20px' }
  const label    = { fontSize: 10, fontWeight: 600, textTransform: 'uppercase' as const, letterSpacing: '0.08em', color: 'rgba(255,255,255,0.28)', marginBottom: 12 }
  const value    = { fontSize: 13, fontWeight: 500, color: 'rgba(255,255,255,0.82)' }
  const desc     = { fontSize: 11, color: 'rgba(255,255,255,0.38)', lineHeight: 1.55, marginTop: 4 }

  return (
    <div className="h-full overflow-y-auto scrollbar-none">

      {/* Primary Drive */}
      <div style={section}>
        <p style={label}>Primary Drive</p>
        {topDriver ? (
          <>
            <p style={value}>{topDriver.label}</p>
            <p style={desc}>{topDriver.description}</p>
            <div className="h-[2px] rounded-full overflow-hidden mt-3" style={{ background: 'rgba(255,255,255,0.07)' }}>
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{ width: `${topDriver.strength * 100}%`, background: '#C47F17' }}
              />
            </div>
          </>
        ) : (
          <p style={{ ...desc, marginTop: 0 }}>Not enough evidence yet</p>
        )}
      </div>

      {/* Dominant Trait */}
      <div style={section}>
        <p style={label}>Dominant Trait</p>
        {topTrait ? (
          <>
            <div className="flex items-baseline justify-between">
              <p style={value}>{topTrait.label}</p>
              <span style={{ fontSize: 11, fontFamily: 'monospace', color: '#C47F17' }}>{fmt(topTrait.trait.value)}</span>
            </div>
            <p style={desc}>{topTrait.trait.evidenceCount} data point{topTrait.trait.evidenceCount !== 1 ? 's' : ''}</p>
          </>
        ) : (
          <p style={{ ...desc, marginTop: 0 }}>Add more reflections to detect traits</p>
        )}
      </div>

      {/* Next milestone */}
      <div style={section}>
        <NextMilestoneChip memoryCount={memoryCount} />
      </div>

      {/* Risk signals */}
      <div style={section}>
        <div className="flex items-center justify-between mb-3">
          <p style={{ ...label, marginBottom: 0 }}>Risk Signals</p>
          {dedupedSpots.length > 0 && (
            <Link
              to="/blindspots"
              className="flex items-center gap-1 transition-colors duration-150 hover:text-white/55"
              style={{ fontSize: 11, color: 'rgba(255,255,255,0.28)' }}
            >
              All <ArrowRight size={9} />
            </Link>
          )}
        </div>
        <div className="mt-3">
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
                <div
                  className="flex items-center gap-2 px-3 py-2 rounded-lg"
                  style={{ background: 'rgba(196,127,23,0.07)', border: '1px solid rgba(196,127,23,0.13)' }}
                >
                  <AlertTriangle size={10} style={{ color: 'rgba(196,127,23,0.65)', flexShrink: 0 }} />
                  <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.42)' }}>
                    {highSeverity} high-severity signal{highSeverity !== 1 ? 's' : ''}
                  </span>
                </div>
              )}
              {dedupedSpots.slice(0, 2).map(spot => (
                <div
                  key={spot.title}
                  className="rounded-xl p-3.5"
                  style={{
                    background: '#1D1A16',
                    border: '1px solid rgba(255,235,205,0.07)',
                    borderLeftWidth: 2,
                    borderLeftColor: '#EF4444',
                  }}
                >
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <p style={{ fontSize: 12, fontWeight: 500, color: 'rgba(255,255,255,0.78)', lineHeight: 1.4 }}>{spot.title}</p>
                    <span style={{ fontSize: 10, fontFamily: 'monospace', color: 'rgba(239,68,68,0.55)', flexShrink: 0 }}>
                      {Math.round(spot.severity * 100)}%
                    </span>
                  </div>
                  <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.32)', lineHeight: 1.5 }}>
                    {spot.description.slice(0, 90)}{spot.description.length > 90 ? '…' : ''}
                  </p>
                  <div className="h-[2px] rounded-full overflow-hidden mt-2.5" style={{ background: 'rgba(255,255,255,0.06)' }}>
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{ width: `${spot.severity * 100}%`, background: 'rgba(239,68,68,0.45)' }}
                    />
                  </div>
                </div>
              ))}
              {dedupedSpots.length > 2 && (
                <Link
                  to="/blindspots"
                  className="block transition-colors duration-150 hover:text-white/50"
                  style={{ fontSize: 11, color: 'rgba(255,255,255,0.25)' }}
                >
                  +{dedupedSpots.length - 2} more
                </Link>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Recurring patterns */}
      <div style={{ padding: '20px 20px 28px' }}>
        <p style={label}>Recurring Patterns</p>
        {patterns.length === 0 ? (
          <p style={{ ...desc, marginTop: 0 }}>Patterns emerge after more data is captured.</p>
        ) : (
          <div className="space-y-4">
            {patterns.slice(0, 3).map((p, i) => (
              <div key={p.id} className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.55)', lineHeight: 1.4, flex: 1 }}>{p.title}</p>
                  <span style={{ fontSize: 10, fontFamily: 'monospace', color: 'rgba(255,255,255,0.25)', flexShrink: 0, marginTop: 1 }}>
                    {p.frequency.toFixed(1)}×/mo
                  </span>
                </div>
                <div className="h-[2px] rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{
                      width: `${Math.min(p.frequency / 5, 1) * 100}%`,
                      background: (['#C47F17', '#38BDF8', '#10B981'] as const)[i % 3],
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────
// Mobile identity card
// ─────────────────────────────────────────────────────────────────

function MobileIdentityCard({ profile, memoryCount }: { profile: TwinProfile; memoryCount: number }) {
  const topTrait = getTopTrait(profile)
  return (
    <div className="px-4 pt-5 pb-4" style={{ borderBottom: '1px solid rgba(255,235,205,0.06)' }}>
      <div className="flex items-center gap-4">
        <ConfidenceRing value={profile.confidence} size={56}>
          <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: '-0.04em', color: 'rgba(255,255,255,0.85)' }}>
            {Math.round(profile.confidence * 100)}%
          </span>
        </ConfidenceRing>
        <div className="flex-1 min-w-0">
          <p style={{ fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,0.75)', letterSpacing: '-0.01em' }}>Self Model</p>
          <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.32)', marginTop: 2 }}>
            {memoryCount === 0 ? 'No reflections yet' : `${memoryCount} reflection${memoryCount === 1 ? '' : 's'}`}
          </p>
          {topTrait && (
            <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.40)', marginTop: 4 }}>
              Top trait: <span style={{ color: 'rgba(255,255,255,0.62)' }}>{topTrait.label}</span>
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────
// Main export
// ─────────────────────────────────────────────────────────────────

export default function Dashboard() {
  const { profile, insights, blindSpots, patterns, isLoading, loadInsights, loadBlindSpots, loadPatterns } = useTwinStore()
  const { memories: allMemories, isLoading: memoriesLoading, loadMemories } = useMemoryStore()
  const memories = allMemories.filter(m => (m as any).source !== 'onboarding')

  useEffect(() => {
    async function init() {
      await loadMemories()
      const { profile: p, recompute: rec } = useTwinStore.getState()
      const { memories: ms } = useMemoryStore.getState()
      const userMs = ms.filter(m => (m as any).source !== 'onboarding')
      if (userMs.length >= 5 && p !== null && p.evidenceCount === 0) {
        await rec()
      }
      await Promise.all([loadInsights(), loadBlindSpots(), loadPatterns()])
    }
    init()
  }, [])

  if (isLoading || memoriesLoading) return <SkeletonDashboard />
  if (memories.length === 0)        return <OnboardingState memoryCount={0} />
  if (!profile)                     return <SkeletonDashboard />

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Desktop: 2-column */}
      <div className="hidden md:flex flex-1 overflow-hidden">
        <div className="flex-1 min-w-0 overflow-hidden" style={{ borderRight: '1px solid rgba(255,235,205,0.05)' }}>
          <InsightsMain insights={insights} memories={memories} profile={profile} />
        </div>
        <div className="w-[272px] flex-shrink-0 overflow-hidden">
          <AnalysisSidebar
            profile={profile}
            memoryCount={memories.length}
            blindSpots={blindSpots}
            patterns={patterns}
          />
        </div>
      </div>

      {/* Mobile: stacked */}
      <div className="md:hidden flex-1 overflow-y-auto scrollbar-none">
        <MobileIdentityCard profile={profile} memoryCount={memories.length} />
        <InsightsMain insights={insights} memories={memories} profile={profile} />
        <AnalysisSidebar profile={profile} memoryCount={memories.length} blindSpots={blindSpots} patterns={patterns} />
      </div>
    </div>
  )
}
