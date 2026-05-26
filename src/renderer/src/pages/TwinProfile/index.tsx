import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { User, RefreshCw, ChevronDown, Brain, Zap, TrendingUp, Shield } from 'lucide-react'
import PersonalityRadar from '@components/twin/PersonalityRadar'
import ConfidenceRing from '@components/ui/ConfidenceRing'
import EmptyState from '@components/ui/EmptyState'
import { Skeleton } from '@components/ui/Skeleton'
import { useTwinStore } from '@store/twinStore'
import { TRAIT_LABELS, TRAIT_DESCRIPTIONS } from '../../../../shared/constants'
import type { PersonalityTraits } from '../../../../shared/types'

// ── Trait gradient palette ─────────────────────────────────────────────────────

const TRAIT_PALETTE = [
  { bar: 'from-amber-500/50 to-amber-400/80',    dot: 'bg-amber-400',   glow: 'rgba(251,191,36,0.45)'  },
  { bar: 'from-emerald-500/50 to-emerald-400/80',dot: 'bg-emerald-400', glow: 'rgba(52,211,153,0.45)'  },
  { bar: 'from-sky-500/50 to-sky-400/80',        dot: 'bg-sky-400',     glow: 'rgba(56,189,248,0.45)'  },
  { bar: 'from-rose-500/50 to-rose-400/80',      dot: 'bg-rose-400',    glow: 'rgba(251,113,133,0.45)' },
  { bar: 'from-cyan-500/50 to-cyan-400/80',      dot: 'bg-cyan-400',    glow: 'rgba(34,211,238,0.45)'  },
  { bar: 'from-orange-500/50 to-orange-400/80',  dot: 'bg-orange-400',  glow: 'rgba(251,146,60,0.45)'  },
  { bar: 'from-violet-500/50 to-violet-400/80',  dot: 'bg-violet-400',  glow: 'rgba(167,139,250,0.45)' },
  { bar: 'from-indigo-500/50 to-indigo-400/80',  dot: 'bg-indigo-400',  glow: 'rgba(129,140,248,0.45)' },
]

// ── TraitCard ─────────────────────────────────────────────────────────────────

function TraitCard({
  traitKey,
  trait,
  index
}: {
  traitKey: string
  trait: { value: number; confidence: number; evidenceCount: number; lastUpdated: number }
  index: number
}) {
  const label                 = TRAIT_LABELS[traitKey] ?? traitKey
  const [lowLabel, highLabel] = TRAIT_DESCRIPTIONS[traitKey] ?? ['Low', 'High']
  const valuePct              = Math.round(trait.value * 100)
  const palette               = TRAIT_PALETTE[index % TRAIT_PALETTE.length]

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: 0.04 + index * 0.04, ease: [0.16, 1, 0.3, 1] }}
      className="group rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3.5 hover:bg-white/[0.04] hover:border-white/[0.09] transition-all duration-200"
    >
      <div className="flex items-center justify-between mb-2.5">
        <div className="flex items-center gap-2">
          <div
            className={`w-1.5 h-1.5 rounded-full ${palette.dot} flex-shrink-0`}
            style={{ boxShadow: `0 0 4px ${palette.glow}` }}
          />
          <span className="text-[12.5px] text-white/72 font-medium">{label}</span>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          {trait.confidence < 0.3 && (
            <span className="text-[9px] text-white/22 italic bg-white/[0.04] px-1.5 py-0.5 rounded">low data</span>
          )}
          <span className="text-[12px] font-mono font-semibold text-white/55">{valuePct}%</span>
        </div>
      </div>

      <div className="h-1.5 bg-white/[0.05] rounded-full overflow-hidden mb-2">
        <motion.div
          className={`h-full rounded-full bg-gradient-to-r ${palette.bar}`}
          initial={{ width: 0 }}
          animate={{ width: `${valuePct}%` }}
          transition={{ duration: 0.75, delay: 0.06 + index * 0.04 + 0.15, ease: [0.16, 1, 0.3, 1] }}
        />
      </div>

      <div className="flex items-center justify-between">
        <span className="text-[9.5px] text-white/18">{lowLabel}</span>
        <span className="text-[9.5px] text-white/15">{trait.evidenceCount} pt{trait.evidenceCount !== 1 ? 's' : ''}</span>
        <span className="text-[9.5px] text-white/18">{highLabel}</span>
      </div>
    </motion.div>
  )
}

