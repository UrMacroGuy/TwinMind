import { useEffect, useState, useRef } from 'react'
import { motion, AnimatePresence, useInView } from 'framer-motion'
import {
  Eye, RefreshCw, AlertTriangle, Repeat, Crosshair,
  TrendingDown, ChevronDown, Activity, Scan, CheckCircle2, RotateCcw
} from 'lucide-react'
import EmptyState from '@components/ui/EmptyState'
import ProgressBar from '@components/ui/ProgressBar'
import ProGate from '@components/ui/ProGate'
import { useTwinStore } from '@store/twinStore'
import { deduplicateBlindSpots } from '../../lib/dedup'
import type { BlindSpot, BehaviorPattern, ResolvedBlindSpot } from '../../../../shared/types'

// ── Type config ────────────────────────────────────────────────────────────

const TYPE_CONFIG = {
  repeated_mistake: {
    icon: Repeat,
    label: 'Repeated Mistake',
    color: 'text-red-400',
    bg: 'bg-red-950/35',
    stroke: 'bg-red-400/30',
    glow: '248, 113, 113',
    barColor: 'red' as const
  },
  ignored_pattern: {
    icon: Eye,
    label: 'Ignored Pattern',
    color: 'text-amber-400',
    bg: 'bg-amber-950/35',
    stroke: 'bg-amber-400/30',
    glow: '251, 191, 36',
    barColor: 'yellow' as const
  },
  self_contradiction: {
    icon: Crosshair,
    label: 'Contradiction',
    color: 'text-orange-400',
    bg: 'bg-orange-950/35',
    stroke: 'bg-orange-400/30',
    glow: '251, 146, 60',
    barColor: 'yellow' as const
  },
  bias: {
    icon: TrendingDown,
    label: 'Cognitive Bias',
    color: 'text-purple-400',
    bg: 'bg-purple-950/35',
    stroke: 'bg-purple-400/30',
    glow: '192, 132, 252',
    barColor: 'white' as const
  },
  cycle: {
    icon: Repeat,
    label: 'Cycle',
    color: 'text-blue-400',
    bg: 'bg-blue-950/35',
    stroke: 'bg-blue-400/30',
    glow: '96, 165, 250',
    barColor: 'white' as const
  }
}

// ── Count-up ───────────────────────────────────────────────────────────────

