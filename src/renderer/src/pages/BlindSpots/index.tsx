import { useEffect, useState, useRef } from 'react'
import { motion, AnimatePresence, useInView } from 'framer-motion'
import {
  Eye, RefreshCw, AlertTriangle, Repeat, Crosshair,
  TrendingDown, ChevronDown, Activity, Scan, CheckCircle2, RotateCcw,
  Quote
} from 'lucide-react'
import EmptyState from '@components/ui/EmptyState'
import ProGate from '@components/ui/ProGate'
import { useTwinStore } from '@store/twinStore'
import { deduplicateBlindSpots } from '../../lib/dedup'
import type { BlindSpot, BehaviorPattern, ResolvedBlindSpot } from '../../../../shared/types'

// ── Type config ────────────────────────────────────────────────────────────

const TYPE_CONFIG = {
  repeated_mistake: {
    icon:     Repeat,
    label:    'Repeated Mistake',
    color:    'rgba(248,113,113,0.95)',
    colorDim: 'rgba(248,113,113,0.22)',
    glow:     '248,113,113',
    bar:      'rgba(248,113,113,0.8)',
  },
  ignored_pattern: {
    icon:     Eye,
    label:    'Ignored Pattern',
    color:    'rgba(251,191,36,0.95)',
    colorDim: 'rgba(251,191,36,0.18)',
    glow:     '251,191,36',
    bar:      'rgba(251,191,36,0.8)',
  },
  self_contradiction: {
    icon:     Crosshair,
    label:    'Self-Contradiction',
    color:    'rgba(251,146,60,0.95)',
    colorDim: 'rgba(251,146,60,0.18)',
    glow:     '251,146,60',
    bar:      'rgba(251,146,60,0.8)',
  },
  bias: {
    icon:     TrendingDown,
    label:    'Cognitive Bias',
    color:    'rgba(192,132,252,0.95)',
    colorDim: 'rgba(192,132,252,0.15)',
    glow:     '192,132,252',
    bar:      'rgba(192,132,252,0.8)',
  },
  cycle: {
    icon:     Repeat,
    label:    'Cycle',
    color:    'rgba(96,165,250,0.95)',
    colorDim: 'rgba(96,165,250,0.15)',
    glow:     '96,165,250',
    bar:      'rgba(96,165,250,0.8)',
  },
}

// ── Count-up hook ──────────────────────────────────────────────────────────

function useCountUp(target: number, duration = 700, delay = 0) {
  const [value, setValue] = useState(0)
  useEffect(() => {
    if (target === 0) { setValue(0); return }
    let raf: number
    let startTime: number | null = null
    const timer = setTimeout(() => {
      const tick = (ts: number) => {
        if (!startTime) startTime = ts
        const p = Math.min((ts - startTime) / duration, 1)
        setValue(Math.round((1 - Math.pow(1 - p, 3)) * target))
        if (p < 1) raf = requestAnimationFrame(tick)
      }
      raf = requestAnimationFrame(tick)
    }, delay)
    return () => { clearTimeout(timer); cancelAnimationFrame(raf) }
  }, [target, duration, delay])
  return value
}

// ── Radar hero ─────────────────────────────────────────────────────────────

