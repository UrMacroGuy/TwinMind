import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Zap, Swords, ChevronRight, AlertTriangle, Brain, ArrowRight, Lightbulb, X } from 'lucide-react'
import { Textarea } from '@components/ui/Input'
import ConfidenceRing from '@components/ui/ConfidenceRing'
import MemoryCard from '@components/memory/MemoryCard'
import EmptyState from '@components/ui/EmptyState'
import ProGate from '@components/ui/ProGate'
import type { SimulationResult, DebateResult } from '../../../../shared/types'

const EXAMPLE_SCENARIOS = [
  'I have ₹50k and 6 months free. What would future me likely do?',
  'I\'m offered a full-time job at a startup vs staying independent. How would I decide?',
  'I want to start a new project. What pattern would I follow?',
  'I\'m feeling stuck and unmotivated. What would future me do?'
]

const DEBATE_EXAMPLES = [
  'Should I quit my side project and go all-in on this new idea?',
  'Is it worth spending 6 months building an audience before launching?',
  'Should I take on freelance work or focus entirely on my product?'
]

// ─── Shared: input panel ─────────────────────────────────────────────────────

function InputPanel({
  label,
  value,
  onChange,
  onSubmit,
  loading,
  placeholder,
  buttonLabel,
  buttonIcon,
  examples
}: {
  label: string
  value: string
  onChange: (v: string) => void
  onSubmit: () => void
  loading: boolean
  placeholder: string
  buttonLabel: string
  buttonIcon: React.ReactNode
  examples: string[]
}) {
  return (
    <div className="rounded-xl border border-white/[0.05] bg-white/[0.02] p-5">
      <p className="text-[10px] font-semibold uppercase tracking-widest text-white/20 mb-3">{label}</p>

      <textarea
        value={value}
        onChange={e => onChange(e.target.value)}
        onKeyDown={e => {
          if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && value.trim()) onSubmit()
        }}
        rows={4}
        placeholder={placeholder}
        className="w-full bg-white/[0.03] border border-white/[0.06] rounded-lg px-3.5 py-2.5 text-[13px] text-white/68 placeholder:text-white/18 resize-none focus:outline-none focus:border-white/[0.12] focus:bg-white/[0.04] transition-all"
      />

      {/* Example prompts */}
      <div className="mt-3 space-y-1">
        {examples.map((ex, i) => (
          <button
            key={i}
            onClick={() => onChange(ex)}
            className="w-full text-left flex items-start gap-2 px-2.5 py-1.5 rounded-lg text-[11px] text-white/28 hover:text-white/55 hover:bg-white/[0.03] transition-all"
          >
            <ChevronRight size={10} className="flex-shrink-0 mt-0.5" />
            <span>{ex}</span>
          </button>
        ))}
      </div>

      <div className="flex items-center justify-between mt-4 pt-3.5 border-t border-white/[0.04]">
        <span className="text-[10px] text-white/18">⌘↵ to run</span>
        <motion.button
          onClick={onSubmit}
          disabled={loading || !value.trim()}
          whileHover={!loading && value.trim() ? { scale: 1.03, y: -0.5 } : {}}
          whileTap={!loading && value.trim() ? { scale: 0.97 } : {}}
          transition={{ duration: 0.13, ease: [0.16, 1, 0.3, 1] }}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/[0.07] border border-white/[0.10] text-[12px] text-white/65 hover:bg-white/[0.11] hover:text-white/82 disabled:opacity-25 disabled:saturate-0 disabled:pointer-events-none transition-all duration-150"
        >
          {loading ? (
            <>
              <span className="w-3 h-3 rounded-full border border-white/30 border-t-white/80 animate-spin" />
              Running…
            </>
          ) : (
            <>{buttonIcon}{buttonLabel}</>
          )}
        </motion.button>
      </div>
    </div>
  )
}

// ─── Future Simulator result ──────────────────────────────────────────────────