function useCountUp(target: number, duration = 600, delay = 0) {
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

// ── BlindSpotCard ──────────────────────────────────────────────────────────

function BlindSpotCard({ spot, index, onResolve, isRelapse = false }: {
  spot: BlindSpot
  index: number
  onResolve?: () => void
  isRelapse?: boolean
}) {
  const [expanded, setExpanded] = useState(false)
  const [resolving, setResolving] = useState(false)
  const config = TYPE_CONFIG[spot.type] ?? TYPE_CONFIG.ignored_pattern
  const Icon = config.icon
  const hasQuotes = spot.evidenceQuotes && spot.evidenceQuotes.length > 0
  const isHigh = spot.severity >= 0.6

  const handleResolve = async () => {
    if (!onResolve || resolving) return
    setResolving(true)
    try {
      await onResolve()
      // card fades out via parent removing it from the list
    } catch {
      setResolving(false)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.38, delay: index * 0.07, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="relative rounded-xl border border-white/[0.055] bg-white/[0.02] overflow-hidden group transition-all duration-200 hover:border-white/[0.09]">
        {/* Left severity stripe */}
        <div className={`absolute left-0 top-0 bottom-0 w-[2px] ${config.stroke}`} />

        {/* High-severity ambient glow */}
        {isHigh && (
          <div
            className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
            style={{ background: `radial-gradient(ellipse at top left, rgba(${config.glow},0.04) 0%, transparent 65%)` }}
          />
        )}

        <div className="pl-5 pr-4 pt-4 pb-3.5">
          {/* Header row */}
          <div className="flex items-start gap-3 mb-3">
            <div className={`p-1.5 rounded-lg ${config.bg} flex-shrink-0`}>
              <Icon size={11} className={config.color} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-[13px] font-medium text-white/82 leading-snug">{spot.title}</h3>
                  {isRelapse && (
                    <span className="text-[8px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-red-500/15 text-red-400/80 border border-red-500/20 flex-shrink-0">
                      Relapse
                    </span>
                  )}
                </div>
                <div className="flex-shrink-0 flex items-center gap-1.5">
                  {isHigh && (
                    <motion.div
                      animate={{ opacity: [0.7, 1, 0.7] }}
                      transition={{ duration: 2, repeat: Infinity }}
                    >
                      <AlertTriangle size={10} className="text-red-400/60" />
                    </motion.div>
                  )}
                  <span className={`text-[11px] font-mono ${config.color} opacity-70`}>
                    {Math.round(spot.severity * 100)}%
                  </span>
                </div>
              </div>
              <span className={`text-[9px] font-semibold uppercase tracking-widest ${config.color} opacity-50 mt-0.5 block`}>
                {config.label}
              </span>
            </div>
          </div>

          {/* Description */}
          <p className="text-[12px] text-white/45 leading-relaxed mb-3.5">{spot.description}</p>

          {/* Severity bar */}
          <ProgressBar
            value={spot.severity}
            color={spot.severity >= 0.6 ? 'red' : 'yellow'}
            size="sm"
            animate
          />

          {/* Evidence footer */}
          <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-white/[0.04]">
            <span className="text-[11px] text-white/22">
              {(spot.evidenceIds?.length ?? 0)} evidence point{(spot.evidenceIds?.length ?? 0) !== 1 ? 's' : ''}
            </span>
            <div className="flex items-center gap-2">
              {onResolve && (
                <motion.button
                  onClick={handleResolve}
                  disabled={resolving}
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  className="flex items-center gap-1 text-[10px] text-emerald-400/50 hover:text-emerald-400/80 transition-colors"
                  title="Mark as resolved"
                >
                  <CheckCircle2 size={10} />
                  {resolving ? 'Resolving…' : 'Resolve'}
                </motion.button>
              )}
              {hasQuotes && (
                <motion.button
                  onClick={() => setExpanded(v => !v)}
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  className="flex items-center gap-1 text-[10px] text-white/28 hover:text-white/55 transition-colors"
                >
                  {expanded ? 'Hide quotes' : 'Show evidence'}
                  <motion.div animate={{ rotate: expanded ? 180 : 0 }} transition={{ duration: 0.2 }}>
                    <ChevronDown size={10} />
                  </motion.div>
                </motion.button>
              )}
            </div>
          </div>

          {/* Evidence quotes */}
          <AnimatePresence>
            {expanded && hasQuotes && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                className="overflow-hidden"
              >
                <div className="mt-3.5 space-y-2.5">
                  {spot.evidenceQuotes!.map((quote, qi) => (
                    <motion.div
                      key={qi}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: qi * 0.06, ease: [0.16, 1, 0.3, 1] }}
                      className="pl-3 border-l border-white/[0.08]"
                    >
                      <p className="text-[11px] text-white/32 leading-relaxed italic">"{quote}"</p>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  )
}

// ── PatternCard ────────────────────────────────────────────────────────────

function PatternCard({ pattern, index }: { pattern: BehaviorPattern; index: number }) {
  const maxFreq = 10
  const barWidth = Math.min((pattern.frequency / maxFreq) * 100, 100)

  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.28, delay: index * 0.055, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="flex items-start gap-3 py-4 border-b border-white/[0.04] last:border-0">
        <motion.div
          className="w-1.5 h-1.5 rounded-full bg-white/22 flex-shrink-0 mt-[6px]"
          animate={{ scale: [1, 1.4, 1], opacity: [0.22, 0.5, 0.22] }}
          transition={{ duration: 3 + index * 0.4, repeat: Infinity, delay: index * 0.7 }}
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2 mb-1">
            <p className="text-[13px] font-medium text-white/60 leading-snug">{pattern.title}</p>
            <span className="text-[10px] font-mono text-white/28 flex-shrink-0 mt-0.5">
              ×{pattern.frequency.toFixed(1)}/mo
            </span>
          </div>
          <p className="text-[11px] text-white/32 leading-relaxed mb-2">{pattern.description}</p>
          {/* Frequency bar */}
          <div className="flex items-center gap-2">
            <div className="flex-1 h-0.5 rounded-full bg-white/[0.05] overflow-hidden">
              <motion.div
                className="h-full rounded-full bg-white/20"
                initial={{ width: 0 }}
                animate={{ width: `${barWidth}%` }}
                transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1], delay: 0.2 + index * 0.05 }}
              />
            </div>
            <span className="text-[10px] text-white/18 flex-shrink-0">
              {pattern.evidenceIds.length} ev.
            </span>
          </div>
        </div>
      </div>
    </motion.div>
  )
}

