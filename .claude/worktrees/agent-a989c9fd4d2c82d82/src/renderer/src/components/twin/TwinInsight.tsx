import { motion } from 'framer-motion'
import { TrendingUp, AlertTriangle, Zap, Target, Brain } from 'lucide-react'
import type { Insight } from '../../../../shared/types'

const TYPE_CONFIG = {
  pattern: {
    icon: Brain,
    color: 'text-blue-400',
    bg: 'bg-blue-950/40',
    stroke: '#60a5fa',
    stripe: 'bg-blue-400/30',
    label: 'Pattern'
  },
  growth: {
    icon: TrendingUp,
    color: 'text-emerald-400',
    bg: 'bg-emerald-950/40',
    stroke: '#34d399',
    stripe: 'bg-emerald-400/30',
    label: 'Growth'
  },
  risk: {
    icon: AlertTriangle,
    color: 'text-amber-400',
    bg: 'bg-amber-950/40',
    stroke: '#fbbf24',
    stripe: 'bg-amber-400/30',
    label: 'Risk'
  },
  strength: {
    icon: Target,
    color: 'text-violet-400',
    bg: 'bg-violet-950/40',
    stroke: '#a78bfa',
    stripe: 'bg-violet-400/30',
    label: 'Strength'
  },
  prediction: {
    icon: Zap,
    color: 'text-cyan-400',
    bg: 'bg-cyan-950/40',
    stroke: '#22d3ee',
    stripe: 'bg-cyan-400/30',
    label: 'Prediction'
  }
}

interface TwinInsightProps {
  insight: Insight
  index?: number
}

function MiniConfidenceRing({
  confidence,
  stroke,
  delay
}: {
  confidence: number
  stroke: string
  delay: number
}) {
  const r = 5.5
  const circ = 2 * Math.PI * r
  const offset = circ * (1 - Math.max(0, Math.min(1, confidence)))

  return (
    <svg width="14" height="14" viewBox="0 0 14 14" style={{ flexShrink: 0 }}>
      <circle
        cx="7" cy="7" r={r}
        fill="none"
        stroke="rgba(255,255,255,0.07)"
        strokeWidth="1.5"
      />
      <motion.circle
        cx="7" cy="7" r={r}
        fill="none"
        stroke={stroke}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeDasharray={circ}
        initial={{ strokeDashoffset: circ }}
        animate={{ strokeDashoffset: offset }}
        transition={{ duration: 1.1, delay, ease: [0.16, 1, 0.3, 1] }}
        style={{ rotate: -90, transformOrigin: '7px 7px' }}
      />
    </svg>
  )
}

export default function TwinInsight({ insight, index = 0 }: TwinInsightProps) {
  const config = TYPE_CONFIG[insight.type] ?? TYPE_CONFIG.pattern
  const Icon = config.icon
  const confidencePct = Math.round(insight.confidence * 100)
  const animDelay = index * 0.07

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.38, delay: animDelay, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="relative rounded-xl border border-white/[0.05] bg-white/[0.02] hover:bg-white/[0.035] hover:border-white/[0.08] transition-all duration-200 overflow-hidden">
        {/* Type accent left stripe */}
        <div className={`absolute left-0 top-0 bottom-0 w-[2px] ${config.stripe}`} />

        <div className="pl-4 pr-4 pt-3.5 pb-3">
          {/* Header */}
          <div className="flex items-start gap-2.5 mb-2">
            <div className={`p-1.5 rounded-lg ${config.bg} flex-shrink-0`}>
              <Icon size={11} className={config.color} />
            </div>
            <h3 className="text-[13px] font-medium text-white/85 leading-snug flex-1 min-w-0 pt-0.5">
              {insight.title}
            </h3>
          </div>

          {/* Body */}
          <p className="text-[12px] text-white/50 leading-relaxed mb-3">{insight.body}</p>

          {/* Evidence citation row */}
          <div className="flex items-center gap-2 pt-2.5 border-t border-white/[0.04]">
            <MiniConfidenceRing
              confidence={insight.confidence}
              stroke={config.stroke}
              delay={animDelay + 0.2}
            />
            <span className="text-[11px] font-mono text-white/35">{confidencePct}%</span>

            {insight.evidenceIds.length > 0 && (
              <>
                <span className="text-white/10">·</span>
                <span className="text-[11px] text-white/30">
                  {insight.evidenceIds.length}{' '}
                  {insight.evidenceIds.length === 1 ? 'memory' : 'memories'}
                </span>
              </>
            )}

            <span
              className={`ml-auto text-[9px] font-semibold uppercase tracking-widest ${config.color} opacity-50`}
            >
              {config.label}
            </span>
          </div>
        </div>
      </div>
    </motion.div>
  )
}
