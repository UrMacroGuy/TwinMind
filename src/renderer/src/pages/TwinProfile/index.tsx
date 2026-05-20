import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { User, RefreshCw, TrendingUp, ChevronDown } from 'lucide-react'
import PersonalityRadar from '@components/twin/PersonalityRadar'
import ProgressBar from '@components/ui/ProgressBar'
import ConfidenceRing from '@components/ui/ConfidenceRing'
import EmptyState from '@components/ui/EmptyState'
import { Skeleton } from '@components/ui/Skeleton'
import { useTwinStore } from '@store/twinStore'
import { TRAIT_LABELS, TRAIT_DESCRIPTIONS } from '../../../../shared/constants'
import type { PersonalityTraits } from '../../../../shared/types'

// Per-trait accent colors for the spectrum dot
const TRAIT_COLORS = [
  { dot: 'rgba(167,139,250,1)', glow: 'rgba(139,92,246,0.5)',  fill: 'linear-gradient(90deg, rgba(139,92,246,0.4) 0%, rgba(167,139,250,0.75) 100%)' },
  { dot: 'rgba(125,211,252,1)', glow: 'rgba(56,189,248,0.5)',  fill: 'linear-gradient(90deg, rgba(56,189,248,0.4) 0%, rgba(125,211,252,0.75) 100%)' },
  { dot: 'rgba(110,231,183,1)', glow: 'rgba(52,211,153,0.5)',  fill: 'linear-gradient(90deg, rgba(52,211,153,0.4) 0%, rgba(110,231,183,0.75) 100%)' },
  { dot: 'rgba(252,211,77,1)',  glow: 'rgba(251,191,36,0.5)',  fill: 'linear-gradient(90deg, rgba(251,191,36,0.4) 0%, rgba(252,211,77,0.75)  100%)' },
  { dot: 'rgba(252,165,165,1)', glow: 'rgba(248,113,113,0.5)', fill: 'linear-gradient(90deg, rgba(248,113,113,0.4) 0%, rgba(252,165,165,0.75) 100%)' },
  { dot: 'rgba(165,180,252,1)', glow: 'rgba(129,140,248,0.5)', fill: 'linear-gradient(90deg, rgba(129,140,248,0.4) 0%, rgba(165,180,252,0.75) 100%)' },
  { dot: 'rgba(103,232,249,1)', glow: 'rgba(34,211,238,0.5)',  fill: 'linear-gradient(90deg, rgba(34,211,238,0.4) 0%, rgba(103,232,249,0.75)  100%)' },
  { dot: 'rgba(253,186,116,1)', glow: 'rgba(251,146,60,0.5)',  fill: 'linear-gradient(90deg, rgba(251,146,60,0.4) 0%, rgba(253,186,116,0.75)  100%)' },
]