function RadarHero({ count }: { count: number }) {
  return (
    <div className="relative w-[160px] h-[160px] flex-shrink-0 mx-auto md:mx-0">
      {/* Grid rings */}
      {[0, 1, 2].map(i => (
        <div
          key={i}
          className="absolute rounded-full"
          style={{
            inset:        `${i * 20}px`,
            border:       '1px solid rgba(248,113,113,0.12)',
            boxShadow:    i === 0 ? '0 0 40px rgba(248,113,113,0.06) inset' : 'none',
          }}
        />
      ))}

      {/* Cross-hairs */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="w-full h-px" style={{ background: 'rgba(248,113,113,0.08)' }} />
        <div className="absolute w-px h-full" style={{ background: 'rgba(248,113,113,0.08)' }} />
      </div>

      {/* Rotating sweep */}
      <motion.div
        className="absolute inset-0 rounded-full"
        style={{ background: 'conic-gradient(from 0deg, transparent 80%, rgba(248,113,113,0.22) 100%)' }}
        animate={{ rotate: 360 }}
        transition={{ duration: 3.5, repeat: Infinity, ease: 'linear' }}
      />

      {/* Ping dots (up to 3 shown) */}
      {[
        { top: '20%', left: '65%', delay: 0 },
        { top: '60%', left: '28%', delay: 0.9 },
        { top: '40%', left: '75%', delay: 1.7 },
      ].slice(0, Math.min(count, 3)).map((dot, i) => (
        <motion.div
          key={i}
          className="absolute w-2 h-2 rounded-full"
          style={{
            top:        dot.top,
            left:       dot.left,
            background: 'rgba(248,113,113,0.9)',
            boxShadow:  '0 0 8px rgba(248,113,113,0.8)',
          }}
          animate={{ scale: [1, 1.6, 1], opacity: [0.8, 0.3, 0.8] }}
          transition={{ duration: 2, repeat: Infinity, delay: dot.delay }}
        />
      ))}

      {/* Center count */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[34px] font-bold font-mono tabular-nums leading-none" style={{ color: 'rgba(248,113,113,0.9)' }}>
          {count}
        </span>
        <span className="text-[10px] uppercase tracking-widest mt-1" style={{ color: 'rgba(255,255,255,0.22)' }}>
          active
        </span>
      </div>
    </div>
  )
}

// ── Evidence quote block ───────────────────────────────────────────────────

function EvidenceQuote({ quote, index }: { quote: string; index: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.08, duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="relative pl-5 py-1"
      style={{ borderLeft: '2px solid rgba(255,255,255,0.08)' }}
    >
      <Quote
        size={10}
        className="absolute top-1 left-[-1px] opacity-0"
        style={{ color: 'rgba(255,255,255,0.12)' }}
      />
      <p className="text-[12px] italic leading-relaxed" style={{ color: 'rgba(255,255,255,0.35)' }}>
        "{quote}"
      </p>
    </motion.div>
  )
}

// ── BlindSpotCard ──────────────────────────────────────────────────────────

function BlindSpotCard({
  spot, index, onResolve, isRelapse = false,
}: {
  spot:       BlindSpot
  index:      number
  onResolve?: () => void
  isRelapse?: boolean
}) {
  const [expanded,  setExpanded]  = useState(false)
  const [resolving, setResolving] = useState(false)
  const ref    = useRef(null)
  const inView = useInView(ref, { once: true, margin: '-40px 0px' })

  const cfg      = TYPE_CONFIG[spot.type] ?? TYPE_CONFIG.ignored_pattern
  const Icon     = cfg.icon
  const isHigh   = spot.severity >= 0.6
  const hasEvid  = !!(spot.evidenceQuotes?.length)
  const pct      = Math.round(spot.severity * 100)

  const handleResolve = async () => {
    if (!onResolve || resolving) return
    setResolving(true)
    try { await onResolve() } catch { setResolving(false) }
  }

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 20 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.45, delay: index * 0.06, ease: [0.16, 1, 0.3, 1] }}
      className="group relative rounded-2xl overflow-hidden transition-all duration-300"
      style={{
        background: 'rgba(255,255,255,0.02)',
        border:     `1px solid rgba(255,255,255,0.06)`,
      }}
    >
      {/* Ambient top glow per type */}
      <div
        className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none rounded-2xl"
        style={{ background: `radial-gradient(ellipse 80% 50% at 50% 0%, rgba(${cfg.glow},0.06) 0%, transparent 70%)` }}
      />

      {/* Severity bar — top edge */}
      <div className="absolute top-0 left-0 right-0 h-[2px]" style={{ background: 'rgba(255,255,255,0.03)' }}>
        <motion.div
          className="h-full"
          style={{ background: cfg.bar }}
          initial={{ width: 0 }}
          animate={inView ? { width: `${pct}%` } : {}}
          transition={{ duration: 0.9, delay: index * 0.06 + 0.2, ease: [0.16, 1, 0.3, 1] }}
        />
      </div>

      <div className="px-6 pt-5 pb-5">
        {/* Header */}
        <div className="flex items-start gap-4 mb-4">
          {/* Icon */}
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5"
            style={{ background: cfg.colorDim, border: `1px solid rgba(${cfg.glow},0.18)` }}
          >
            <Icon size={14} style={{ color: cfg.color }} />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <h3 className="text-[14px] font-semibold leading-snug" style={{ color: 'rgba(255,255,255,0.85)' }}>
                    {spot.title}
                  </h3>
                  {isRelapse && (
                    <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full flex-shrink-0"
                      style={{ background: 'rgba(248,113,113,0.12)', color: 'rgba(248,113,113,0.8)', border: '1px solid rgba(248,113,113,0.2)' }}>
                      Relapse
                    </span>
                  )}
                </div>
                <span className="text-[9px] font-semibold uppercase tracking-widest" style={{ color: cfg.color, opacity: 0.6 }}>
                  {cfg.label}
                </span>
              </div>

              {/* Severity badge */}
              <div
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg flex-shrink-0"
                style={{ background: `rgba(${cfg.glow},0.08)`, border: `1px solid rgba(${cfg.glow},0.15)` }}
              >
                {isHigh && (
                  <motion.div
                    animate={{ opacity: [0.6, 1, 0.6] }}
                    transition={{ duration: 1.8, repeat: Infinity }}
                  >
                    <AlertTriangle size={9} style={{ color: cfg.color }} />
                  </motion.div>
                )}
                <span className="text-[11px] font-mono font-bold tabular-nums" style={{ color: cfg.color }}>
                  {pct}%
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Description */}
        <p className="text-[13px] leading-relaxed mb-4" style={{ color: 'rgba(255,255,255,0.42)' }}>
          {spot.description}
        </p>

        {/* Evidence count pill */}
        <div className="flex items-center justify-between">
          <span className="text-[11px]" style={{ color: 'rgba(255,255,255,0.20)' }}>
            {spot.evidenceIds?.length ?? 0} evidence point{(spot.evidenceIds?.length ?? 0) !== 1 ? 's' : ''}
          </span>

          <div className="flex items-center gap-3">
            {onResolve && (
              <motion.button
                onClick={handleResolve}
                disabled={resolving}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="flex items-center gap-1.5 text-[11px] transition-colors"
                style={{ color: 'rgba(52,211,153,0.45)' }}
                onMouseEnter={e => (e.currentTarget.style.color = 'rgba(52,211,153,0.75)')}
                onMouseLeave={e => (e.currentTarget.style.color = 'rgba(52,211,153,0.45)')}
              >
                <CheckCircle2 size={11} />
                {resolving ? 'Resolving…' : 'Resolve'}
              </motion.button>
            )}
            {hasEvid && (
              <motion.button
                onClick={() => setExpanded(v => !v)}
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                className="flex items-center gap-1 text-[11px] transition-colors"
                style={{ color: 'rgba(255,255,255,0.25)' }}
                onMouseEnter={e => (e.currentTarget.style.color = 'rgba(255,255,255,0.55)')}
                onMouseLeave={e => (e.currentTarget.style.color = 'rgba(255,255,255,0.25)')}
              >
                {expanded ? 'Hide quotes' : 'Show quotes'}
                <motion.div animate={{ rotate: expanded ? 180 : 0 }} transition={{ duration: 0.2 }}>
                  <ChevronDown size={10} />
                </motion.div>
              </motion.button>
            )}
          </div>
        </div>

        {/* Evidence quotes — animated reveal */}
        <AnimatePresence>
          {expanded && hasEvid && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden"
            >
              <div
                className="mt-4 pt-4 space-y-3"
                style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}
              >
                {spot.evidenceQuotes!.map((q, qi) => (
                  <EvidenceQuote key={qi} quote={q} index={qi} />
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  )
}

// ── Behavior pattern row ───────────────────────────────────────────────────

function PatternRow({ pattern, index }: { pattern: BehaviorPattern; index: number }) {
  const ref    = useRef(null)
  const inView = useInView(ref, { once: true })
  const maxFreq = 10
  const pct = Math.min((pattern.frequency / maxFreq) * 100, 100)

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, x: -10 }}
      animate={inView ? { opacity: 1, x: 0 } : {}}
      transition={{ duration: 0.35, delay: index * 0.055 }}
      className="py-4"
      style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}
    >
      <div className="flex items-start gap-3">
        <motion.div
          className="w-1.5 h-1.5 rounded-full mt-[7px] flex-shrink-0"
          style={{ background: 'rgba(255,255,255,0.18)' }}
          animate={{ scale: [1, 1.5, 1], opacity: [0.18, 0.45, 0.18] }}
          transition={{ duration: 3 + index * 0.4, repeat: Infinity, delay: index * 0.7 }}
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-3 mb-1">
            <p className="text-[13px] font-medium leading-snug" style={{ color: 'rgba(255,255,255,0.65)' }}>
              {pattern.title}
            </p>
            <span className="text-[10px] font-mono flex-shrink-0 mt-0.5" style={{ color: 'rgba(255,255,255,0.22)' }}>
              ×{pattern.frequency.toFixed(1)}/mo
            </span>
          </div>
          <p className="text-[12px] leading-relaxed mb-2.5" style={{ color: 'rgba(255,255,255,0.30)' }}>
            {pattern.description}
          </p>
          <div className="flex items-center gap-3">
            <div className="flex-1 h-[2px] rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.05)' }}>
              <motion.div
                className="h-full rounded-full"
                style={{ background: 'rgba(255,255,255,0.18)' }}
                initial={{ width: 0 }}
                animate={inView ? { width: `${pct}%` } : {}}
                transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: 0.2 + index * 0.05 }}
              />
            </div>
            <span className="text-[10px] flex-shrink-0" style={{ color: 'rgba(255,255,255,0.16)' }}>
              {pattern.evidenceIds.length} ev.
            </span>
          </div>
        </div>
      </div>
    </motion.div>
  )
}

