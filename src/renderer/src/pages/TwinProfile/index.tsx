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

const TRAIT_GRADIENTS = [
  'linear-gradient(90deg, rgba(139,92,246,0.5) 0%, rgba(167,139,250,0.85) 100%)',
  'linear-gradient(90deg, rgba(56,189,248,0.5) 0%, rgba(125,211,252,0.85) 100%)',
  'linear-gradient(90deg, rgba(52,211,153,0.5) 0%, rgba(110,231,183,0.85) 100%)',
  'linear-gradient(90deg, rgba(251,191,36,0.5) 0%, rgba(252,211,77,0.85)  100%)',
  'linear-gradient(90deg, rgba(248,113,113,0.5) 0%, rgba(252,165,165,0.85) 100%)',
  'linear-gradient(90deg, rgba(129,140,248,0.5) 0%, rgba(165,180,252,0.85) 100%)',
  'linear-gradient(90deg, rgba(34,211,238,0.5) 0%, rgba(103,232,249,0.85)  100%)',
  'linear-gradient(90deg, rgba(251,146,60,0.5) 0%, rgba(253,186,116,0.85)  100%)',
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
  const label = TRAIT_LABELS[traitKey] ?? traitKey
  const [lowLabel, highLabel] = TRAIT_DESCRIPTIONS[traitKey] ?? ['Low', 'High']
  const valuePct = Math.round(trait.value * 100)
  const confPct  = Math.round(trait.confidence * 100)
  const gradient = TRAIT_GRADIENTS[index % TRAIT_GRADIENTS.length]

  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.3, delay: 0.05 + index * 0.04, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="grid grid-cols-[1fr_72px] gap-4 items-center py-3 border-b border-white/[0.04] last:border-0">
        <div className="min-w-0">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[13px] text-white/70 font-medium">{label}</span>
            <div className="flex items-center gap-2 flex-shrink-0">
              {trait.confidence < 0.3 && (
                <span className="text-[10px] text-white/25 italic">low data</span>
              )}
              <span className="text-[12px] font-mono text-white/50">{valuePct}%</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-white/18 w-14 text-right break-words flex-shrink-0">
              {lowLabel}
            </span>
            <div className="flex-1 h-0.5 bg-white/[0.05] rounded-full overflow-hidden">
              <motion.div
                className="h-full rounded-full"
                style={{ background: gradient }}
                initial={{ width: 0 }}
                animate={{ width: `${valuePct}%` }}
                transition={{ duration: 0.7, delay: 0.05 + index * 0.04 + 0.15, ease: [0.16, 1, 0.3, 1] }}
              />
            </div>
            <span className="text-[10px] text-white/18 w-14 truncate flex-shrink-0">{highLabel}</span>
          </div>
        </div>

        <div className="text-right flex-shrink-0">
          <div className="text-[11px] font-mono text-white/35">{confPct}%</div>
          <div className="text-[10px] text-white/22 mt-0.5">
            {trait.evidenceCount}pt{trait.evidenceCount !== 1 ? 's' : ''}
          </div>
        </div>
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
                    <div className="flex items-center justify-between gap-2 mb-0.5">
                      <span className="text-[13px] text-white/65 font-medium break-words">
                        {pattern.title}
                      </span>
                      <span className="text-[10px] font-mono text-white/28 flex-shrink-0">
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