// ── Skeleton ──────────────────────────────────────────────────────────────────

function SkeletonProfile() {
  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto">
      <Skeleton height={140} />
      <div className="grid grid-cols-2 gap-6">
        <Skeleton height={300} />
        <div className="grid grid-cols-2 gap-3">
          {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} height={72} />)}
        </div>
      </div>
    </div>
  )
}

// ── Stat chip ─────────────────────────────────────────────────────────────────

function StatChip({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: string; color: string }) {
  return (
    <div className="flex flex-col items-center gap-1 px-4 py-3 rounded-xl bg-white/[0.025] border border-white/[0.05]">
      <div className={`${color} mb-0.5`}>{icon}</div>
      <p className={`text-[16px] font-bold tabular-nums ${color}`} style={{ letterSpacing: '-0.03em' }}>{value}</p>
      <p className="text-[9.5px] text-white/25 uppercase tracking-wider">{label}</p>
    </div>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function TwinProfile() {
  const { profile, loadProfile, isLoading, isRecomputing, recompute } = useTwinStore()
  const [patternsExpanded, setPatternsExpanded] = useState(false)

  useEffect(() => { loadProfile() }, [])

  if (isLoading && !profile) return <SkeletonProfile />

  if (!profile || profile.evidenceCount === 0) {
    return (
      <div className="h-full flex items-center justify-center">
        <EmptyState
          icon={<User size={36} />}
          title="Profile not built yet"
          description="Add reflections — journal entries, goals, decisions — and Orivane will build a psychological profile grounded in real evidence."
          actions={[{ label: 'Add your first reflection', description: 'Journal entry, goal, or decision to get started' }]}
        />
      </div>
    )
  }

  const hasTraitData = profile.evidenceCount >= 5
  const traits       = profile.personalityTraits
  const traitKeys    = Object.keys(traits) as Array<keyof PersonalityTraits>
  const confidence   = profile.confidence
  const updatedDate  = new Date(profile.updatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

  // Top driver
  const topDriver = profile.motivationDrivers[0] ?? null

  return (
    <div className="h-full overflow-y-auto scrollbar-none">
      <div className="p-4 md:p-6 space-y-5 max-w-5xl mx-auto">

        {/* ── Hero header ─────────────────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="relative rounded-2xl overflow-hidden border border-white/[0.07]"
          style={{
            background: 'linear-gradient(135deg, rgba(20,10,4,0.92) 0%, rgba(8,8,14,0.95) 60%, rgba(6,8,12,0.90) 100%)',
          }}
        >
          {/* Amber ambient glow */}
          <div className="pointer-events-none absolute -top-12 -left-12 w-48 h-48 rounded-full opacity-25"
            style={{ background: 'radial-gradient(circle, rgba(217,119,6,0.35) 0%, transparent 70%)' }} />
          <div className="pointer-events-none absolute -bottom-8 right-8 w-32 h-32 rounded-full opacity-15"
            style={{ background: 'radial-gradient(circle, rgba(251,191,36,0.25) 0%, transparent 70%)' }} />
          <div className="pointer-events-none absolute top-0 left-0 right-0 h-px"
            style={{ background: 'linear-gradient(90deg, rgba(217,119,6,0.3) 0%, transparent 50%)' }} />

          <div className="relative flex items-start gap-4 md:gap-6 p-4 md:p-6">
            {/* Confidence ring */}
            <div className="flex-shrink-0">
              <ConfidenceRing value={confidence} size={72} strokeWidth={2.5}>
                <span className="text-[18px] font-bold text-white/90 leading-none" style={{ letterSpacing: '-0.04em' }}>
                  {Math.round(confidence * 100)}
                </span>
                <span className="text-[9px] text-white/35 uppercase tracking-wider mt-0.5">conf</span>
              </ConfidenceRing>
            </div>

            {/* Main info */}
            <div className="flex-1 min-w-0 pt-1">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <h2
                    className="text-[18px] font-bold mb-0.5"
                    style={{
                      background: 'linear-gradient(180deg, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0.60) 100%)',
                      WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
                      letterSpacing: '-0.03em'
                    }}
                  >
                    Self Model
                  </h2>
                  <p className="text-[11.5px] text-white/30">
                    {profile.evidenceCount} reflections indexed · Updated {updatedDate}
                  </p>
                </div>
                <button
                  onClick={() => recompute()}
                  disabled={isRecomputing}
                  className="flex items-center gap-1.5 text-[10.5px] text-white/25 hover:text-white/55 transition-colors px-2.5 py-1.5 rounded-lg border border-white/[0.06] hover:border-white/[0.10] flex-shrink-0"
                >
                  <RefreshCw size={9} className={isRecomputing ? 'animate-spin' : ''} />
                  {isRecomputing ? 'Updating…' : 'Recompute'}
                </button>
              </div>

              {/* Primary motivation */}
              {topDriver && (
                <div className="mt-3">
                  <p className="text-[9.5px] text-white/22 uppercase tracking-wider mb-1">Primary Drive</p>
                  <div className="flex items-center gap-3">
                    <span className="text-[12.5px] text-white/72 font-medium">{topDriver.label}</span>
                    <div className="flex-1 max-w-[140px] h-1 bg-white/[0.05] rounded-full overflow-hidden">
                      <motion.div
                        className="h-full rounded-full"
                        style={{ background: 'linear-gradient(90deg, rgba(217,119,6,0.55) 0%, rgba(251,191,36,0.85) 100%)' }}
                        initial={{ width: 0 }}
                        animate={{ width: `${topDriver.strength * 100}%` }}
                        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: 0.4 }}
                      />
                    </div>
                    <span className="text-[11px] font-mono text-white/30">{Math.round(topDriver.strength * 100)}%</span>
                  </div>
                  <p className="text-[11px] text-white/28 mt-1 leading-relaxed">{topDriver.description}</p>
                </div>
              )}
            </div>
          </div>

          {/* Stats strip */}
          <div className="relative border-t border-white/[0.06] grid grid-cols-2 md:grid-cols-4 divide-x divide-white/[0.05]">
            {[
              { icon: <Brain size={11} />,    label: 'evidence',  value: String(profile.evidenceCount),              color: 'text-amber-400/75'   },
              { icon: <TrendingUp size={11} />, label: 'growth',  value: `${profile.growthScore}/100`,               color: 'text-emerald-400/75' },
              { icon: <Zap size={11} />,       label: 'drivers',  value: String(profile.motivationDrivers.length),   color: 'text-amber-300/70'   },
              { icon: <Shield size={11} />,    label: 'patterns', value: String(profile.behaviorPatterns.length),    color: 'text-white/50'       },
            ].map((s, i) => (
              <div key={i} className="flex items-center gap-2 px-5 py-3">
                <span className={s.color}>{s.icon}</span>
                <div>
                  <p className={`text-[14px] font-mono font-semibold ${s.color}`}>{s.value}</p>
                  <p className="text-[9px] text-white/20 uppercase tracking-wider">{s.label}</p>
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Low data notice */}
        {!hasTraitData && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="px-4 py-3 rounded-xl border border-amber-900/40 bg-amber-950/15"
          >
            <p className="text-[12px] text-amber-400/70">
              Add at least 5 memories to generate personality traits. Currently: {profile.evidenceCount}.
            </p>
          </motion.div>
        )}

        {/* ── Personality map + trait grid ────────────────────────────────── */}
        <div className="grid grid-cols-1 md:grid-cols-[260px_1fr] gap-5">
          {/* Radar */}
          <motion.div
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="rounded-2xl border border-white/[0.06] bg-white/[0.015] p-5"
          >
            <p className="text-[10px] font-semibold uppercase tracking-widest text-white/22 mb-5">
              Personality Map
            </p>
            {hasTraitData ? (
              <div className="flex items-center justify-center">
                <PersonalityRadar traits={traits} size={220} />
              </div>
            ) : (
              <div className="w-[220px] h-[220px] mx-auto rounded-full border border-white/[0.05] flex items-center justify-center">
                <p className="text-[11px] text-white/22 text-center px-8">Unlocks after 5 memories</p>
              </div>
            )}
          </motion.div>

          {/* Trait cards — 2-col grid */}
          <motion.div
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="flex items-center justify-between mb-4">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-white/22">
                Trait Analysis
              </p>
              <span className="text-[10px] text-white/18">{traitKeys.length} dimensions</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {traitKeys.map((key, i) => (
                <TraitCard key={key} traitKey={key} trait={traits[key]} index={i} />
              ))}
            </div>
          </motion.div>
        </div>

        {/* ── Motivation drivers ───────────────────────────────────────────── */}
        {profile.motivationDrivers.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.38, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="rounded-2xl border border-white/[0.06] bg-white/[0.015] p-5"
          >
            <p className="text-[10px] font-semibold uppercase tracking-widest text-white/22 mb-5">
              What Drives You
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {profile.motivationDrivers.map((driver, i) => {
                const palette = TRAIT_PALETTE[i % TRAIT_PALETTE.length]
                return (
                  <motion.div
                    key={driver.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 + i * 0.05, ease: [0.16, 1, 0.3, 1] }}
                    className="rounded-xl border border-white/[0.05] bg-white/[0.02] p-4 hover:bg-white/[0.035] transition-colors group"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <div className={`w-1.5 h-1.5 rounded-full ${palette.dot}`} style={{ boxShadow: `0 0 5px ${palette.glow}` }} />
                        <span className="text-[12.5px] text-white/72 font-medium">{driver.label}</span>
                      </div>
                      <span className="text-[11px] font-mono text-white/35">{Math.round(driver.strength * 100)}%</span>
                    </div>
                    <div className="h-1 bg-white/[0.05] rounded-full overflow-hidden mb-2.5">
                      <motion.div
                        className={`h-full rounded-full bg-gradient-to-r ${palette.bar}`}
                        initial={{ width: 0 }}
                        animate={{ width: `${driver.strength * 100}%` }}
                        transition={{ duration: 0.8, delay: 0.3 + i * 0.06, ease: [0.16, 1, 0.3, 1] }}
                      />
                    </div>
                    <p className="text-[11px] text-white/28 leading-relaxed">{driver.description}</p>
                    <p className="text-[10px] text-white/18 mt-1.5">{driver.evidenceIds.length} evidence point{driver.evidenceIds.length !== 1 ? 's' : ''}</p>
                  </motion.div>
                )
              })}
            </div>
          </motion.div>
        )}

        {/* ── Behavior patterns ────────────────────────────────────────────── */}
        {profile.behaviorPatterns.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.38, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="rounded-2xl border border-white/[0.06] bg-white/[0.015] p-5"
          >
            <div className="flex items-center justify-between mb-5">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-white/22">
                Recurring Patterns
              </p>
              <span className="text-[10px] text-white/18">{profile.behaviorPatterns.length} detected</span>
            </div>
            <div className="space-y-1">
              {profile.behaviorPatterns.slice(0, patternsExpanded ? undefined : 6).map((pattern, i) => (
                <motion.div
                  key={pattern.id}
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.04, ease: [0.16, 1, 0.3, 1] }}
                  className="flex items-start gap-3 px-4 py-3.5 rounded-xl hover:bg-white/[0.03] transition-colors group cursor-default border border-transparent hover:border-white/[0.04]"
                >
                  <div className="w-1 h-1 rounded-full bg-white/20 flex-shrink-0 mt-[7px]" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-0.5">
                      <span className="text-[12.5px] text-white/65 font-medium">{pattern.title}</span>
                      <span className="text-[9.5px] font-mono text-white/25 flex-shrink-0 bg-white/[0.04] px-1.5 py-0.5 rounded">
                        ×{pattern.frequency.toFixed(1)}/mo
                      </span>
                    </div>
                    <p className="text-[11px] text-white/32 leading-relaxed">{pattern.description}</p>
                    <div className="flex items-center gap-2 mt-1.5">
                      <span className="text-[9.5px] text-white/18">{pattern.evidenceIds.length} evidence</span>
                      <span className="text-white/[0.07]">·</span>
                      <span className="text-[9.5px] text-white/15 capitalize">{pattern.type}</span>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
            {profile.behaviorPatterns.length > 6 && (
              <motion.button
                onClick={() => setPatternsExpanded(v => !v)}
                whileTap={{ scale: 0.97 }}
                className="mt-2 w-full flex items-center justify-center gap-1 py-2 text-[10px] text-white/22 hover:text-white/45 transition-colors border-t border-white/[0.04]"
              >
                {patternsExpanded ? 'Show less' : `Show ${profile.behaviorPatterns.length - 6} more`}
                <motion.span
                  animate={{ rotate: patternsExpanded ? 180 : 0 }}
                  transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                >
                  <ChevronDown size={9} />
                </motion.span>
              </motion.button>
            )}
          </motion.div>
        )}

      </div>
    </div>
  )
}