function TraitRow({
  traitKey,
  trait,
  index
}: {
  traitKey: string
  trait: { value: number; confidence: number; evidenceCount: number; lastUpdated: number }
  index: number
}) {
  const label    = TRAIT_LABELS[traitKey] ?? traitKey
  const [lowLabel, highLabel] = TRAIT_DESCRIPTIONS[traitKey] ?? ['Low', 'High']
  const valuePct  = Math.round(trait.value * 100)
  const confPct   = Math.round(trait.confidence * 100)
  const colors    = TRAIT_COLORS[index % TRAIT_COLORS.length]
  const evidenceDots = Math.min(trait.evidenceCount, 10)

  // Lean classification
  const isBalanced = Math.abs(trait.value - 0.5) < 0.12
  const leansHigh  = !isBalanced && trait.value > 0.5
  const leanLabel  = isBalanced ? 'Balanced' : leansHigh ? `Leans ${highLabel}` : `Leans ${lowLabel}`
  const leanColor  = isBalanced
    ? 'text-white/30 bg-white/[0.04] border-white/[0.06]'
    : 'text-white/55 bg-white/[0.06] border-white/[0.10]'

  // Confidence tier
  const confTier  = confPct > 60 ? 'high' : confPct > 30 ? 'mid' : 'low'
  const confColor = confTier === 'high'
    ? 'text-emerald-400/80 bg-emerald-950/30 border-emerald-900/35'
    : confTier === 'mid'
    ? 'text-amber-400/70 bg-amber-950/25 border-amber-900/30'
    : 'text-white/22 bg-white/[0.03] border-white/[0.06]'

  // Bidirectional fill from center to value
  const fillFromCenter = trait.value >= 0.5
    ? { left: '50%', right: `${100 - valuePct}%` }
    : { left: `${valuePct}%`, right: '50%' }

  return (
    <motion.div
      initial={{ opacity: 0, y: 5 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, delay: 0.05 + index * 0.04, ease: [0.16, 1, 0.3, 1] }}
      className="py-3.5 border-b border-white/[0.04] last:border-0 group"
    >
      {/* Top row — label + badges */}
      <div className="flex items-center justify-between mb-2.5 gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[12.5px] text-white/72 font-medium truncate">{label}</span>
          <span className={`text-[9px] px-1.5 py-0.5 rounded-md border font-medium flex-shrink-0 ${leanColor}`}>
            {leanLabel}
          </span>
        </div>
        <span className={`text-[9px] px-1.5 py-0.5 rounded-md border flex-shrink-0 ${confColor}`}>
          {confPct}% conf
        </span>
      </div>

      {/* Bidirectional spectrum track */}
      <div className="flex items-center gap-2 mb-2">
        <span className="text-[9px] text-white/18 w-12 text-right flex-shrink-0 leading-tight">{lowLabel}</span>

        <div className="relative flex-1 h-1 bg-white/[0.05] rounded-full">
          {/* Center notch */}
          <div className="absolute top-0 bottom-0 w-px bg-white/12" style={{ left: '50%' }} />

          {/* Bidirectional fill */}
          <motion.div
            className="absolute top-0 h-full rounded-full"
            style={{ background: colors.fill, ...fillFromCenter }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.1 + index * 0.04 }}
          />

          {/* Indicator dot */}
          <motion.div
            className="absolute top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full border border-[#0d0d0d]"
            style={{
              backgroundColor: colors.dot,
              boxShadow: `0 0 7px ${colors.glow}`,
              left: `calc(${valuePct}% - 5px)`
            }}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.4, delay: 0.2 + index * 0.04, type: 'spring', stiffness: 380, damping: 22 }}
          />
        </div>

        <span className="text-[9px] text-white/18 w-12 flex-shrink-0 leading-tight">{highLabel}</span>
      </div>

      {/* Evidence dots + count */}
      <div className="flex items-center gap-1.5 pl-14">
        <div className="flex items-center gap-0.5">
          {Array.from({ length: evidenceDots }).map((_, i) => (
            <motion.div
              key={i}
              className="w-[5px] h-[5px] rounded-full"
              style={{ backgroundColor: colors.dot, opacity: 0.15 + (i / evidenceDots) * 0.55 }}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.3 + index * 0.04 + i * 0.02, type: 'spring', stiffness: 500, damping: 28 }}
            />
          ))}
        </div>
        <span className="text-[9px] text-white/22 ml-1">
          {trait.evidenceCount} signal{trait.evidenceCount !== 1 ? 's' : ''}
          {confTier === 'low' && <span className="text-white/16 ml-1">— add more data</span>}
        </span>
      </div>
    </motion.div>
  )
}

function SkeletonProfile() {
  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center gap-6">
        <Skeleton width={90} height={90} rounded="rounded-full" />
        <div className="space-y-2 flex-1">
          <Skeleton height={14} width="30%" />
          <Skeleton height={10} width="55%" />
          <Skeleton height={8} width="45%" className="mt-2" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-6">
        <Skeleton height={280} />
        <div className="space-y-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} height={44} />
          ))}
        </div>
      </div>
    </div>
  )
}

