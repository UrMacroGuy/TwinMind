import { motion } from 'framer-motion'
import { useId } from 'react'

interface ConfidenceRingProps {
  value: number      // 0.0–1.0
  size?: number
  strokeWidth?: number
  children?: React.ReactNode
}

/* Apple monochrome: single clean white arc, no colors */
const ARC_START = 'rgba(255,255,255,0.88)'
const ARC_END   = 'rgba(255,255,255,0.40)'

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

  const gradientId = `ring-gradient-${uid}`

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg
        width={size}
        height={size}
        style={{ transform: 'rotate(-90deg)', position: 'absolute', inset: 0 }}
      >
        <defs>
          <linearGradient id={gradientId} x1="1" y1="0" x2="0" y2="1">
            <stop offset="0%"   stopColor={ARC_START} />
            <stop offset="100%" stopColor={ARC_END} />
          </linearGradient>
        </defs>

        {/* Background track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth={strokeWidth}
        />

        {/* Progress arc — single white */}
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
        />
      </svg>

      <div className="relative z-10 flex flex-col items-center justify-center">
        {children}
      </div>
    </div>
  )
}
