import { motion } from 'framer-motion'
import { ReactNode } from 'react'

interface Action {
  label: string
  description: string
  onClick?: () => void
  href?: string
}

interface EmptyStateProps {
  icon: ReactNode
  title: string
  description: string
  actions?: Action[]
  compact?: boolean
}

export default function EmptyState({
  icon,
  title,
  description,
  actions = [],
  compact = false
}: EmptyStateProps) {
  const orbSize = compact ? 'w-16 h-16' : 'w-24 h-24'
  const ringCount = compact ? 3 : 4

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className={`flex flex-col items-center justify-center text-center select-none ${
        compact ? 'py-10 px-6' : 'py-16 px-8'
      }`}
    >
      {/* Orb with orbital rings */}
      <div className={`relative ${orbSize} mb-6 flex-shrink-0`}>
        {/* Ambient violet glow in center */}
        <div
          className="absolute inset-0 rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(139,92,246,0.08) 0%, transparent 70%)' }}
        />

        {/* Slow rotating outer ring */}
        <motion.div
          className="absolute rounded-full"
          style={{
            inset: '-4px',
            border: '1px dashed rgba(139,92,246,0.12)'
          }}
          animate={{ rotate: 360 }}
          transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
        />

        {/* Pulsing rings — violet gradient */}
        {Array.from({ length: ringCount }).map((_, i) => (
          <motion.div
            key={i}
            className="absolute rounded-full"
            style={{
              inset: `${i * (compact ? 5 : 7)}px`,
              border: `1px solid rgba(${i % 2 === 0 ? '139,92,246' : '56,189,248'},${0.1 - i * 0.018})`
            }}
            animate={{
              opacity: [0.3, 0.75, 0.3],
              scale: [1, 1 + i * 0.008, 1]
            }}
            transition={{
              duration: 3.2 + i * 0.4,
              repeat: Infinity,
              delay: i * 0.5,
              ease: 'easeInOut'
            }}
          />
        ))}

        {/* Floating particle dots — colored orbital motion */}
        {[0, 1, 2].map(i => {
          const r     = compact ? 22 : 34
          const steps = 16
          const baseAngle = (i * 120 * Math.PI) / 180
          const xs = Array.from({ length: steps + 1 }, (_, s) => {
            const a = baseAngle + (s / steps) * Math.PI * 2
            return Math.cos(a) * r
          })
          const ys = Array.from({ length: steps + 1 }, (_, s) => {
            const a = baseAngle + (s / steps) * Math.PI * 2
            return Math.sin(a) * r
          })
          const dotColors = ['rgba(167,139,250,0.55)', 'rgba(56,189,248,0.45)', 'rgba(167,139,250,0.35)']
          return (
            <motion.div
              key={`dot-${i}`}
              className="absolute w-1 h-1 rounded-full"
              style={{
                top: '50%', left: '50%', marginTop: -2, marginLeft: -2,
                background: dotColors[i],
                boxShadow: `0 0 4px ${dotColors[i]}`
              }}
              animate={{ x: xs, y: ys, opacity: [0.2, 0.65, 0.3, 0.65, 0.2] }}
              transition={{
                duration: 8 + i * 1.5,
                repeat: Infinity,
                ease: 'linear',
                delay: (i * (8 + i * 1.5)) / 3
              }}
            />
          )
        })}

        {/* Center icon */}
        <div className="absolute inset-0 flex items-center justify-center text-white/20">
          {icon}
        </div>
      </div>

      <motion.h3
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.12 }}
        className={`font-medium text-white/40 mb-2 ${compact ? 'text-[13px]' : 'text-sm'}`}
      >
        {title}
      </motion.h3>

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.18 }}
        className={`text-white/22 leading-relaxed max-w-[280px] ${compact ? 'text-[11px]' : 'text-xs'}`}
      >
        {description}
      </motion.p>

      {actions.length > 0 && (
        <div className="flex flex-col gap-2 mt-6 w-full max-w-[280px]">
          {actions.map((action, i) => (
            <motion.button
              key={i}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.22 + i * 0.07, ease: [0.16, 1, 0.3, 1] }}
              whileHover={{ y: -1.5, scale: 1.012 }}
              whileTap={{ scale: 0.98 }}
              onClick={action.onClick}
              className={`group text-left px-4 py-3 rounded-xl border transition-all duration-200 cursor-pointer relative overflow-hidden ${
                i === 0
                  ? 'border-white/[0.10] bg-white/[0.04] hover:bg-white/[0.07] hover:border-white/[0.15]'
                  : 'border-white/[0.05] bg-white/[0.02] hover:bg-white/[0.04] hover:border-white/[0.08]'
              }`}
            >
              {i === 0 && (
                <div className="pointer-events-none absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/[0.08] to-transparent" />
              )}
              <p className={`text-[12px] font-medium transition-colors ${
                i === 0 ? 'text-white/62 group-hover:text-white/82' : 'text-white/38 group-hover:text-white/65'
              }`}>
                {action.label}
              </p>
              <p className="text-[11px] text-white/22 mt-0.5">{action.description}</p>
            </motion.button>
          ))}
        </div>
      )}
    </motion.div>
  )
}
