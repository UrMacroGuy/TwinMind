import { ReactNode, CSSProperties } from 'react'
import { motion } from 'framer-motion'

type DiscoveryType = 'insight' | 'pattern' | 'reflection' | 'observation' | 'signal'

interface Props {
  title: string
  subtitle?: string
  type?: DiscoveryType
  children: ReactNode
}

const TYPE_CONFIG: Record<DiscoveryType, { label: string; color: string; symbol: string }> = {
  insight:     { label: 'Insight',           color: '#8B6914', symbol: '◈' },
  pattern:     { label: 'Pattern Detected',  color: '#2B4870', symbol: '◉' },
  reflection:  { label: 'Reflection',        color: '#8B2828', symbol: '◇' },
  observation: { label: 'Observation',       color: '#2D5A3D', symbol: '○' },
  signal:      { label: 'Signal',            color: '#6B3D8B', symbol: '◈' },
}

export function DiscoveryPage({ title, subtitle, type = 'insight', children }: Props) {
  const cfg = TYPE_CONFIG[type]

  return (
    <motion.div
      className="absolute inset-0 flex flex-col overflow-hidden"
      style={{
        background: 'var(--paper-aged)',
        fontFamily: 'var(--font-serif)',
      }}
      initial={{ opacity: 0, scale: 0.992 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
    >
      {/* Dog-ear corner fold — signals this is a special inserted page */}
      <div
        className="absolute top-0 right-0 pointer-events-none"
        style={{
          width: 26,
          height: 26,
          background: `linear-gradient(225deg, var(--paper-cool) 50%, transparent 50%)`,
          boxShadow: '-2px 2px 6px rgba(0,0,0,0.09)',
          zIndex: 2,
        }}
      />

      {/* Header area */}
      <div
        className="flex-shrink-0 px-10 pt-8 pb-6"
        style={{ borderBottom: '1px solid rgba(100,80,60,0.12)' }}
      >
        {/* Discovery type badge */}
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '3px 10px',
            marginBottom: 14,
            fontFamily: 'var(--font-serif)',
            fontSize: 9,
            letterSpacing: '0.20em',
            textTransform: 'uppercase',
            color: cfg.color,
            background: `${cfg.color}0F`,
            border: `1px solid ${cfg.color}28`,
            borderRadius: 2,
          } as CSSProperties}
        >
          <span style={{ fontSize: 10 }}>{cfg.symbol}</span>
          {cfg.label}
        </div>

        {/* Title */}
        <h2
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 20,
            fontWeight: 500,
            color: 'var(--ink-dark)',
            lineHeight: 1.3,
            letterSpacing: '-0.01em',
          }}
        >
          {title}
        </h2>

        {subtitle && (
          <p
            style={{
              fontFamily: 'var(--font-serif)',
              fontSize: 12.5,
              fontStyle: 'italic',
              color: 'var(--ink-mid)',
              lineHeight: 1.65,
              marginTop: 8,
            }}
          >
            {subtitle}
          </p>
        )}
      </div>

      {/* Body */}
      <div
        className="flex-1 overflow-y-auto px-10 py-8 scrollbar-none book-surface"
        style={{ color: 'var(--ink-dark)' }}
      >
        {children}
      </div>
    </motion.div>
  )
}
