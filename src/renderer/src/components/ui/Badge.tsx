import { ReactNode } from 'react'

type BadgeVariant = 'default' | 'positive' | 'negative' | 'warning' | 'accent'

const variants: Record<BadgeVariant, string> = {
  default: 'bg-bg-hover text-text-secondary border-border-primary',
  positive: 'bg-green-950/60 text-green-400 border-green-900/40',
  negative: 'bg-red-950/60 text-red-400 border-red-900/40',
  warning: 'bg-yellow-950/60 text-yellow-400 border-yellow-900/40',
  accent: 'bg-white/10 text-white border-white/20'
}

interface BadgeProps {
  children: ReactNode
  variant?: BadgeVariant
  className?: string
}

export default function Badge({ children, variant = 'default', className = '' }: BadgeProps) {
  return (
    <span className={`
      inline-flex items-center gap-1 px-2 py-0.5
      text-xs font-medium rounded-md border
      ${variants[variant]}
      ${className}
    `}>
      {children}
    </span>
  )
}

export function EmotionBadge({ score }: { score: number }) {
  const variant = score > 0.2 ? 'positive' : score < -0.2 ? 'negative' : 'default'
  const label = score > 0.2 ? 'Positive' : score < -0.2 ? 'Negative' : 'Neutral'
  return <Badge variant={variant}>{label}</Badge>
}

export function ConfidenceBadge({ confidence }: { confidence: number }) {
  const variant = confidence >= 0.7 ? 'positive' : confidence >= 0.4 ? 'warning' : 'default'
  return <Badge variant={variant}>{Math.round(confidence * 100)}% confidence</Badge>
}