// ── Scanning empty state ────────────────────────────────────────────────────

function ScanningEmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="relative w-20 h-20 mb-6">
        {/* Outer rotating ring */}
        <motion.div
          className="absolute inset-0 rounded-full"
          style={{ border: '1px dashed rgba(255,255,255,0.07)' }}
          animate={{ rotate: 360 }}
          transition={{ duration: 14, repeat: Infinity, ease: 'linear' }}
        />
        {/* Inner pulsing rings */}
        {[0, 1].map(i => (
          <motion.div
            key={i}
            className="absolute rounded-full"
            style={{ inset: `${i * 8}px`, border: '1px solid rgba(255,255,255,0.05)' }}
            animate={{ opacity: [0.3, 0.7, 0.3], scale: [1, 1.03, 1] }}
            transition={{ duration: 3, repeat: Infinity, delay: i * 0.8 }}
          />
        ))}
        {/* Center icon */}
        <div className="absolute inset-0 flex items-center justify-center">
          <motion.div
            animate={{ opacity: [0.2, 0.5, 0.2] }}
            transition={{ duration: 2.5, repeat: Infinity }}
          >
            <Scan size={20} className="text-white/25" />
          </motion.div>
        </div>
      </div>

      <h3 className="text-[14px] font-medium text-white/45 mb-2">No blind spots detected yet</h3>
      <p className="text-[12px] text-white/25 leading-relaxed max-w-[320px]">
        Pattern detection requires evidence from decisions, habits, and project updates. Keep logging memories and blind spots will surface automatically.
      </p>
    </div>
  )
}

// ── Radar sweep decoration ────────────────────────────────────────────────

// ── Inline radar widget (used inside header row) ──────────────────────────