function SimulationOutput({ result }: { result: SimulationResult }) {
  const confidencePct = Math.round(result.confidence * 100)

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-4"
    >
      {/* Confidence + likely action hero */}
      <div className="rounded-xl border border-white/[0.05] bg-white/[0.02] p-5">
        <div className="flex items-start gap-5">
          <ConfidenceRing value={result.confidence} size={72} strokeWidth={2}>
            <span className="text-[15px] font-semibold text-white/80">{confidencePct}</span>
            <span className="text-[8px] text-white/30 uppercase tracking-wide">%</span>
          </ConfidenceRing>

          <div className="flex-1 min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-white/20 mb-2">
              Most Likely Action
            </p>
            <p className="text-[14px] text-white/78 leading-relaxed font-medium">
              {result.likelyAction}
            </p>
          </div>
        </div>
      </div>

      {/* Reasoning */}
      <div className="rounded-xl border border-white/[0.05] bg-white/[0.015] p-5">
        <div className="flex items-center gap-2 mb-3">
          <Brain size={11} className="text-white/28" />
          <p className="text-[10px] font-semibold uppercase tracking-widest text-white/22">
            Reasoning
          </p>
        </div>
        <p className="text-[12px] text-white/48 leading-relaxed">{result.reasoning}</p>
      </div>

      {/* Trait influences */}
      {result.traitInfluences.length > 0 && (
        <div className="rounded-xl border border-white/[0.05] bg-white/[0.015] p-5">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-white/22 mb-4">
            Trait Influences
          </p>
          <div className="space-y-3.5">
            {result.traitInfluences.map((ti, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.06, ease: [0.16, 1, 0.3, 1] }}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[12px] text-white/60 font-medium">{ti.traitName}</span>
                  <span className="text-[11px] font-mono text-white/32">
                    {Math.round(ti.traitValue * 100)}%
                  </span>
                </div>
                <div className="h-[2px] bg-white/[0.06] rounded-full overflow-hidden mb-1.5">
                  <motion.div
                    className="h-full bg-white/35 rounded-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${ti.traitValue * 100}%` }}
                    transition={{ duration: 0.7, delay: i * 0.06 + 0.2, ease: [0.16, 1, 0.3, 1] }}
                  />
                </div>
                <p className="text-[11px] text-white/30 leading-relaxed">{ti.influence}</p>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Alternative path */}
      <div className="rounded-xl border border-amber-900/25 bg-amber-950/10 p-4">
        <div className="flex items-center gap-2 mb-2">
          <AlertTriangle size={11} className="text-amber-400/60" />
          <p className="text-[10px] font-semibold uppercase tracking-widest text-amber-400/50">
            Alternative Path
          </p>
        </div>
        <p className="text-[12px] text-white/42 leading-relaxed">{result.alternativePath}</p>
      </div>

      {/* Evidence memories */}
      {result.evidenceMemories.length > 0 && (
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-widest text-white/18 mb-3">
            Evidence · {result.evidenceMemories.length} memories used
          </p>
          <div className="space-y-2">
            {result.evidenceMemories.slice(0, 3).map((m, i) => (
              <MemoryCard key={m.id} memory={m} compact index={i} />
            ))}
          </div>
        </div>
      )}
    </motion.div>
  )
}

// ─── Debate result ────────────────────────────────────────────────────────────

function DebateOutput({ result }: { result: DebateResult }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-4"
    >
      {/* Confidence header */}
      <div className="flex items-center justify-between px-1">
        <p className="text-[13px] font-medium text-white/65">Model Debate</p>
        <span className="text-[11px] font-mono text-white/30">
          {Math.round(result.confidence * 100)}% confidence
        </span>
      </div>

      {/* Two-column debate */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-white/[0.05] bg-white/[0.015] p-4">
          <p className="text-[9px] font-semibold uppercase tracking-widest text-white/22 mb-3">
            Current You
          </p>
          <div className="space-y-3">
            {result.currentSelf.map((arg, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.08 }}
                className="border-l border-white/[0.06] pl-3"
              >
                <p className="text-[12px] font-medium text-white/58 mb-0.5">{arg.point}</p>
                <p className="text-[11px] text-white/30 leading-relaxed">{arg.reasoning}</p>
              </motion.div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-white/[0.025] p-4">
          <p className="text-[9px] font-semibold uppercase tracking-widest text-white/30 mb-3">
            Future You
          </p>
          <div className="space-y-3">
            {result.futureSelf.map((arg, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: 6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.08 }}
                className="border-l border-white/[0.10] pl-3"
              >
                <p className="text-[12px] font-medium text-white/72 mb-0.5">{arg.point}</p>
                <p className="text-[11px] text-white/38 leading-relaxed">{arg.reasoning}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* Synthesis */}
      <div className="rounded-xl border border-white/[0.05] bg-white/[0.02] p-5">
        <div className="flex items-center gap-2 mb-2.5">
          <Lightbulb size={11} className="text-white/28" />
          <p className="text-[10px] font-semibold uppercase tracking-widest text-white/22">
            Synthesis
          </p>
        </div>
        <p className="text-[12px] text-white/48 leading-relaxed">{result.synthesisNote}</p>
      </div>
    </motion.div>
  )
}

// ─── Tabs ─────────────────────────────────────────────────────────────────────

function FutureSimulatorTab() {
  const [scenario, setScenario] = useState('')
  const [result, setResult] = useState<SimulationResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const simulate = async () => {
    if (!scenario.trim() || loading) return
    setLoading(true)
    setError('')
    setResult(null)
    try {
      const res = await window.api.inference.simulateFuture(scenario.trim())
      setResult(res)
    } catch {
      setError('Simulation failed. Add more reflections to improve results.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-5">
      <InputPanel
        label="Describe the scenario"
        value={scenario}
        onChange={setScenario}
        onSubmit={simulate}
        loading={loading}
        placeholder="What decision, situation, or question do you want to simulate?"
        buttonLabel="Simulate"
        buttonIcon={<Zap size={12} />}
        examples={EXAMPLE_SCENARIOS}
      />

      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2 }}
            className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl border border-red-900/35 bg-red-950/15"
          >
            <div className="flex items-center gap-2">
              <AlertTriangle size={11} className="text-red-400/60 flex-shrink-0" />
              <p className="text-[12px] text-red-400/75">{error}</p>
            </div>
            <button onClick={() => setError('')} className="text-white/20 hover:text-white/50 transition-colors flex-shrink-0">
              <X size={12} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {result && <SimulationOutput result={result} />}
      </AnimatePresence>
    </div>
  )
}

function DebateModeTab() {
  const [topic, setTopic] = useState('')
  const [result, setResult] = useState<DebateResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const runDebate = async () => {
    if (!topic.trim() || loading) return
    setLoading(true)
    setError('')
    setResult(null)
    try {
      const res = await window.api.inference.debate(topic.trim())
      setResult(res)
    } catch {
      setError('Debate failed. Add more reflections for better results.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-5">
      <InputPanel
        label="Decision or topic to debate"
        value={topic}
        onChange={setTopic}
        onSubmit={runDebate}
        loading={loading}
        placeholder="A decision where you feel conflicted…"
        buttonLabel="Start Debate"
        buttonIcon={<Swords size={12} />}
        examples={DEBATE_EXAMPLES}
      />

      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2 }}
            className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl border border-red-900/35 bg-red-950/15"
          >
            <div className="flex items-center gap-2">
              <AlertTriangle size={11} className="text-red-400/60 flex-shrink-0" />
              <p className="text-[12px] text-red-400/75">{error}</p>
            </div>
            <button onClick={() => setError('')} className="text-white/20 hover:text-white/50 transition-colors flex-shrink-0">
              <X size={12} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {result && <DebateOutput result={result} />}
      </AnimatePresence>
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

type Tab = 'simulate' | 'debate'

export default function FutureSimulator() {
  const [tab, setTab] = useState<Tab>('simulate')

  return (
    <ProGate
      feature="future_self"
      title="Future Self Simulator"
      description="Simulate decisions, run inner debates, and ask your future self anything — based on your real behavioral patterns."
      icon={<Zap size={20} className="text-cyan-400/80" />}
    >
    <div className="h-full overflow-y-auto scrollbar-none">
      <div className="p-4 md:p-6 max-w-3xl mx-auto space-y-5">

        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-[15px] font-semibold text-white/80">Future Self</h2>
            <p className="text-[11px] text-white/28 mt-0.5">
              Simulate decisions and run debates between your current and future self.
            </p>
          </div>

          {/* Tab switcher */}
          <div className="flex gap-0.5 p-1 bg-white/[0.03] border border-white/[0.05] rounded-lg">
            {(['simulate', 'debate'] as Tab[]).map(id => (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[11px] font-medium transition-all duration-150 ${
                  tab === id
                    ? 'bg-white/[0.09] text-white/72'
                    : 'text-white/28 hover:text-white/50'
                }`}
              >
                {id === 'simulate' ? <Zap size={10} /> : <Swords size={10} />}
                {id === 'simulate' ? 'Simulate' : 'Debate'}
              </button>
            ))}
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2 }}
          >
            {tab === 'simulate' ? <FutureSimulatorTab /> : <DebateModeTab />}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
    </ProGate>
  )
}
