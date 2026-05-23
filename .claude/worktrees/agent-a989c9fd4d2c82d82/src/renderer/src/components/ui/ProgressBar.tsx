import { motion } from 'framer-motion'

interface ProgressBarProps {
  value: number   // 0–1
  label?: string
  showValue?: boolean
  color?: 'white' | 'green' | 'yellow' | 'red'
  size?: 'sm' | 'md'
  animate?: boolean
}

const GRADIENTS: Record<string, string> = {
  white:  'linear-gradient(90deg, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0.85) 100%)',
  green:  'linear-gradient(90deg, rgba(16,185,129,0.7) 0%, rgba(52,211,153,0.95) 100%)',
  yellow: 'linear-gradient(90deg, rgba(217,119,6,0.7)  0%, rgba(251,191,36,0.95) 100%)',
  red:    'linear-gradient(90deg, rgba(220,38,38,0.7)  0%, rgba(248,113,113,0.95) 100%)',
}

const trackHeights = { sm: 'h-0.5', md: 'h-1' }
const barHeights   = { sm: 'h-0.5', md: 'h-1' }

export default function ProgressBar({
  value,
  label,
  showValue = false,
  color = 'white',
  size = 'md',
  animate = true
}: ProgressBarProps) {
  const pct = Math.round(Math.max(0, Math.min(1, value)) * 100)

  const gradient = color === 'white'
    ? GRADIENTS.white
    : value >= 0.7 ? GRADIENTS.green
    : value >= 0.4 ? GRADIENTS.yellow
    : GRADIENTS.red

  return (
    <div className="flex flex-col gap-1">
      {(label || showValue) && (
        <div className="flex justify-between items-center">
          {label && <span className="text-xs text-text-secondary">{label}</span>}
          {showValue && <span className="text-xs text-text-muted font-mono">{pct}%</span>}
        </div>
      )}
      <div className={`w-full ${trackHeights[size]} bg-bg-hover rounded-full overflow-hidden`}>
        <motion.div
          className={`${barHeights[size]} rounded-full`}
          style={{ background: gradient }}
          initial={animate ? { width: 0 } : { width: `${pct}%` }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
        />
      </div>
    </div>
  )
}
