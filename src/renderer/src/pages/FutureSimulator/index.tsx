import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Zap, Swords, ChevronRight, AlertTriangle,
  Brain, Lightbulb, X, ArrowRight, Sparkles
} from 'lucide-react'
import MemoryCard from '@components/memory/MemoryCard'
import ConfidenceRing from '@components/ui/ConfidenceRing'
import ProGate from '@components/ui/ProGate'
import type { SimulationResult, DebateResult } from '../../../../shared/types'

const SIMULATE_EXAMPLES = [
  "I have ₹50k and 6 months free. What would future me likely do?",
  "I'm offered a full-time job at a startup vs staying independent.",
  "I want to start a new project. What pattern would I follow?",
  "I'm feeling stuck and unmotivated. What would future me do?",
]

const DEBATE_EXAMPLES = [
  "Should I quit my side project and go all-in on this new idea?",
  "Is it worth spending 6 months building an audience before launching?",
  "Should I take on freelance work or focus entirely on my product?",
]

type Mode = 'simulate' | 'debate'

function fmt(v: number) { return `${Math.round(v * 100)}%` }

// ── Result: Simulation ─────────────────────────────────────────────────────────

function SimulationOutput({ result }: { result: SimulationResult }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="h-full overflow-y-auto scrollbar-none p-8 space-y-5"
    >
      {/* Hero: confidence + likely action */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="rounded-2xl border border-cyan-500/[0.12] bg-cyan-950/[0.08] p-6 relative overflow-hidden"
      >
        <div className="pointer-events-none absolute -top-10 -right-10 w-40 h-40 rounded-full opacity-15"
          style={{ background: 'radial-gradient(circle, rgba(34,211,238,0.4) 0%, transparent 70%)' }}
        />
        <div className="pointer-events-none absolute top-0 left-0 right-0 h-px"
          style={{ background: 'linear-gradient(90deg, transparent 0%, rgba(34,211,238,0.2) 50%, transparent 100%)' }}
        />
        <div className="flex items-start gap-5">
          <div className="relative flex-shrink-0">
            <div className="absolute -inset-2 rounded-full opacity-20"
              style={{ background: 'radial-gradient(circle, rgba(34,211,238,0.5) 0%, transparent 70%)' }}
            />
            <ConfidenceRing value={result.confidence} size={68} strokeWidth={2}>
              <span className="text-[14px] font-bold text-white/85">{Math.round(result.confidence * 100)}</span>
              <span className="text-[8px] text-white/35 uppercase tracking-wide">%</span>
            </ConfidenceRing>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[9.5px] font-semibold uppercase tracking-[0.18em] text-cyan-400/55 mb-2">
              Most Likely Action
            </p>
            <p className="text-[15px] text-white/85 leading-relaxed font-medium">
              {result.likelyAction}
            </p>
          </div>
        </div>
      </motion.div>

      {/* Reasoning */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
        className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-5"
      >
        <div className="flex items-center gap-2 mb-3">
          <Brain size={11} className="text-white/30" />
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.15em] text-white/25">
            Reasoning
          </p>
        </div>
        <p className="text-[12.5px] text-white/50 leading-relaxed">{result.reasoning}</p>
      </motion.div>

      {/* Trait influences */}
      {result.traitInfluences.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
          className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-5"
        >
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.15em] text-white/25 mb-4">
            Trait Influences
          </p>
          <div className="space-y-4">
            {result.traitInfluences.map((ti, i) => (
              <motion.div key={i} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[12px] text-white/62 font-medium">{ti.traitName}</span>
                  <span className="text-[10px] font-mono text-cyan-400/60">{fmt(ti.traitValue)}</span>
                </div>
                <div className="h-[2px] bg-white/[0.06] rounded-full overflow-hidden mb-1.5">
                  <motion.div
                    className="h-full rounded-full"
                    style={{ background: 'linear-gradient(90deg, rgba(6,182,212,0.5) 0%, rgba(34,211,238,0.8) 100%)' }}
                    initial={{ width: 0 }}
                    animate={{ width: `${ti.traitValue * 100}%` }}
                    transition={{ duration: 0.7, delay: i * 0.06 + 0.2, ease: [0.16, 1, 0.3, 1] }}
                  />
                </div>
                <p className="text-[11px] text-white/30 leading-relaxed">{ti.influence}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Alternative path */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
        className="rounded-xl border border-amber-900/25 bg-amber-950/[0.08] p-4"
      >
        <div className="flex items-center gap-2 mb-2">
          <AlertTriangle size={10} className="text-amber-400/55" />
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.15em] text-amber-400/45">
            Alternative Path
          </p>
        </div>
        <p className="text-[12px] text-white/42 leading-relaxed">{result.alternativePath}</p>
      </motion.div>

      {/* Evidence memories */}
      {result.evidenceMemories.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.24 }}
        >
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.15em] text-white/18 mb-3">
            Evidence · {result.evidenceMemories.length} reflections used
          </p>
          <div className="space-y-2">
            {result.evidenceMemories.slice(0, 3).map((m, i) => (
              <MemoryCard key={m.id} memory={m} compact index={i} />
            ))}
          </div>
        </motion.div>
      )}
    </motion.div>
  )
}