function MiniRadar() {
  return (
    <div className="relative w-9 h-9 flex-shrink-0 opacity-35">
      {/* Grid rings */}
      {[0, 1].map(i => (
        <div
          key={i}
          className="absolute rounded-full"
          style={{ inset: `${i * 6}px`, border: '1px solid rgba(255,255,255,0.10)' }}
        />
      ))}
      {/* Rotating sweep */}
      <motion.div
        className="absolute inset-0 rounded-full"
        style={{ background: 'conic-gradient(from 0deg, transparent 72%, rgba(248,113,113,0.28) 100%)' }}
        animate={{ rotate: 360 }}
        transition={{ duration: 3.5, repeat: Infinity, ease: 'linear' }}
      />
      {/* Centre dot */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="w-0.5 h-0.5 rounded-full bg-red-400/55" />
      </div>
    </div>
  )
}

// ── Main page ──────────────────────────────────────────────────────────────

export default function BlindSpots() {
  const {
    blindSpots, patterns, resolvedSpots,
    loadBlindSpots, loadPatterns, loadResolvedSpots, resolveSpot, unresolveSpot
  } = useTwinStore()
  const [loading, setLoading]           = useState(false)
  const [resolvedOpen, setResolvedOpen] = useState(false)
  const statsRef = useRef(null)
  const statsInView = useInView(statsRef, { once: true })

  const refresh = async () => {
    setLoading(true)
    await Promise.all([loadBlindSpots(), loadPatterns(), loadResolvedSpots()])
    setLoading(false)
  }

  useEffect(() => { refresh() }, [])

  // A spot is a "relapse" if it was previously resolved but re-detected
  const resolvedTitles = new Set(resolvedSpots.map(r => r.title))

  // Filter out resolved spots from active lists, then dedup so no topic repeats >2×
  const activeSpots   = deduplicateBlindSpots(blindSpots.filter(b => !resolvedTitles.has(b.title)))
  const relapseSpots  = blindSpots.filter(b => resolvedTitles.has(b.title))

  const highSeverity = activeSpots.filter(b => b.severity >= 0.6)
  const moderate     = activeSpots.filter(b => b.severity < 0.6)

  // Combine relapses back into high/moderate for display with badge
  const allHighSeverity = [...highSeverity, ...relapseSpots.filter(b => b.severity >= 0.6)]
  const allModerate     = [...moderate,     ...relapseSpots.filter(b => b.severity < 0.6)]

  const handleResolve = async (spot: BlindSpot) => {
    await resolveSpot({ title: spot.title, type: spot.type, description: spot.description })
    // Refresh to update counts
    await loadBlindSpots()
  }

  const handleUnresolve = async (title: string) => {
    await unresolveSpot(title)
    await loadResolvedSpots()
  }

  const highCount  = useCountUp(allHighSeverity.length, 500, 200)
  const modCount   = useCountUp(allModerate.length,     500, 280)
  const patCount   = useCountUp(patterns.length,        500, 360)

  return (
    <ProGate
      feature="blind_spots_full"
      title="Blind Spot Detection"
      description="See evidence-based patterns you may be unaware of — cognitive biases, repeated mistakes, and self-contradictions — each cited from your own memories."
      icon={<Eye size={20} className="text-red-400/80" />}
    >
    <div className="h-full overflow-y-auto scrollbar-none">
      <div className="p-4 md:p-6 space-y-6 max-w-4xl mx-auto">

        {/* ── Header ───────────────────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="flex items-center justify-between"
        >
          <div>
            <h2 className="text-[15px] font-semibold text-white/82 flex items-center gap-2">
              <Eye size={14} className="text-white/30" />
              Blind Spots
            </h2>
            <p className="text-[11px] text-white/25 mt-0.5">
              Evidence-based patterns you may be unaware of. Never fabricated — always cited.
            </p>
          </div>
          {/* Right side: mini radar + button grouped together */}
          <div className="flex items-center gap-3 flex-shrink-0">
            <MiniRadar />
            <motion.button
              onClick={refresh}
              disabled={loading}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.95 }}
              className="flex items-center gap-1.5 text-[11px] text-white/28 hover:text-white/55 transition-colors px-3 py-1.5 rounded-lg border border-white/[0.06] hover:border-white/[0.10]"
            >
              <motion.div
                animate={{ rotate: loading ? 360 : 0 }}
                transition={{ duration: 1, repeat: loading ? Infinity : 0, ease: 'linear' }}
              >
                <RefreshCw size={10} />
              </motion.div>
              Reanalyze
            </motion.button>
          </div>
        </motion.div>

        {/* ── Empty state ───────────────────────────────────────────────── */}
        {!loading && blindSpots.length === 0 && resolvedSpots.length === 0 && <ScanningEmptyState />}

        {/* ── Summary stats ─────────────────────────────────────────────── */}
        {(blindSpots.length > 0 || resolvedSpots.length > 0) && (
          <div ref={statsRef} className="grid grid-cols-3 gap-2 md:gap-3">
            {[
              { value: statsInView ? highCount : 0,  label: 'High severity',  color: 'text-red-400/80',   glow: '248,113,113' },
              { value: statsInView ? modCount : 0,   label: 'Moderate',        color: 'text-amber-400/70', glow: '251,191,36' },
              { value: statsInView ? patCount : 0,   label: 'Recurring',       color: 'text-white/48',     glow: '' }
            ].map(({ value, label, color, glow }) => (
              <motion.div
                key={label}
                initial={{ opacity: 0, y: 8 }}
                animate={statsInView ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className="rounded-xl border border-white/[0.05] bg-white/[0.015] px-4 py-3.5 relative overflow-hidden"
              >
                {glow && (
                  <div
                    className="pointer-events-none absolute -top-4 -right-4 w-16 h-16 rounded-full opacity-20"
                    style={{ background: `radial-gradient(circle, rgba(${glow},0.3) 0%, transparent 70%)` }}
                  />
                )}
                <div className={`text-[22px] font-mono font-semibold ${color} tabular-nums leading-none`}>
                  {value}
                </div>
                <div className="text-[11px] text-white/22 mt-1">{label}</div>
              </motion.div>
            ))}
          </div>
        )}

        {/* ── High severity ─────────────────────────────────────────────── */}
        {allHighSeverity.length > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.1 }}
          >
            <div className="flex items-center gap-2 mb-3.5">
              <motion.div
                animate={{ opacity: [0.6, 1, 0.6] }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                <AlertTriangle size={10} className="text-red-400" />
              </motion.div>
              <p className="text-[10px] font-semibold text-red-400/80 uppercase tracking-widest">
                High severity · {allHighSeverity.length} signal{allHighSeverity.length !== 1 ? 's' : ''}
              </p>
            </div>
            <div className="space-y-3">
              {allHighSeverity.map((b, i) => (
                <BlindSpotCard
                  key={b.id} spot={b} index={i}
                  onResolve={() => handleResolve(b)}
                  isRelapse={resolvedTitles.has(b.title)}
                />
              ))}
            </div>
          </motion.div>
        )}

        {/* ── Moderate ──────────────────────────────────────────────────── */}
        {allModerate.length > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.15 }}
          >
            <p className="text-[10px] font-semibold text-amber-400/55 uppercase tracking-widest mb-3.5 mt-2">
              Moderate · {allModerate.length} signal{allModerate.length !== 1 ? 's' : ''}
            </p>
            <div className="space-y-3">
              {allModerate.map((b, i) => (
                <BlindSpotCard
                  key={b.id} spot={b} index={allHighSeverity.length + i}
                  onResolve={() => handleResolve(b)}
                  isRelapse={resolvedTitles.has(b.title)}
                />
              ))}
            </div>
          </motion.div>
        )}

        {/* ── Behavior patterns ─────────────────────────────────────────── */}
        {patterns.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="rounded-xl border border-white/[0.05] bg-white/[0.012] px-5 py-4 relative overflow-hidden"
          >
            <div className="pointer-events-none absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/[0.05] to-transparent" />
            <div className="flex items-center gap-2 mb-1">
              <Activity size={10} className="text-white/22" />
              <p className="text-[10px] font-semibold uppercase tracking-widest text-white/20">
                Recurring Patterns
              </p>
            </div>
            <div>
              {patterns.map((p, i) => (
                <PatternCard key={p.id} pattern={p} index={i} />
              ))}
            </div>
          </motion.div>
        )}

        {/* ── Resolved ──────────────────────────────────────────────────── */}
        {resolvedSpots.length > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.25 }}
          >
            <button
              onClick={() => setResolvedOpen(v => !v)}
              className="flex items-center gap-2 mb-3 group"
            >
              <CheckCircle2 size={10} className="text-emerald-400/50" />
              <p className="text-[10px] font-semibold text-emerald-400/50 uppercase tracking-widest group-hover:text-emerald-400/70 transition-colors">
                Resolved · {resolvedSpots.length}
              </p>
              <motion.div
                animate={{ rotate: resolvedOpen ? 180 : 0 }}
                transition={{ duration: 0.2 }}
                className="text-white/20"
              >
                <ChevronDown size={10} />
              </motion.div>
            </button>

            <AnimatePresence>
              {resolvedOpen && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                  className="overflow-hidden"
                >
                  <div className="space-y-2">
                    {resolvedSpots.map((r) => (
                      <div
                        key={r.title}
                        className="flex items-start justify-between gap-3 px-4 py-3 rounded-xl border border-emerald-500/[0.08] bg-emerald-950/10"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-[12px] font-medium text-white/40 leading-snug">{r.title}</p>
                          <p className="text-[10px] text-white/20 mt-0.5">
                            Resolved {new Date(r.resolvedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                          </p>
                        </div>
                        <motion.button
                          onClick={() => handleUnresolve(r.title)}
                          whileHover={{ scale: 1.06 }}
                          whileTap={{ scale: 0.94 }}
                          className="flex items-center gap-1 text-[10px] text-white/18 hover:text-white/45 transition-colors flex-shrink-0"
                          title="Mark as unresolved"
                        >
                          <RotateCcw size={9} />
                          Reopen
                        </motion.button>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}

      </div>
    </div>
    </ProGate>
  )
}