// ── Empty scanning state ───────────────────────────────────────────────────

function ScanningEmpty() {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="relative w-24 h-24 mb-8">
        {[0, 1, 2].map(i => (
          <div
            key={i}
            className="absolute rounded-full"
            style={{ inset: `${i * 8}px`, border: '1px solid rgba(255,255,255,0.06)' }}
          />
        ))}
        <motion.div
          className="absolute inset-0 rounded-full"
          style={{ background: 'conic-gradient(from 0deg, transparent 80%, rgba(248,113,113,0.15) 100%)' }}
          animate={{ rotate: 360 }}
          transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
        />
        <div className="absolute inset-0 flex items-center justify-center">
          <motion.div
            animate={{ opacity: [0.2, 0.5, 0.2] }}
            transition={{ duration: 2.5, repeat: Infinity }}
          >
            <Scan size={22} style={{ color: 'rgba(255,255,255,0.22)' }} />
          </motion.div>
        </div>
      </div>
      <h3 className="text-[15px] font-semibold mb-2" style={{ color: 'rgba(255,255,255,0.45)' }}>
        No blind spots detected yet
      </h3>
      <p className="text-[13px] leading-relaxed max-w-[320px]" style={{ color: 'rgba(255,255,255,0.24)' }}>
        Keep logging memories. After 10+ reflections, the engine surfaces patterns you may be missing.
      </p>
    </div>
  )
}