// ── Result: Debate ─────────────────────────────────────────────────────────────

function DebateOutput({ result }: { result: DebateResult }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
      className="h-full overflow-y-auto scrollbar-none p-8 space-y-5"
    >
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between"
      >
        <p className="text-[14px] font-semibold text-white/70">Model Debate</p>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-white/[0.07] bg-white/[0.03]">
          <div className="w-1.5 h-1.5 rounded-full bg-cyan-400/60" />
          <span className="text-[10.5px] font-mono text-white/35">{fmt(result.confidence)} confidence</span>
        </div>
      </motion.div>

      {/* Two-column debate */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.07 }}
        className="grid grid-cols-2 gap-3"
      >
        <div className="rounded-xl border border-white/[0.06] bg-white/[0.015] p-5">
          <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-white/22 mb-4">Current You</p>
          <div className="space-y-4">
            {result.currentSelf.map((arg, i) => (
              <motion.div key={i} initial={{ opacity: 0, x: -4 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.07 }}
                className="border-l-2 border-white/[0.07] pl-3"
              >
                <p className="text-[12px] font-medium text-white/58 mb-0.5">{arg.point}</p>
                <p className="text-[11px] text-white/28 leading-relaxed">{arg.reasoning}</p>
              </motion.div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-cyan-500/[0.12] bg-cyan-950/[0.05] p-5 relative overflow-hidden">
          <div className="pointer-events-none absolute -bottom-8 -right-8 w-24 h-24 rounded-full opacity-10"
            style={{ background: 'radial-gradient(circle, rgba(34,211,238,0.4) 0%, transparent 70%)' }}
          />
          <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-cyan-400/50 mb-4">Future You</p>
          <div className="space-y-4">
            {result.futureSelf.map((arg, i) => (
              <motion.div key={i} initial={{ opacity: 0, x: 4 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.07 }}
                className="border-l-2 border-cyan-500/25 pl-3"
              >
                <p className="text-[12px] font-medium text-white/72 mb-0.5">{arg.point}</p>
                <p className="text-[11px] text-white/38 leading-relaxed">{arg.reasoning}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Synthesis */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-5"
      >
        <div className="flex items-center gap-2 mb-3">
          <Lightbulb size={11} className="text-amber-400/60" />
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.15em] text-white/25">Synthesis</p>
        </div>
        <p className="text-[12.5px] text-white/50 leading-relaxed">{result.synthesisNote}</p>
      </motion.div>
    </motion.div>
  )
}

// ── Right-panel empty state ────────────────────────────────────────────────────

function EmptyRight({ mode }: { mode: Mode }) {
  return (
    <div className="h-full flex flex-col items-center justify-center px-8 relative overflow-hidden">
      {/* Orbital decoration */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-20">
        {[80, 120, 160].map((r, i) => (
          <motion.div
            key={i}
            className="absolute rounded-full border border-cyan-400/20"
            style={{ width: r * 2, height: r * 2 }}
            animate={{ rotate: i % 2 === 0 ? 360 : -360 }}
            transition={{ duration: 20 + i * 8, repeat: Infinity, ease: 'linear' }}
          />
        ))}
        <div className="w-24 h-24 rounded-full border border-dashed border-cyan-400/15"
          style={{ background: 'radial-gradient(circle, rgba(34,211,238,0.06) 0%, transparent 70%)' }}
        />
      </div>

      {/* Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 h-72 rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(34,211,238,0.05) 0%, transparent 60%)' }}
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 text-center max-w-xs"
      >
        <div className="mb-5 flex justify-center">
          <div className="p-3.5 rounded-xl border border-cyan-500/15 bg-cyan-950/10">
            {mode === 'simulate' ? <Zap size={20} className="text-cyan-400/70" /> : <Swords size={20} className="text-cyan-400/70" />}
          </div>
        </div>
        <h3 className="text-[15px] font-semibold text-white/45 mb-2" style={{ letterSpacing: '-0.02em' }}>
          {mode === 'simulate' ? 'Your future self is waiting' : 'Start the debate'}
        </h3>
        <p className="text-[12px] text-white/22 leading-relaxed">
          {mode === 'simulate'
            ? 'Describe a scenario and Orivane will simulate how your future self would respond based on your real patterns.'
            : 'Enter a decision you feel conflicted about and watch your current and future self debate it.'}
        </p>
      </motion.div>
    </div>
  )
}

// ── Unified page ───────────────────────────────────────────────────────────────

export default function FutureSimulator() {
  const [mode, setMode] = useState<Mode>('simulate')
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [simResult, setSimResult] = useState<SimulationResult | null>(null)
  const [debResult, setDebResult] = useState<DebateResult | null>(null)

  const hasResult = mode === 'simulate' ? !!simResult : !!debResult
  const examples  = mode === 'simulate' ? SIMULATE_EXAMPLES : DEBATE_EXAMPLES

  const handleMode = (m: Mode) => {
    setMode(m)
    setInput('')
    setError('')
  }

  const run = async () => {
    if (!input.trim() || loading) return
    setLoading(true)
    setError('')
    try {
      if (mode === 'simulate') {
        const res = await window.api.inference.simulateFuture(input.trim())
        setSimResult(res)
        setDebResult(null)
      } else {
        const res = await window.api.inference.debate(input.trim())
        setDebResult(res)
        setSimResult(null)
      }
    } catch {
      setError(mode === 'simulate'
        ? 'Simulation failed. Add more reflections to improve results.'
        : 'Debate failed. Add more reflections for better results.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <ProGate
      feature="future_self"
      title="Future Self Simulator"
      description="Simulate decisions, run inner debates, and ask your future self anything — based on your real behavioral patterns."
      icon={<Zap size={20} className="text-cyan-400/80" />}
    >
      <div className="h-full flex overflow-hidden">

        {/* ── LEFT PANEL (input) ────────────────────────────────────────── */}
        <div
          className="w-[360px] flex-shrink-0 flex flex-col h-full overflow-hidden"
          style={{ borderRight: '1px solid rgba(255,255,255,0.05)', background: 'rgba(4,8,14,0.6)' }}
        >
          {/* Cyan ambient top */}
          <div className="pointer-events-none absolute top-0 left-0 w-80 h-48 opacity-10 z-0"
            style={{ background: 'radial-gradient(ellipse at top left, rgba(34,211,238,0.3) 0%, transparent 70%)' }}
          />

          <div className="flex-1 overflow-y-auto scrollbar-none p-7 relative z-10">

            {/* Header */}
            <div className="mb-8">
              <div className="flex items-center gap-2 mb-5">
                <div className="p-1.5 rounded-lg border border-cyan-500/20 bg-cyan-950/20">
                  <Sparkles size={12} className="text-cyan-400/80" />
                </div>
                <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/25">Futures</span>
              </div>
              <h1
                className="text-[24px] font-bold leading-tight mb-1"
                style={{ letterSpacing: '-0.035em', color: 'rgba(255,255,255,0.82)' }}
              >
                What would your
              </h1>
              <h1
                className="text-[24px] font-bold leading-tight"
                style={{
                  letterSpacing: '-0.035em',
                  background: 'linear-gradient(90deg, rgba(34,211,238,0.9) 0%, rgba(125,211,252,0.65) 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                future self decide?
              </h1>
              <p className="text-[11.5px] text-white/25 mt-3 leading-relaxed">
                Your patterns, simulated forward. Grounded in what you've actually written.
              </p>
            </div>

            {/* Mode tabs */}
            <div className="flex gap-1.5 p-1 rounded-xl border border-white/[0.06] bg-white/[0.025] mb-5">
              {(['simulate', 'debate'] as Mode[]).map(m => (
                <button
                  key={m}
                  onClick={() => handleMode(m)}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-[9px] text-[11px] font-medium transition-all duration-150 ${
                    mode === m
                      ? 'bg-white/[0.09] text-white/80 border border-white/[0.10]'
                      : 'text-white/28 hover:text-white/50'
                  }`}
                >
                  {m === 'simulate' ? <Zap size={10} /> : <Swords size={10} />}
                  {m === 'simulate' ? 'Simulate' : 'Debate'}
                </button>
              ))}
            </div>

            {/* Textarea */}
            <div className="relative mb-4">
              <textarea
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && input.trim()) run() }}
                rows={5}
                placeholder={mode === 'simulate'
                  ? 'Describe a scenario, decision, or situation…'
                  : 'A decision where you feel conflicted…'}
                className="w-full rounded-xl border border-white/[0.07] bg-white/[0.03] px-4 py-3.5 text-[13px] text-white/70 placeholder:text-white/18 resize-none focus:outline-none focus:border-cyan-500/30 focus:bg-white/[0.04] transition-all leading-relaxed"
                style={{ fontFamily: 'inherit' }}
              />
              {input.length > 0 && (
                <button
                  onClick={() => setInput('')}
                  className="absolute top-3 right-3 p-1 rounded-md text-white/20 hover:text-white/45 transition-colors"
                >
                  <X size={10} />
                </button>
              )}
            </div>

            {/* Error */}
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="flex items-start gap-2 px-3.5 py-3 rounded-xl border border-red-900/35 bg-red-950/15 mb-4"
                >
                  <AlertTriangle size={11} className="text-red-400/60 flex-shrink-0 mt-0.5" />
                  <p className="text-[11.5px] text-red-400/75 leading-relaxed flex-1">{error}</p>
                  <button onClick={() => setError('')} className="text-white/18 hover:text-white/40 transition-colors flex-shrink-0">
                    <X size={10} />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Submit */}
            <motion.button
              onClick={run}
              disabled={loading || !input.trim()}
              whileHover={!loading && input.trim() ? { scale: 1.02, y: -1 } : {}}
              whileTap={!loading && input.trim() ? { scale: 0.97 } : {}}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-[13px] font-medium transition-all duration-200 relative overflow-hidden disabled:opacity-25 disabled:pointer-events-none"
              style={{
                background: 'linear-gradient(135deg, rgba(6,182,212,0.18) 0%, rgba(34,211,238,0.12) 100%)',
                border: '1px solid rgba(34,211,238,0.2)',
                color: 'rgba(34,211,238,0.85)',
              }}
            >
              <div className="absolute inset-0 opacity-0 hover:opacity-100 transition-opacity duration-300 pointer-events-none"
                style={{ background: 'linear-gradient(135deg, rgba(34,211,238,0.08) 0%, transparent 100%)' }}
              />
              {loading ? (
                <>
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                    className="w-3.5 h-3.5 rounded-full border border-cyan-400/30 border-t-cyan-400/80"
                  />
                  <span>Running…</span>
                </>
              ) : (
                <>
                  {mode === 'simulate' ? <Zap size={13} /> : <Swords size={13} />}
                  <span>{mode === 'simulate' ? 'Simulate' : 'Start Debate'}</span>
                  <ArrowRight size={11} className="opacity-60" />
                </>
              )}
            </motion.button>

            {/* Example prompts */}
            <div className="mt-6">
              <p className="text-[9.5px] uppercase tracking-[0.16em] text-white/15 font-semibold mb-3">Try these</p>
              <div className="space-y-1">
                {examples.map((ex, i) => (
                  <motion.button
                    key={i}
                    onClick={() => setInput(ex)}
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.04 }}
                    className="w-full text-left flex items-start gap-2 px-2.5 py-2 rounded-lg text-[11px] text-white/25 hover:text-white/50 hover:bg-white/[0.03] transition-all group"
                  >
                    <ChevronRight size={9} className="flex-shrink-0 mt-0.5 group-hover:text-cyan-400/50 transition-colors" />
                    <span>{ex}</span>
                  </motion.button>
                ))}
              </div>
            </div>
          </div>

          {/* Bottom hint */}
          <div className="px-7 py-4 border-t border-white/[0.04] flex items-center justify-between">
            <span className="text-[10px] text-white/15">⌘↵ to run</span>
            <span className="text-[10px] text-white/12">NVIDIA powered</span>
          </div>
        </div>

        {/* ── RIGHT PANEL (result) ───────────────────────────────────────── */}
        <div className="flex-1 min-w-0 h-full overflow-hidden relative">
          {/* Subtle background gradient */}
          <div className="absolute inset-0 pointer-events-none"
            style={{ background: 'radial-gradient(ellipse at 70% 30%, rgba(34,211,238,0.025) 0%, transparent 60%)' }}
          />

          <AnimatePresence mode="wait">
            {!hasResult ? (
              <motion.div key="empty" className="h-full" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <EmptyRight mode={mode} />
              </motion.div>
            ) : mode === 'simulate' && simResult ? (
              <motion.div key="sim-result" className="h-full" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <SimulationOutput result={simResult} />
              </motion.div>
            ) : debResult ? (
              <motion.div key="deb-result" className="h-full" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <DebateOutput result={debResult} />
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </div>
    </ProGate>
  )
}
