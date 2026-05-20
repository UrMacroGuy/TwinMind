import { useEffect, useState, useRef } from 'react'
import { motion, useInView, AnimatePresence } from 'framer-motion'
import {
  Brain, AlertTriangle, Clock, Plus, ArrowRight, Eye,
  Zap, Lock, ChevronRight, Network, Sparkles, TrendingUp
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import ConfidenceRing from '@components/ui/ConfidenceRing'
import EmptyState from '@components/ui/EmptyState'
import { SkeletonDashboard } from '@components/ui/Skeleton'
import MemoryCard from '@components/memory/MemoryCard'
import { useTwinStore } from '@store/twinStore'
import { useMemoryStore } from '@store/memoryStore'
import { useSettingsStore } from '@store/settingsStore'
import { TRAIT_LABELS } from '../../../../shared/constants'
import type { TwinProfile, TraitScore, Insight, BlindSpot, BehaviorPattern, Memory } from '../../../../shared/types'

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

// ── Dashboard header bar ────────────────────────────────────────────────────

function DashboardHeader({ profile, memoryCount }: { profile: TwinProfile; memoryCount: number }) {
  const confidence = profile.confidence
  const isHigh = confidence > 0.65
  const isMid  = confidence > 0.3

  const dotStyle    = isHigh ? { background: '#34d399', boxShadow: '0 0 6px rgba(52,211,153,0.8)' }
                    : isMid  ? { background: '#fbbf24', boxShadow: '0 0 6px rgba(251,191,36,0.8)' }
                    : { background: 'rgba(255,255,255,0.20)' }
  const pillColor   = isHigh ? 'text-emerald-300/90 bg-emerald-950/60 border-emerald-800/50'
                    : isMid  ? 'text-amber-300/90 bg-amber-950/60 border-amber-800/50'
                    : 'text-white/30 bg-white/[0.03] border-white/[0.06]'

  return (
    <div className="flex items-center gap-4 px-5 h-[44px] border-b border-white/[0.04] bg-[#080808]/80 backdrop-blur-sm flex-shrink-0 relative overflow-hidden">
      {/* Subtle header gradient accent */}
      {isHigh && <div className="pointer-events-none absolute left-0 top-0 bottom-0 w-48 opacity-30" style={{ background: 'linear-gradient(90deg, rgba(52,211,153,0.06) 0%, transparent 100%)' }} />}
      {isMid && !isHigh && <div className="pointer-events-none absolute left-0 top-0 bottom-0 w-48 opacity-30" style={{ background: 'linear-gradient(90deg, rgba(251,191,36,0.06) 0%, transparent 100%)' }} />}

      {/* Status */}
      <div className="flex items-center gap-2 flex-shrink-0">
        <div className="relative">
          <div className="w-1.5 h-1.5 rounded-full" style={dotStyle} />
          {confidence > 0 && (
            <motion.div
              className="absolute inset-0 rounded-full"
              style={dotStyle}
              animate={{ scale: [1, 2.8, 1], opacity: [0.8, 0, 0.8] }}
              transition={{ duration: 2.5, repeat: Infinity }}
            />
          )}
        </div>
        <span className="text-[12px] font-semibold text-white/55">Digital Twin</span>
        <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded-md border ${pillColor}`}>
          {fmt(confidence)}
        </span>
      </div>

      <div className="h-4 w-px bg-white/[0.07]" />

      {/* Stats */}
      <div className="flex items-center gap-5 text-[11px] text-white/22 flex-1">
        <span className="tabular-nums">{memoryCount} {memoryCount === 1 ? 'memory' : 'memories'}</span>
        <span className="tabular-nums">{profile.evidenceCount} evidence</span>
        <span>Updated {relativeTime(profile.updatedAt)}</span>
      </div>

      {/* Quick action hint */}
      <motion.div
        className="flex items-center gap-1.5 flex-shrink-0"
        animate={{ opacity: [0.5, 0.8, 0.5] }}
        transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
      >
        <kbd className="px-1.5 py-0.5 text-[10px] text-white/20 bg-white/[0.04] rounded border border-white/[0.07] font-mono">⌘K</kbd>
        <span className="text-[10px] text-white/18">quick actions</span>
      </motion.div>
    </div>
  )
}

// ── Left: Identity Panel ────────────────────────────────────────────────────

const MILESTONES_ORDERED = [
  { at: 5,  label: 'Personality Traits',  icon: Brain,   color: 'text-violet-400', bg: 'bg-violet-950/40', path: '/twin',       barGlow: 'rgba(139,92,246,0.8)',  barGrad: 'linear-gradient(90deg, rgba(139,92,246,0.5) 0%, rgba(167,139,250,0.9) 100%)' },
  { at: 10, label: 'Blind Spot Detection', icon: Eye,     color: 'text-red-400',    bg: 'bg-red-950/40',    path: '/blindspots', barGlow: 'rgba(248,113,113,0.8)', barGrad: 'linear-gradient(90deg, rgba(239,68,68,0.5) 0%, rgba(248,113,113,0.9) 100%)' },
  { at: 15, label: 'Future Simulator',    icon: Zap,     color: 'text-cyan-400',   bg: 'bg-cyan-950/40',   path: '/future',     barGlow: 'rgba(34,211,238,0.8)',  barGrad: 'linear-gradient(90deg, rgba(6,182,212,0.5) 0%, rgba(34,211,238,0.9) 100%)' },
  { at: 10, label: 'Knowledge Graph',     icon: Network, color: 'text-amber-400',  bg: 'bg-amber-950/40',  path: '/graph',      barGlow: 'rgba(251,191,36,0.8)',  barGrad: 'linear-gradient(90deg, rgba(217,119,6,0.5) 0%, rgba(251,191,36,0.9) 100%)' },
]

function NextMilestoneChip({ memoryCount }: { memoryCount: number }) {
  const next = MILESTONES_ORDERED.find(m => memoryCount < m.at)
  if (!next) return null

  const remaining = next.at - memoryCount
  const pct = (memoryCount / next.at) * 100
  const Icon = next.icon

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="mx-4 mb-4 px-3.5 py-3 rounded-xl border border-white/[0.05] bg-white/[0.02] relative overflow-hidden"
    >
      <div className="pointer-events-none absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/[0.05] to-transparent" />
      <div className="flex items-center gap-2.5 mb-2">
        <div className={`p-1 rounded-md ${next.bg} flex-shrink-0`}>
          <Icon size={10} className={next.color} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[11px] text-white/40 font-medium truncate">Next: {next.label}</p>
          <p className="text-[10px] text-white/20">{remaining} more {remaining === 1 ? 'memory' : 'memories'}</p>
        </div>
      </div>
      <div className="h-[2px] rounded-full bg-white/[0.05] overflow-hidden">
        <motion.div
          className="h-full rounded-full"
          style={{ background: next.barGrad }}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: 0.6 }}
        />
      </div>
    </motion.div>
  )
}

function IdentityPanel({ profile, memoryCount }: { profile: TwinProfile; memoryCount: number }) {
  const topTrait  = getTopTrait(profile)
  const topDriver = profile.motivationDrivers[0] ?? null
  const settings  = useSettingsStore()
  const confidence   = profile.confidence
  const growthScore  = profile.growthScore
  const animatedGrowth   = useCountUp(growthScore, 900, 350)
  const animatedEvidence = useCountUp(profile.evidenceCount, 700, 250)
  const ref   = useRef(null)
  const inView = useInView(ref, { once: true })

  return (
    <div ref={ref} className="h-full overflow-y-auto scrollbar-none">

      {/* Confidence ring */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={inView ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="flex flex-col items-center px-5 pt-6 pb-5 panel-section"
      >
        <ConfidenceRing value={confidence} size={110}>
          <span className="text-lg font-mono font-semibold text-text-primary leading-none">{fmt(confidence)}</span>
          <span className="text-xs text-text-muted mt-0.5">confident</span>
        </ConfidenceRing>

        <h2 className="text-sm font-semibold text-text-primary mt-4">Digital Twin</h2>
        <p className="text-xs text-text-muted mt-1">
          {memoryCount === 0
            ? 'No memories analyzed yet'
            : `${memoryCount} memor${memoryCount === 1 ? 'y' : 'ies'} · updated ${new Date(profile.updatedAt).toLocaleDateString()}`}
        </p>

        {confidence < 0.3 && profile.evidenceCount > 0 && (
          <p className="text-xs text-text-dim mt-2 text-center text-balance leading-relaxed">
            Confidence grows with more memories. {animatedEvidence} analyzed so far.
          </p>
        )}
      </motion.div>

      {/* Growth score */}
      {settings.showGrowthScore && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.4, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="px-4 py-4 panel-section space-y-3"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <TrendingUp size={10} className="text-emerald-400/60" />
              <span className="text-xs text-text-muted font-medium">Growth Score</span>
            </div>
            <span className="text-xs font-mono text-text-dim">/100</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span
              className="text-3xl font-mono font-semibold tabular-nums"
              style={{ background: 'linear-gradient(135deg, #6ee7b7 0%, #34d399 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}
            >
              {animatedGrowth}
            </span>
            <span className="text-xs text-text-muted">points</span>
          </div>
          <div className="h-0.5 rounded-full bg-white/5 overflow-hidden">
            <motion.div
              className="h-full rounded-full"
              style={{ background: 'linear-gradient(90deg, rgba(52,211,153,0.6) 0%, rgba(110,231,183,0.9) 100%)' }}
              initial={{ width: 0 }}
              animate={{ width: `${growthScore}%` }}
              transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1], delay: 0.4 }}
            />
          </div>
          <p className="text-xs text-text-muted leading-relaxed">
            Derived from completion rate, consistency, reflection depth, and volume.
          </p>
        </motion.div>
      )}

      {/* Primary motivation */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={inView ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.4, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
        className="px-4 py-4 panel-section"
      >
        {topDriver ? (
          <>
            <p className="text-xs text-text-muted font-medium mb-2.5">Primary Drive</p>
            <p className="text-sm text-text-primary font-medium">{topDriver.label}</p>
            <p className="text-xs text-text-muted mt-1 leading-relaxed">{topDriver.description}</p>
            <div className="mt-3 flex items-center gap-2">
              <div className="flex-1 h-px bg-white/5 rounded-full overflow-hidden">
                <motion.div
                  className="h-full rounded-full"
                  style={{ background: 'linear-gradient(90deg, rgba(139,92,246,0.6) 0%, rgba(167,139,250,0.9) 100%)' }}
                  initial={{ width: 0 }}
                  animate={{ width: `${topDriver.strength * 100}%` }}
                  transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: 0.5 }}
                />
              </div>
              <span className="text-xs font-mono text-text-dim flex-shrink-0">{topDriver.evidenceIds.length} signals</span>
            </div>
          </>
        ) : (
          <>
            <p className="text-xs text-text-muted font-medium mb-1">Primary Drive</p>
            <p className="text-xs text-text-dim">Not enough evidence yet</p>
          </>
        )}
      </motion.div>

      {/* Dominant trait */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={inView ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.4, delay: 0.19, ease: [0.16, 1, 0.3, 1] }}
        className="px-4 py-4 panel-section"
      >
        {topTrait ? (
          <>
            <p className="text-xs text-text-muted font-medium mb-2.5">Dominant Trait</p>
            <div className="flex items-baseline justify-between mb-1">
              <p className="text-sm text-text-primary font-medium">{topTrait.label}</p>
              <span className="text-xs font-mono text-text-muted">{fmt(topTrait.trait.confidence)} conf</span>
            </div>
            <p className="text-xs text-text-muted">{topTrait.trait.evidenceCount} data point{topTrait.trait.evidenceCount !== 1 ? 's' : ''}</p>
          </>
        ) : (
          <>
            <p className="text-xs text-text-muted font-medium mb-1">Dominant Trait</p>
            <p className="text-xs text-text-dim">Add more memories to detect traits</p>
          </>
        )}
      </motion.div>

      {/* Blind spots count */}
      {profile.blindSpots.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.4, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
          className="px-4 py-4 panel-section"
        >
          <Link to="/blindspots" className="group flex items-center justify-between">
            <div>
              <p className="text-xs text-text-muted font-medium mb-0.5">Active Blind Spots</p>
              <motion.p
                className="text-2xl font-mono font-semibold text-yellow-400/80"
                animate={{ scale: [1, 1.04, 1] }}
                transition={{ duration: 2.5, repeat: Infinity, delay: 1.5 }}
              >
                {profile.blindSpots.length}
              </motion.p>
            </div>
            <motion.div
              className="text-text-dim group-hover:text-text-muted transition-colors"
              whileHover={{ x: 3 }}
              transition={{ duration: 0.15 }}
            >
              <ArrowRight size={13} />
            </motion.div>
          </Link>
        </motion.div>
      )}

      {/* Next milestone progress chip */}
      <NextMilestoneChip memoryCount={memoryCount} />
    </div>
  )
}

// ── Center: Intelligence Feed ───────────────────────────────────────────────

const INSIGHT_ACCENTS: Record<string, { border: string; badge: string; dot: string; glow: string; dotGlow: string }> = {
  strength:   { border: 'border-l-violet-500/60',  badge: 'text-violet-300',  dot: 'bg-violet-400', glow: '139,92,246',   dotGlow: 'rgba(167,139,250,0.8)' },
  pattern:    { border: 'border-l-blue-500/60',    badge: 'text-blue-300',    dot: 'bg-blue-400',   glow: '59,130,246',   dotGlow: 'rgba(96,165,250,0.8)'  },
  risk:       { border: 'border-l-yellow-500/60',  badge: 'text-yellow-300',  dot: 'bg-yellow-400', glow: '234,179,8',    dotGlow: 'rgba(250,204,21,0.8)'  },
  growth:     { border: 'border-l-emerald-500/60', badge: 'text-emerald-300', dot: 'bg-emerald-400',glow: '16,185,129',   dotGlow: 'rgba(52,211,153,0.8)'  },
  prediction: { border: 'border-l-cyan-500/60',    badge: 'text-cyan-300',    dot: 'bg-cyan-400',   glow: '6,182,212',    dotGlow: 'rgba(34,211,238,0.8)'  },
}

function BuildingInsightsCard({ evidenceCount }: { evidenceCount: number }) {
  const threshold = 5
  const pct       = Math.min((evidenceCount / threshold) * 100, 100)
  const remaining = Math.max(threshold - evidenceCount, 0)
  const navigate  = useNavigate()

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="rounded-xl border border-white/[0.05] bg-white/[0.02] p-5 relative overflow-hidden"
    >
      <div className="pointer-events-none absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-violet-400/[0.12] to-transparent" />
      <div className="pointer-events-none absolute -top-8 -right-8 w-24 h-24 rounded-full opacity-20"
        style={{ background: 'radial-gradient(circle, rgba(167,139,250,0.15) 0%, transparent 70%)' }}
      />

      <div className="flex items-start gap-3 mb-4">
        <div className="p-2 rounded-lg bg-violet-950/40 border border-violet-900/30 flex-shrink-0">
          <Brain size={13} className="text-violet-400" />
        </div>
        <div>
          <p className="text-[13px] font-medium text-white/72">Building your first insight</p>
          <p className="text-[11px] text-white/30 mt-0.5">
            {remaining > 0
              ? `${remaining} more memor${remaining !== 1 ? 'ies' : 'y'} until personality traits appear`
              : 'Processing your memories now…'}
          </p>
        </div>
      </div>

      <div className="mb-4">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[10px] text-white/25">{evidenceCount} / {threshold} analyzed</span>
          <span className="text-[10px] font-mono text-white/30">{Math.round(pct)}%</span>
        </div>
        <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-violet-500/50 to-violet-400/40"
            initial={{ width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
          />
        </div>
      </div>

      <motion.button
        onClick={() => navigate('/memories')}
        whileHover={{ scale: 1.01, y: -0.5 }}
        whileTap={{ scale: 0.98 }}
        className="flex items-center gap-1.5 text-[11px] text-white/35 hover:text-white/60 transition-colors"
      >
        <Plus size={11} />
        Add a memory
        <ChevronRight size={10} />
      </motion.button>
    </motion.div>
  )
}

function IntelligencePanel({
  insights,
  recentMemories,
  profile
}: {
  insights: Insight[]
  recentMemories: Memory[]
  profile: TwinProfile
}) {
  const navigate = useNavigate()

  return (
    <div className="h-full overflow-y-auto scrollbar-none">

      {/* Insights */}
      <div className="px-5 pt-5 pb-4 panel-section">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <h3 className="text-xs font-semibold text-text-muted uppercase tracking-wider">Twin Intelligence</h3>
            {insights.length > 0 && (
              <span className="text-[9px] font-mono px-1.5 py-0.5 rounded-full bg-white/[0.06] text-white/28 border border-white/[0.07]">
                {insights.length}
              </span>
            )}
          </div>
          <Link to="/twin" className="text-xs text-text-dim hover:text-text-muted transition-colors flex items-center gap-1 group">
            Full profile
            <motion.span whileHover={{ x: 2 }} transition={{ duration: 0.12 }}>
              <ArrowRight size={10} />
            </motion.span>
          </Link>
        </div>

        {insights.length === 0 ? (
          <BuildingInsightsCard evidenceCount={profile.evidenceCount} />
        ) : (
          <div className="space-y-2.5">
            {insights.map((insight, i) => {
              const accent = INSIGHT_ACCENTS[insight.type] ?? INSIGHT_ACCENTS['pattern']
              return (
                <motion.div
                  key={insight.id}
                  initial={{ opacity: 0, y: 10, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.35, delay: i * 0.07, ease: [0.16, 1, 0.3, 1] }}
                  whileHover={{ y: -2, scale: 1.005 }}
                  className={`rounded-xl border border-border-primary border-l-2 ${accent.border} bg-bg-card p-4
                    hover:border-border-secondary transition-all duration-200 cursor-default relative overflow-hidden group`}
                >
                  {/* Colored ambient glow — always present, intensifies on hover */}
                  <div
                    className="absolute -top-6 -left-6 w-20 h-20 rounded-full opacity-10 group-hover:opacity-25 transition-opacity duration-400 pointer-events-none"
                    style={{ background: `radial-gradient(circle, rgba(${accent.glow},0.6) 0%, transparent 70%)` }}
                  />
                  <div className="pointer-events-none absolute top-0 left-0 right-0 h-px opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                    style={{ background: `linear-gradient(90deg, rgba(${accent.glow},0.25) 0%, transparent 60%)` }}
                  />

                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="flex items-start gap-2 flex-1 min-w-0">
                      <div
                        className={`w-1.5 h-1.5 rounded-full ${accent.dot} mt-1.5 flex-shrink-0`}
                        style={{ boxShadow: `0 0 5px ${accent.dotGlow}` }}
                      />
                      <p className="text-sm font-medium text-text-primary leading-snug">{insight.title}</p>
                    </div>
                    <span className={`text-[10px] font-mono flex-shrink-0 font-semibold ${accent.badge}`}>
                      {fmt(insight.confidence)}
                    </span>
                  </div>

                  <p className="text-xs text-text-secondary leading-relaxed pl-3.5">{insight.body}</p>

                  {insight.evidenceIds.length > 0 && (
                    <div className="evidence-trail pl-3.5">
                      <p className="text-xs text-text-dim">
                        {insight.evidenceIds.length} memor{insight.evidenceIds.length === 1 ? 'y' : 'ies'} · <span className="capitalize">{insight.type}</span>
                      </p>
                    </div>
                  )}
                </motion.div>
              )
            })}
          </div>
        )}
      </div>

      {/* Recent activity */}
      <div className="px-5 pt-4 pb-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <h3 className="text-xs font-semibold text-text-muted uppercase tracking-wider">Recent Activity</h3>
            {recentMemories.length > 0 && (
              <span className="text-[9px] font-mono px-1.5 py-0.5 rounded-full bg-white/[0.06] text-white/28 border border-white/[0.07]">
                {recentMemories.length}
              </span>
            )}
          </div>
          <Link to="/memories" className="text-xs text-text-dim hover:text-text-muted transition-colors flex items-center gap-1">
            All memories
            <motion.span whileHover={{ x: 2 }} transition={{ duration: 0.12 }}>
              <ArrowRight size={10} />
            </motion.span>
          </Link>
        </div>

        {recentMemories.length === 0 ? (
          <EmptyState
            compact
            icon={<Clock size={20} />}
            title="No memories captured"
            description="Start logging journal entries, goals, habits, or decisions."
          />
        ) : (
          <div className="space-y-2">
            {recentMemories.slice(0, 5).map((m, i) => (
              <MemoryCard key={m.id} memory={m} compact index={i} />
            ))}
          </div>
        )}

        {/* Add memory CTA */}
        {recentMemories.length < 10 && (
          <motion.button
            onClick={() => navigate('/memories')}
            whileHover={{ y: -1, scale: 1.005 }}
            whileTap={{ scale: 0.98 }}
            className="mt-4 w-full flex items-center justify-center gap-2 py-2.5 rounded-xl
              border border-dashed border-white/[0.07] text-[11px] text-white/22
              hover:text-white/45 hover:border-white/[0.12] transition-all duration-200 group"
          >
            <Plus size={11} className="group-hover:scale-110 transition-transform" />
            Add a memory
          </motion.button>
        )}
      </div>
    </div>
  )
}

const PATTERN_GRADIENTS = [
  'linear-gradient(90deg, rgba(139,92,246,0.5) 0%, rgba(167,139,250,0.85) 100%)',
  'linear-gradient(90deg, rgba(56,189,248,0.5) 0%, rgba(125,211,252,0.85) 100%)',
  'linear-gradient(90deg, rgba(52,211,153,0.5) 0%, rgba(110,231,183,0.85) 100%)',
  'linear-gradient(90deg, rgba(251,191,36,0.5) 0%, rgba(252,211,77,0.85)  100%)',
]

// ── Right: Risk Panel ──────────────────────────────────────────────────────

function RiskPanel({
  profile,
  blindSpots,
  patterns
}: {
  profile: TwinProfile
  blindSpots: BlindSpot[]
  patterns: BehaviorPattern[]
}) {
  const topBlindSpot = blindSpots[0] ?? null
  const highSeverity = blindSpots.filter(b => b.severity >= 0.6).length
  const hasRisk      = blindSpots.length > 0
  const ref   = useRef(null)
  const inView = useInView(ref, { once: true })

  return (
    <div ref={ref} className="h-full overflow-y-auto scrollbar-none">

      {/* Risk header */}
      <motion.div
        initial={{ opacity: 0, x: 10 }}
        animate={inView ? { opacity: 1, x: 0 } : {}}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className="px-4 pt-5 pb-4 panel-section relative"
      >
        {/* Subtle amber glow when high-severity risks present */}
        {highSeverity > 0 && (
          <div className="pointer-events-none absolute -top-4 -right-4 w-20 h-20 rounded-full opacity-25"
            style={{ background: 'radial-gradient(circle, rgba(251,191,36,0.2) 0%, transparent 70%)' }}
          />
        )}

        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <h3 className="text-xs font-semibold text-text-muted uppercase tracking-wider">Risk Signals</h3>
            {hasRisk && (
              <AnimatePresence>
                <motion.span
                  animate={{ opacity: [0.7, 1, 0.7] }}
                  transition={{ duration: 2, repeat: Infinity }}
                  className="text-[9px] font-mono px-1.5 py-0.5 rounded-full bg-yellow-950/50 text-yellow-400/70 border border-yellow-900/35"
                >
                  {blindSpots.length}
                </motion.span>
              </AnimatePresence>
            )}
          </div>
          <Link to="/blindspots" className="text-xs text-text-dim hover:text-text-muted transition-colors flex items-center gap-1">
            All <ArrowRight size={10} />
          </Link>
        </div>

        {blindSpots.length === 0 ? (
          <EmptyState
            compact
            icon={<Eye size={18} />}
            title="No risks detected"
            description="Risk signals emerge from contradictions, abandoned projects, and repeated patterns."
          />
        ) : (
          <div className="space-y-3">
            {highSeverity > 0 && (
              <motion.div
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-yellow-950/20 border border-yellow-900/25"
                animate={{ opacity: [0.8, 1, 0.8] }}
                transition={{ duration: 2.5, repeat: Infinity }}
              >
                <AlertTriangle size={10} className="text-yellow-400/70 flex-shrink-0" />
                <span className="text-[10px] text-yellow-400/65">
                  {highSeverity} high-severity signal{highSeverity !== 1 ? 's' : ''}
                </span>
              </motion.div>
            )}

            {topBlindSpot && (
              <motion.div
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                whileHover={{ scale: 1.01 }}
                className="rounded-xl border border-l-2 border-yellow-900/30 border-l-yellow-500/40 bg-bg-card p-3.5
                  hover:border-border-secondary transition-all duration-200 relative overflow-hidden"
              >
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <p className="text-xs font-medium text-text-primary leading-snug">{topBlindSpot.title}</p>
                  <span className="text-[10px] font-mono text-yellow-400/70 flex-shrink-0">
                    {Math.round(topBlindSpot.severity * 100)}%
                  </span>
                </div>
                <p className="text-xs text-text-muted leading-relaxed line-clamp-3">{topBlindSpot.description}</p>
                <div className="mt-2.5 h-[2px] rounded-full bg-white/5 overflow-hidden">
                  <motion.div
                    className="h-full bg-yellow-400/40 rounded-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${topBlindSpot.severity * 100}%` }}
                    transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: 0.3 }}
                  />
                </div>
                {topBlindSpot.evidenceIds.length > 0 && (
                  <div className="evidence-trail mt-2">
                    <p className="text-xs text-text-dim">{topBlindSpot.evidenceIds.length} evidence point{topBlindSpot.evidenceIds.length !== 1 ? 's' : ''}</p>
                  </div>
                )}
              </motion.div>
            )}

            {blindSpots.length > 1 && (
              <Link to="/blindspots" className="text-xs text-text-dim hover:text-text-muted transition-colors block">
                +{blindSpots.length - 1} more blind spot{blindSpots.length - 1 !== 1 ? 's' : ''}
              </Link>
            )}
          </div>
        )}
      </motion.div>

      {/* Patterns */}
      <motion.div
        initial={{ opacity: 0, x: 10 }}
        animate={inView ? { opacity: 1, x: 0 } : {}}
        transition={{ duration: 0.4, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
        className="px-4 pt-4 pb-4 panel-section"
      >
        <h3 className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-3">Recurring Patterns</h3>

        {patterns.length === 0 ? (
          <p className="text-xs text-text-dim">Patterns emerge after more data is captured.</p>
        ) : (
          <div className="space-y-3">
            {patterns.slice(0, 4).map((p, i) => (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 + i * 0.07, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-1.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs text-text-secondary leading-snug flex-1 min-w-0 line-clamp-2">{p.title}</p>
                  <span className="text-[10px] font-mono text-text-dim flex-shrink-0 mt-0.5">{p.frequency.toFixed(1)}×/mo</span>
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

      {/* Decision quality */}
      <motion.div
        initial={{ opacity: 0, x: 10 }}
        animate={inView ? { opacity: 1, x: 0 } : {}}
        transition={{ duration: 0.4, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
        className="px-4 pt-4 pb-5"
      >
        <h3 className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-3">Decision Quality</h3>
        {profile.evidenceCount < 5 ? (
          <p className="text-xs text-text-dim">Not enough evidence collected.</p>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs text-text-muted">Overall confidence</span>
              <span className="text-xs font-mono text-text-secondary">{fmt(profile.confidence)}</span>
            </div>
            <div className="h-0.5 rounded-full bg-white/5 overflow-hidden">
              <motion.div
                className="h-full bg-white/30 rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${profile.confidence * 100}%` }}
                transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: 0.5 }}
              />
            </div>
            <p className="text-xs text-text-dim">Computed from {profile.evidenceCount} memories.</p>
          </div>
        )}
      </motion.div>
    </div>
  )
}

// ── Milestone unlock row ────────────────────────────────────────────────────

const MILESTONES = [
  { at: 5,  label: 'Personality Traits',  sub: '8 dimensions from your writing', icon: Brain,   color: 'text-violet-400', bg: 'bg-violet-950/40', path: '/twin' },
  { at: 10, label: 'Blind Spot Detection', sub: 'Patterns backed by exact quotes', icon: Eye,     color: 'text-red-400',    bg: 'bg-red-950/40',    path: '/blindspots' },
  { at: 15, label: 'Future Simulator',    sub: 'Probability-weighted scenarios',  icon: Zap,     color: 'text-cyan-400',   bg: 'bg-cyan-950/40',   path: '/future' },
  { at: 10, label: 'Knowledge Graph',     sub: 'Your goals as a living map',      icon: Network, color: 'text-amber-400',  bg: 'bg-amber-950/40',  path: '/graph' },
]

// ── Onboarding empty state ─────────────────────────────────────────────────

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
          {/* Brain orb */}
          <div className="flex justify-center mb-8">
            <div className="relative w-28 h-28">
              {/* Outer violet ambient glow */}
              <div className="absolute -inset-6 rounded-full opacity-30 pointer-events-none"
                style={{ background: 'radial-gradient(circle, rgba(139,92,246,0.25) 0%, rgba(56,189,248,0.10) 50%, transparent 70%)' }}
              />
              <motion.div
                className="absolute -inset-3 rounded-full"
                style={{ border: '1px dashed rgba(139,92,246,0.12)' }}
                animate={{ rotate: 360 }}
                transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
              />
              {[0, 1, 2, 3].map(i => (
                <motion.div key={i} className="absolute rounded-full"
                  style={{
                    inset: `${i * 10}px`,
                    border: `1px solid rgba(${i === 0 ? '139,92,246' : i === 1 ? '99,102,241' : '56,189,248'},${0.12 - i * 0.02})`
                  }}
                  animate={{ opacity: [0.3, 0.8, 0.3], scale: [1, 1.025, 1] }}
                  transition={{ duration: 3.5, repeat: Infinity, delay: i * 0.6, ease: 'easeInOut' }}
                />
              ))}
              {/* Orbital particles — colored */}
              {[
                { color: 'rgba(167,139,250,0.7)', r: 48 },
                { color: 'rgba(56,189,248,0.6)',  r: 44 },
                { color: 'rgba(52,211,153,0.5)',  r: 40 },
              ].map(({ color, r }, i) => {
                const base = (i * 2.1 * Math.PI) / 3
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
                  <Brain size={26} style={{ color: 'rgba(167,139,250,0.5)' }} />
                </motion.div>
              </div>
            </div>
          </div>

          <motion.h2 initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
            className="text-xl font-semibold text-text-primary mb-2 text-center">
            Your twin is waiting
          </motion.h2>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.22 }}
            className="text-sm text-text-muted leading-relaxed mb-8 text-center max-w-md mx-auto">
            TwinMind learns from what you write. Add memories and your digital twin emerges — no data invented.
          </motion.p>

          {/* Milestone grid */}
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.28 }} className="mb-8">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/18 mb-4 text-center">What unlocks as you write</p>
            <div className="grid grid-cols-2 gap-2.5">
              {MILESTONES.map((m, i) => {
                const Icon    = m.icon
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
                        ? 'border-white/[0.08] bg-white/[0.03] cursor-pointer hover:bg-white/[0.05] hover:border-white/[0.12]'
                        : 'border-white/[0.04] bg-white/[0.01] cursor-default'
                    }`}
                  >
                    {unlocked && (
                      <div className="pointer-events-none absolute -top-4 -right-4 w-16 h-16 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                        style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.04) 0%, transparent 70%)' }}
                      />
                    )}
                    <div className={`p-1.5 rounded-lg ${unlocked ? m.bg : 'bg-white/[0.04]'} flex-shrink-0`}>
                      <Icon size={11} className={unlocked ? m.color : 'text-white/18'} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <p className={`text-[12px] font-medium ${unlocked ? 'text-white/68' : 'text-white/30'}`}>{m.label}</p>
                        {!unlocked && <Lock size={9} className="text-white/15 flex-shrink-0" />}
                      </div>
                      <p className={`text-[10px] leading-snug ${unlocked ? 'text-white/30' : 'text-white/18'}`}>
                        {unlocked ? m.sub : `Unlocks at ${m.at} memories`}
                      </p>
                    </div>
                  </motion.div>
                )
              })}
            </div>
          </motion.div>

          {/* Quick add buttons */}
          <div className="space-y-2">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/18 mb-3 text-center">Start with one of these</p>
            <div className="grid grid-cols-2 gap-2">
              {[
                { icon: '◈', label: 'Add a journal entry',  sub: 'What happened today?' },
                { icon: '◎', label: 'Log a goal',           sub: 'What are you working toward?' },
                { icon: '⟡', label: 'Record a decision',    sub: 'A choice you made and why' },
                { icon: '◇', label: 'Capture a reflection', sub: 'What did you learn recently?' }
              ].map((item, i) => (
                <motion.button
                  key={item.label}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.45 + i * 0.06, ease: [0.16, 1, 0.3, 1] }}
                  whileHover={{ y: -1.5, scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => navigate('/memories')}
                  className="group text-left flex items-start gap-2.5 px-3.5 py-3 rounded-xl border border-border-primary bg-bg-card hover:bg-bg-hover hover:border-border-accent transition-all duration-200 cursor-pointer relative overflow-hidden"
                >
                  <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
                    style={{ background: 'radial-gradient(circle at left center, rgba(255,255,255,0.03) 0%, transparent 60%)' }}
                  />
                  <span className="text-sm text-text-dim mt-0.5 flex-shrink-0 group-hover:text-text-muted transition-colors">{item.icon}</span>
                  <div>
                    <p className="text-[12px] text-text-secondary group-hover:text-text-primary transition-colors font-medium leading-snug">{item.label}</p>
                    <p className="text-[10px] text-text-muted mt-0.5 leading-snug">{item.sub}</p>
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

// ── Main Dashboard ──────────────────────────────────────────────────────────

export default function Dashboard() {
  const { profile, insights, blindSpots, patterns, isLoading, loadInsights, loadBlindSpots, loadPatterns } = useTwinStore()
  const { memories, loadMemories } = useMemoryStore()

  useEffect(() => {
    loadMemories({ limit: 100 })
    loadInsights()
    loadBlindSpots()
    loadPatterns()
  }, [])

  if (isLoading || !profile) return <SkeletonDashboard />

  if (profile.evidenceCount === 0 && memories.length === 0) {
    return <OnboardingState memoryCount={memories.length} />
  }

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Thin header bar */}
      <DashboardHeader profile={profile} memoryCount={memories.length} />

      {/* Three-column main content */}
      <div className="flex-1 grid grid-cols-[300px_1fr_260px] divide-x divide-border-primary overflow-hidden">
        <IdentityPanel profile={profile} memoryCount={memories.length} />
        <IntelligencePanel insights={insights} recentMemories={memories} profile={profile} />
        <RiskPanel profile={profile} blindSpots={blindSpots} patterns={patterns} />
      </div>
    </div>
  )
}
