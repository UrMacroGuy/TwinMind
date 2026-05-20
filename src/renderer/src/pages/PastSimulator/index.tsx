import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Rewind, ArrowRight, TrendingUp, ChevronRight } from 'lucide-react'
import { Textarea, Input } from '@components/ui/Input'
import ConfidenceRing from '@components/ui/ConfidenceRing'
import ProGate from '@components/ui/ProGate'
import type { PastSimulationResult } from '../../../../shared/types'

const PERIOD_PRESETS = [
  '2025-Q1', '2025-Q2', '2025-Q3', '2025-Q4',
  '2026-Q1', '2026-Q2', '2026'
]

const SCENARIO_EXAMPLES = [
  'A major career decision I had to make',
  'How would past me have handled a conflict?',
  'What would I have prioritized differently?'
]

// ─── Result display ──────────────────────────────────────────────────────────

function PastSimulationOutput({ result }: { result: PastSimulationResult }) {
  const confidencePct = Math.round(result.confidence * 100)

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-4"
    >
      {/* Confidence header */}
      <div className="flex items-center gap-4 px-1">
        <ConfidenceRing value={result.confidence} size={52} strokeWidth={1.5}>
          <span className="text-[12px] font-semibold text-white/72">{confidencePct}</span>
        </ConfidenceRing>
        <div>
          <p className="text-[13px] font-medium text-white/65">Historical Comparison</p>
          <p className="text-[11px] text-white/28 mt-0.5">
            Based on memories from {result.period}
          </p>
        </div>
      </div>

      {/* Split-panel: past vs present */}
      <div className="grid grid-cols-[1fr_32px_1fr] items-start gap-0">
        {/* Past column */}
        <motion.div
          initial={{ opacity: 0, x: -12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          className="rounded-xl border border-white/[0.05] bg-white/[0.015] p-4"
        >
          <div className="flex items-center gap-1.5 mb-3">
            <div className="w-1.5 h-1.5 rounded-full bg-white/20 flex-shrink-0" />
            <p className="text-[9px] font-semibold uppercase tracking-widest text-white/22">
              {result.period} · Past You
            </p>
          </div>
          <p className="text-[13px] text-white/55 leading-relaxed mb-2.5">
            {result.historicalAction}
          </p>
          <p className="text-[11px] text-white/28 leading-relaxed border-l border-white/[0.06] pl-3">
            {result.historicalReasoning}
          </p>
        </motion.div>

        {/* Arrow divider */}
        <div className="flex items-center justify-center h-full pt-12">
          <ArrowRight size={13} className="text-white/15 flex-shrink-0" />
        </div>

        {/* Present column */}
        <motion.div
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
          className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-4"
        >
          <div className="flex items-center gap-1.5 mb-3">
            <div className="w-1.5 h-1.5 rounded-full bg-white/50 flex-shrink-0" />
            <p className="text-[9px] font-semibold uppercase tracking-widest text-white/35">
              Now · Current You
            </p>
          </div>
          <p className="text-[13px] text-white/78 leading-relaxed mb-2.5">
            {result.currentAction}
          </p>
          <p className="text-[11px] text-white/35 leading-relaxed border-l border-white/[0.10] pl-3">
            {result.currentReasoning}
          </p>
        </motion.div>
      </div>

      {/* What changed */}
      {result.growthDelta.length > 0 && (
        <div className="rounded-xl border border-white/[0.05] bg-white/[0.015] p-5">
          <div className="flex items-center gap-2 mb-3.5">
            <TrendingUp size={11} className="text-emerald-400/60" />
            <p className="text-[10px] font-semibold uppercase tracking-widest text-white/22">
              What Changed
            </p>
          </div>
          <div className="space-y-2.5">
            {result.growthDelta.map((delta, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.07, ease: [0.16, 1, 0.3, 1] }}
                className="flex items-start gap-2.5"
              >
                <ArrowRight size={10} className="text-emerald-400/50 mt-0.5 flex-shrink-0" />
                <span className="text-[12px] text-white/48 leading-relaxed">{delta}</span>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Belief shifts */}
      {result.beliefShifts.length > 0 && (
        <div className="rounded-xl border border-white/[0.05] bg-white/[0.015] p-5">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-white/22 mb-4">
            Belief Shifts
          </p>
          <div className="space-y-4">
            {result.beliefShifts.map((shift, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08, ease: [0.16, 1, 0.3, 1] }}
              >
                <p className="text-[11px] font-medium text-white/35 mb-2">{shift.belief}</p>
                <div className="grid grid-cols-[1fr_20px_1fr] items-start gap-1">
                  <div className="rounded-lg bg-white/[0.02] border border-white/[0.04] px-3 py-2">
                    <p className="text-[9px] text-white/20 uppercase tracking-wide mb-1">Then</p>
                    <p className="text-[11px] text-white/38 leading-relaxed">{shift.then}</p>
                  </div>
                  <div className="flex items-center justify-center pt-5">
                    <ArrowRight size={10} className="text-white/15" />
                  </div>
                  <div className="rounded-lg bg-white/[0.04] border border-white/[0.07] px-3 py-2">
                    <p className="text-[9px] text-white/28 uppercase tracking-wide mb-1">Now</p>
                    <p className="text-[11px] text-white/55 leading-relaxed">{shift.now}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function PastSimulator() {
  const [scenario, setScenario] = useState('')
  const [period, setPeriod] = useState('2025-Q1')
  const [customPeriod, setCustomPeriod] = useState('')
  const [result, setResult] = useState<PastSimulationResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const activePeriod = customPeriod.trim() || period

  const simulate = async () => {
    if (!scenario.trim() || loading) return
    setLoading(true)
    setError('')
    setResult(null)
    try {
      const res = await window.api.inference.simulatePast(scenario.trim(), activePeriod)
      setResult(res)
    } catch {
      setError('Simulation failed. Add memories from the target period to improve accuracy.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <ProGate
      feature="past_self"
      title="Past Self Simulator"
      description="Reconstruct how a past version of you would have thought and decided — then compare with who you are today."
      icon={<Rewind size={20} className="text-indigo-400/80" />}
    >
    <div className="h-full overflow-y-auto scrollbar-none">
      <div className="p-6 max-w-3xl mx-auto space-y-5">

        {/* Header */}
        <div>
          <h2 className="text-[15px] font-semibold text-white/80 flex items-center gap-2">
            <Rewind size={13} className="text-white/28" />
            Past Self Simulator
          </h2>
          <p className="text-[11px] text-white/28 mt-0.5">
            Reconstruct how a past version of you would have thought — then compare with today.
          </p>
        </div>

        {/* Input panel */}
        <div className="rounded-xl border border-white/[0.05] bg-white/[0.02] p-5 space-y-4">
          {/* Period selector */}
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-widest text-white/20 mb-2.5">
              Select Period
            </p>
            <div className="flex flex-wrap gap-1.5 mb-2.5">
              {PERIOD_PRESETS.map(p => (
                <button
                  key={p}
                  onClick={() => { setPeriod(p); setCustomPeriod('') }}
                  className={`px-2.5 py-1 text-[11px] rounded-lg border transition-all duration-150 ${
                    period === p && !customPeriod
                      ? 'bg-white/[0.10] border-white/[0.16] text-white/75'
                      : 'bg-white/[0.02] border-white/[0.05] text-white/30 hover:bg-white/[0.05] hover:text-white/55 hover:border-white/[0.09]'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
            <Input
              placeholder="Or type custom: 2024-Q3, 2025-06…"
              value={customPeriod}
              onChange={e => setCustomPeriod(e.target.value)}
            />
          </div>

          {/* Scenario */}
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-widest text-white/20 mb-2.5">
              Scenario
            </p>
            <textarea
              value={scenario}
              onChange={e => setScenario(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && scenario.trim()) simulate()
              }}
              rows={3}
              placeholder="What decision or situation would past-you have faced?"
              className="w-full bg-white/[0.03] border border-white/[0.06] rounded-lg px-3.5 py-2.5 text-[13px] text-white/68 placeholder:text-white/18 resize-none focus:outline-none focus:border-white/[0.12] focus:bg-white/[0.04] transition-all"
            />

            {/* Example prompts */}
            <div className="mt-2 space-y-1">
              {SCENARIO_EXAMPLES.map((ex, i) => (
                <button
                  key={i}
                  onClick={() => setScenario(ex)}
                  className="w-full text-left flex items-center gap-2 px-2.5 py-1 rounded-lg text-[11px] text-white/25 hover:text-white/50 hover:bg-white/[0.03] transition-all"
                >
                  <ChevronRight size={9} className="flex-shrink-0" />
                  {ex}
                </button>
              ))}
            </div>
          </div>

          {/* Submit */}
          <div className="flex items-center justify-between pt-1 border-t border-white/[0.04]">
            <span className="text-[10px] text-white/18">⌘↵ to run</span>
            <button
              onClick={simulate}
              disabled={loading || !scenario.trim()}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/[0.07] border border-white/[0.10] text-[12px] text-white/62 hover:bg-white/[0.11] hover:text-white/80 disabled:opacity-30 transition-all"
            >
              {loading ? (
                <>
                  <span className="w-3 h-3 rounded-full border border-white/30 border-t-white/80 animate-spin" />
                  Running…
                </>
              ) : (
                <>
                  <Rewind size={12} />
                  Simulate ({activePeriod})
                </>
              )}
            </button>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="px-4 py-3 rounded-xl border border-red-900/35 bg-red-950/15">
            <p className="text-[12px] text-red-400/80">{error}</p>
          </div>
        )}

        {/* Result */}
        <AnimatePresence>
          {result && <PastSimulationOutput result={result} />}
        </AnimatePresence>
      </div>
    </div>
    </ProGate>
  )
}
