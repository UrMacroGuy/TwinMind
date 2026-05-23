import { motion } from 'framer-motion'
import { useId } from 'react'

interface ConfidenceRingProps {
  value: number      // 0.0–1.0
  size?: number
  strokeWidth?: number
  children?: React.ReactNode
}

function getArcColors(value: number): [string, string, string] {
  if (value > 0.65) return ['rgba(110,231,183,0.95)', 'rgba(52,211,153,0.50)', 'rgba(52,211,153,0.08)']
  if (value > 0.3)  return ['rgba(252,211,77,0.95)',  'rgba(251,191,36,0.50)', 'rgba(251,191,36,0.08)']
  return ['rgba(255,255,255,0.75)', 'rgba(255,255,255,0.30)', 'rgba(255,255,255,0.04)']
}

export default function ConfidenceRing({
  value,
  size = 120,
  strokeWidth = 2,
  children
}: ConfidenceRingProps) {
  const uid = useId().replace(/:/g, '')
  const radius = (size - strokeWidth * 2) / 2 - 2
  const circumference = 2 * Math.PI * radius
  const clampedValue = Math.max(0, Math.min(1, value))
  const offset = circumference * (1 - clampedValue)

  const [arcStart, arcEnd, glowColor] = getArcColors(clampedValue)
  const gradientId = `ring-gradient-${uid}`
  const filterId = `ring-glow-${uid}`
  const glowRadius = radius + strokeWidth + 4

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg
        width={size}
        height={size}
        style={{ transform: 'rotate(-90deg)', position: 'absolute', inset: 0 }}
      >
        <defs>
          <linearGradient id={gradientId} x1="1" y1="0" x2="0" y2="1">
            <stop offset="0%"   stopColor={arcStart} />
            <stop offset="100%" stopColor={arcEnd} />
          </linearGradient>

          <filter id={filterId} x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Outer ambient glow ring */}
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={glowRadius}
          fill="none"
          stroke={glowColor}
          strokeWidth={strokeWidth + 6}
          strokeLinecap="round"
          strokeDasharray={2 * Math.PI * glowRadius}
          initial={{ strokeDashoffset: 2 * Math.PI * glowRadius }}
          animate={{ strokeDashoffset: 2 * Math.PI * glowRadius * (1 - clampedValue) }}
          transition={{ duration: 1.3, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
        />

        {/* Background track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.05)"
          strokeWidth={strokeWidth}
        />

        {/* Rotating shimmer on track */}
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.025)"
          strokeWidth={strokeWidth}
          strokeDasharray={`${circumference * 0.12} ${circumference * 0.88}`}
          animate={{ strokeDashoffset: [0, -circumference] }}
          transition={{ duration: 7, repeat: Infinity, ease: 'linear' }}
        />

        {/* Progress arc */}
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          filter={`url(#${filterId})`}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.3, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
        />
      </svg>

      <div className="relative z-10 flex flex-col items-center justify-center">
        {children}
      </div>
    </div>
  )
}