// ── Section label ──────────────────────────────────────────────────────────

function SectionLabel({ color, icon: Icon, children }: {
  color: string
  icon:  React.FC<{ size?: number; style?: React.CSSProperties }>
  children: React.ReactNode
}) {
  return (
    <div className="flex items-center gap-2 mb-4">
      <motion.div animate={{ opacity: [0.6, 1, 0.6] }} transition={{ duration: 2, repeat: Infinity }}>
        <Icon size={10} style={{ color }} />
      </motion.div>
      <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color }}>
        {children}
      </p>
    </div>
  )
}

// ── Main page ──────────────────────────────────────────────────────────────

export default function BlindSpots() {
  const {
    blindSpots, patterns, resolvedSpots,
    loadBlindSpots, loadPatterns, loadResolvedSpots, resolveSpot, unresolveSpot,
  } = useTwinStore()
  const [loading,      setLoading]      = useState(false)
  const [resolvedOpen, setResolvedOpen] = useState(false)
  const statsRef  = useRef(null)
  const statsView = useInView(statsRef, { once: true })

  const refresh = async () => {
    setLoading(true)
    await Promise.all([loadBlindSpots(), loadPatterns(), loadResolvedSpots()])
    setLoading(false)
  }

  useEffect(() => { refresh() }, [])

  const resolvedTitles = new Set(resolvedSpots.map(r => r.title))
  const active   = deduplicateBlindSpots(blindSpots.filter(b => !resolvedTitles.has(b.title)))
  const relapses = blindSpots.filter(b => resolvedTitles.has(b.title))

  const high     = [...active.filter(b => b.severity >= 0.6), ...relapses.filter(b => b.severity >= 0.6)]
  const moderate = [...active.filter(b => b.severity < 0.6),  ...relapses.filter(b => b.severity < 0.6)]
  const total    = high.length + moderate.length

  const handleResolve = async (spot: BlindSpot) => {
    await resolveSpot({ title: spot.title, type: spot.type, description: spot.description })
    await loadBlindSpots()
  }

  const cHigh = useCountUp(high.length,     500, 200)
  const cMod  = useCountUp(moderate.length, 500, 280)
  const cPat  = useCountUp(patterns.length, 500, 360)

  return (
    <ProGate
      feature="blind_spots_full"
      title="Blind Spot Detection"
      description="See evidence-based patterns you may be unaware of — cognitive biases, repeated mistakes, and self-contradictions — each cited from your own memories."
      icon={<Eye size={20} className="text-red-400/80" />}
    >
      <div className="h-full overflow-y-auto scrollbar-none">
        <div className="max-w-3xl mx-auto px-5 md:px-8 py-8 space-y-8">

          {/* ── Page header ─────────────────────────────────────────────── */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="flex flex-col md:flex-row md:items-center gap-8 md:gap-12"
          >
            {/* Radar */}
            {(blindSpots.length > 0 || resolvedSpots.length > 0) && (
              <RadarHero count={total} />
            )}

            {/* Copy + controls */}
            <div className="flex-1">
              <p className="text-[10px] font-bold uppercase tracking-widest mb-2" style={{ color: 'rgba(248,113,113,0.7)' }}>
                Pattern Detection
              </p>
              <h1 className="text-[24px] font-bold tracking-tight mb-2" style={{ color: 'rgba(255,255,255,0.88)' }}>
                Blind Spots
              </h1>
              <p className="text-[13px] leading-relaxed mb-5" style={{ color: 'rgba(255,255,255,0.32)' }}>
                Evidence-based patterns you may be repeating, avoiding, or unaware of.
                Never fabricated — every signal is cited from your own words.
              </p>
              <motion.button
                onClick={refresh}
                disabled={loading}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                className="flex items-center gap-2 text-[12px] px-4 py-2 rounded-xl transition-all duration-150"
                style={{
                  background: 'rgba(255,255,255,0.04)',
                  border:     '1px solid rgba(255,255,255,0.07)',
                  color:      'rgba(255,255,255,0.35)',
                }}
              >
                <motion.div
                  animate={{ rotate: loading ? 360 : 0 }}
                  transition={{ duration: 1, repeat: loading ? Infinity : 0, ease: 'linear' }}
                >
                  <RefreshCw size={11} />
                </motion.div>
                Reanalyze
              </motion.button>
            </div>
          </motion.div>

          {/* ── Empty state ──────────────────────────────────────────────── */}
          {!loading && blindSpots.length === 0 && resolvedSpots.length === 0 && <ScanningEmpty />}

          {/* ── Stats strip ─────────────────────────────────────────────── */}
          {(blindSpots.length > 0 || resolvedSpots.length > 0) && (
            <div ref={statsRef} className="grid grid-cols-3 gap-3">
              {[
                { value: statsView ? cHigh : 0, label: 'High severity', accent: 'rgba(248,113,113,0.9)',  glow: '248,113,113' },
                { value: statsView ? cMod  : 0, label: 'Moderate',       accent: 'rgba(251,191,36,0.8)',  glow: '251,191,36' },
                { value: statsView ? cPat  : 0, label: 'Recurring',      accent: 'rgba(255,255,255,0.45)', glow: '' },
              ].map(({ value, label, accent, glow }) => (
                <motion.div
                  key={label}
                  initial={{ opacity: 0, y: 8 }}
                  animate={statsView ? { opacity: 1, y: 0 } : {}}
                  transition={{ duration: 0.4 }}
                  className="relative rounded-2xl px-4 py-4 overflow-hidden"
                  style={{
                    background: 'rgba(255,255,255,0.02)',
                    border:     '1px solid rgba(255,255,255,0.05)',
                  }}
                >
                  {glow && (
                    <div
                      className="pointer-events-none absolute -top-6 -right-6 w-20 h-20 rounded-full opacity-25"
                      style={{ background: `radial-gradient(circle, rgba(${glow},0.4) 0%, transparent 70%)` }}
                    />
                  )}
                  <div className="text-[28px] font-bold font-mono tabular-nums leading-none mb-1" style={{ color: accent }}>
                    {value}
                  </div>
                  <div className="text-[11px]" style={{ color: 'rgba(255,255,255,0.22)' }}>{label}</div>
                </motion.div>
              ))}
            </div>
          )}

          {/* ── High severity ────────────────────────────────────────────── */}
          {high.length > 0 && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}>
              <SectionLabel color="rgba(248,113,113,0.75)" icon={AlertTriangle}>
                High severity · {high.length} signal{high.length !== 1 ? 's' : ''}
              </SectionLabel>
              <div className="space-y-3">
                {high.map((b, i) => (
                  <BlindSpotCard
                    key={b.id} spot={b} index={i}
                    onResolve={() => handleResolve(b)}
                    isRelapse={resolvedTitles.has(b.title)}
                  />
                ))}
              </div>
            </motion.div>
          )}

          {/* ── Moderate ─────────────────────────────────────────────────── */}
          {moderate.length > 0 && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }}>
              <SectionLabel color="rgba(251,191,36,0.6)" icon={Eye}>
                Moderate · {moderate.length} signal{moderate.length !== 1 ? 's' : ''}
              </SectionLabel>
              <div className="space-y-3">
                {moderate.map((b, i) => (
                  <BlindSpotCard
                    key={b.id} spot={b} index={high.length + i}
                    onResolve={() => handleResolve(b)}
                    isRelapse={resolvedTitles.has(b.title)}
                  />
                ))}
              </div>
            </motion.div>
          )}

          {/* ── Behavior patterns ────────────────────────────────────────── */}
          {patterns.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="rounded-2xl overflow-hidden"
              style={{
                background: 'rgba(255,255,255,0.015)',
                border:     '1px solid rgba(255,255,255,0.05)',
              }}
            >
              {/* Top shimmer */}
              <div className="h-px" style={{ background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.05), transparent)' }} />

              <div className="px-6 py-5">
                <div className="flex items-center gap-2 mb-1">
                  <Activity size={10} style={{ color: 'rgba(255,255,255,0.20)' }} />
                  <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: 'rgba(255,255,255,0.20)' }}>
                    Recurring Patterns
                  </p>
                </div>
                <div>
                  {patterns.map((p, i) => (
                    <PatternRow key={p.id} pattern={p} index={i} />
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {/* ── Resolved ─────────────────────────────────────────────────── */}
          {resolvedSpots.length > 0 && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.25 }}>
              <button
                onClick={() => setResolvedOpen(v => !v)}
                className="flex items-center gap-2 mb-3 group"
              >
                <CheckCircle2 size={10} style={{ color: 'rgba(52,211,153,0.45)' }} />
                <p className="text-[10px] font-bold uppercase tracking-widest transition-colors"
                  style={{ color: 'rgba(52,211,153,0.45)' }}
                  onMouseEnter={e => (e.currentTarget.style.color = 'rgba(52,211,153,0.7)')}
                  onMouseLeave={e => (e.currentTarget.style.color = 'rgba(52,211,153,0.45)')}
                >
                  Resolved · {resolvedSpots.length}
                </p>
                <motion.div animate={{ rotate: resolvedOpen ? 180 : 0 }} transition={{ duration: 0.2 }}>
                  <ChevronDown size={10} style={{ color: 'rgba(255,255,255,0.20)' }} />
                </motion.div>
              </button>

              <AnimatePresence>
                {resolvedOpen && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                    className="overflow-hidden space-y-2"
                  >
                    {resolvedSpots.map(r => (
                      <div
                        key={r.title}
                        className="flex items-start justify-between gap-3 px-5 py-3.5 rounded-xl"
                        style={{
                          background: 'rgba(52,211,153,0.03)',
                          border:     '1px solid rgba(52,211,153,0.08)',
                        }}
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-[13px] font-medium leading-snug" style={{ color: 'rgba(255,255,255,0.40)' }}>
                            {r.title}
                          </p>
                          <p className="text-[10px] mt-0.5" style={{ color: 'rgba(255,255,255,0.20)' }}>
                            Resolved {new Date(r.resolvedAt).toLocaleDateString('en-GB', {
                              day: 'numeric', month: 'short', year: 'numeric',
                            })}
                          </p>
                        </div>
                        <motion.button
                          onClick={() => { unresolveSpot(r.title); loadResolvedSpots() }}
                          whileHover={{ scale: 1.06 }}
                          whileTap={{ scale: 0.94 }}
                          className="flex items-center gap-1 text-[10px] flex-shrink-0 transition-colors"
                          style={{ color: 'rgba(255,255,255,0.18)' }}
                          onMouseEnter={e => (e.currentTarget.style.color = 'rgba(255,255,255,0.45)')}
                          onMouseLeave={e => (e.currentTarget.style.color = 'rgba(255,255,255,0.18)')}
                        >
                          <RotateCcw size={9} />
                          Reopen
                        </motion.button>
                      </div>
                    ))}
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