export default function TwinProfile() {
  const { profile, loadProfile, isLoading, isRecomputing, recompute } = useTwinStore()
  const [patternsExpanded, setPatternsExpanded] = useState(false)

  useEffect(() => {
    loadProfile()
  }, [])

  if (isLoading && !profile) return <SkeletonProfile />

  if (!profile || profile.evidenceCount === 0) {
    return (
      <div className="h-full flex items-center justify-center">
        <EmptyState
          icon={<User size={36} />}
          title="Profile not built yet"
          description="Add memories — journal entries, goals, decisions, reflections — and your AI twin will build a personality profile grounded in real evidence."
          actions={[
            {
              label: 'Add your first memory',
              description: 'Journal entry, goal, or decision to get started'
            }
          ]}
        />
      </div>
    )
  }

  const hasTraitData = profile.evidenceCount >= 5
  const traits = profile.personalityTraits
  const traitKeys = Object.keys(traits) as Array<keyof PersonalityTraits>
  const updatedDate = new Date(profile.updatedAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  })

  return (
    <div className="h-full overflow-y-auto scrollbar-none">
      <div className="p-6 space-y-6 max-w-5xl mx-auto">

        {/* Header */}
        <div className="flex items-start gap-6">
          <ConfidenceRing value={profile.confidence} size={90} strokeWidth={2}>
            <span className="text-[18px] font-semibold text-white/85 leading-none">
              {Math.round(profile.confidence * 100)}
            </span>
            <span className="text-[9px] text-white/35 uppercase tracking-wider mt-0.5">conf</span>
          </ConfidenceRing>

          <div className="flex-1 pt-1 min-w-0">
            <div className="flex items-center justify-between mb-1">
              <h2 className="text-[15px] font-semibold text-white/85">AI Twin Profile</h2>
              <button
                onClick={() => recompute()}
                disabled={isRecomputing}
                className="flex items-center gap-1.5 text-[11px] text-white/25 hover:text-white/55 transition-colors"
              >
                <RefreshCw size={10} className={isRecomputing ? 'animate-spin' : ''} />
                {isRecomputing ? 'Updating…' : 'Recompute'}
              </button>
            </div>
            <p className="text-[12px] text-white/30 mb-3">
              {profile.evidenceCount} memories indexed · Updated {updatedDate}
            </p>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5 flex-shrink-0">
                <TrendingUp size={11} className="text-emerald-400/50" />
                <span className="text-[11px] text-white/35">Growth</span>
              </div>
              <div className="flex-1 max-w-[160px]">
                <ProgressBar value={profile.growthScore / 100} size="sm" animate />
              </div>
              <span className="text-[11px] font-mono text-white/30">{profile.growthScore}/100</span>
            </div>
          </div>
        </div>

        {/* Low data notice */}
        {!hasTraitData && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="px-4 py-3 rounded-xl border border-amber-900/40 bg-amber-950/15"
          >
            <p className="text-[12px] text-amber-400/70">
              Add at least 5 memories to generate personality traits. Currently:{' '}
              {profile.evidenceCount}.
            </p>
          </motion.div>
        )}

        {/* Personality map + trait bars */}
        <div className="grid grid-cols-2 gap-5">
          <div className="rounded-xl border border-white/[0.05] bg-white/[0.015] p-5">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-white/20 mb-4">
              Personality Map
            </p>
            {hasTraitData ? (
              <div className="flex items-center justify-center">
                <PersonalityRadar traits={traits} size={240} />
              </div>
            ) : (
              <div className="w-[240px] h-[240px] mx-auto rounded-full border border-white/[0.05] flex items-center justify-center">
                <p className="text-[11px] text-white/22 text-center px-8">
                  Unlocks after 5 memories
                </p>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-white/[0.05] bg-white/[0.015] p-5">
            <div className="flex items-center justify-between mb-1">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-white/20">
                Trait Analysis
              </p>
              <span className="text-[10px] text-white/18">{traitKeys.length} dimensions</span>
            </div>
            <div>
              {traitKeys.map((key, i) => (
                <TraitRow key={key} traitKey={key} trait={traits[key]} index={i} />
              ))}
            </div>
          </div>
        </div>

        {/* Motivation drivers */}
        {profile.motivationDrivers.length > 0 && (
          <div className="rounded-xl border border-white/[0.05] bg-white/[0.015] p-5">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-white/20 mb-5">
              What Drives You
            </p>
            <div className="space-y-5">
              {profile.motivationDrivers.map((driver, i) => (
                <motion.div
                  key={driver.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.06, ease: [0.16, 1, 0.3, 1] }}
                  className="grid grid-cols-[1fr_52px] gap-4 items-start"
                >
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[13px] text-white/70 font-medium">{driver.label}</span>
                      <span className="text-[11px] font-mono text-white/40">
                        {Math.round(driver.strength * 100)}%
                      </span>
                    </div>
                    <ProgressBar value={driver.strength} size="sm" animate />
                    <p className="text-[11px] text-white/28 mt-1.5 leading-relaxed">
                      {driver.description}
                    </p>
                  </div>
                  <div className="text-right pt-0.5">
                    <span className="text-[10px] text-white/22">
                      {driver.evidenceIds.length}
                      {' '}mem
                    </span>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        )}

        {/* Behavior patterns */}
        {profile.behaviorPatterns.length > 0 && (
          <div className="rounded-xl border border-white/[0.05] bg-white/[0.015] p-5">
            <div className="flex items-center justify-between mb-1">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-white/20">
                Recurring Patterns
              </p>
              <span className="text-[10px] text-white/18">{profile.behaviorPatterns.length} total</span>
            </div>
            <div>
              {profile.behaviorPatterns.slice(0, patternsExpanded ? undefined : 6).map((pattern, i) => (
                <motion.div
                  key={pattern.id}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05, ease: [0.16, 1, 0.3, 1] }}
                  className="flex items-start gap-3 py-3.5 border-b border-white/[0.04] last:border-0"
                >
                  <div className="w-1 h-1 rounded-full bg-white/20 flex-shrink-0 mt-[7px]" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-0.5">
                      <span className="text-[13px] text-white/65 font-medium leading-snug">
                        {pattern.title}
                      </span>
                      <span className="text-[10px] font-mono text-white/28 flex-shrink-0 mt-0.5">
                        ×{pattern.frequency.toFixed(1)}/mo
                      </span>
                    </div>
                    <p className="text-[11px] text-white/33 leading-relaxed">{pattern.description}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[10px] text-white/20">
                        {pattern.evidenceIds.length} evidence
                      </span>
                      <span className="text-white/10">·</span>
                      <span className="text-[10px] text-white/18">{pattern.type}</span>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
            {profile.behaviorPatterns.length > 6 && (
              <motion.button
                onClick={() => setPatternsExpanded(v => !v)}
                whileTap={{ scale: 0.97 }}
                className="mt-2 w-full flex items-center justify-center gap-1 py-2 text-[10px] text-white/20 hover:text-white/45 transition-colors border-t border-white/[0.04]"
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
          </div>
        )}
      </div>
    </div>
  )
}
