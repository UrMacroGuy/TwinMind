import { motion } from 'framer-motion'

interface SkeletonProps {
  className?: string
  width?: string | number
  height?: string | number
  rounded?: string
}

export function Skeleton({ className = '', width, height, rounded = 'rounded-lg' }: SkeletonProps) {
  return (
    <div
      className={`relative overflow-hidden bg-white/[0.035] ${rounded} ${className}`}
      style={{ width, height }}
    >
      <motion.div
        className="absolute inset-0 -translate-x-full"
        style={{
          background: 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.055) 40%, rgba(255,255,255,0.09) 50%, rgba(255,255,255,0.055) 60%, transparent 100%)'
        }}
        animate={{ x: ['-100%', '200%'] }}
        transition={{ duration: 1.8, repeat: Infinity, ease: [0.4, 0, 0.6, 1], repeatDelay: 0.4 }}
      />
    </div>
  )
}

export function SkeletonText({ lines = 3, className = '' }: { lines?: number; className?: string }) {
  return (
    <div className={`space-y-2 ${className}`}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} height={11} width={i === lines - 1 ? '58%' : `${90 - i * 6}%`} />
      ))}
    </div>
  )
}

export function SkeletonCard({ className = '' }: { className?: string }) {
  return (
    <div className={`p-4 rounded-xl border border-white/[0.04] bg-white/[0.015] space-y-3 ${className}`}>
      <div className="flex items-center gap-3">
        <Skeleton width={32} height={32} rounded="rounded-lg" className="flex-shrink-0" />
        <div className="flex-1 space-y-1.5">
          <Skeleton height={11} width="52%" />
          <Skeleton height={9} width="32%" />
        </div>
      </div>
      <SkeletonText lines={2} />
      <Skeleton height={7} width="38%" />
    </div>
  )
}

export function SkeletonDashboard() {
  return (
    <div className="h-full grid grid-cols-[300px_1fr_260px] divide-x divide-white/[0.04] overflow-hidden">
      {/* Left */}
      <div className="p-5 space-y-5">
        <div className="flex flex-col items-center py-6 space-y-3.5">
          <Skeleton width={110} height={110} rounded="rounded-full" />
          <Skeleton width={72} height={12} />
          <Skeleton width={100} height={9} />
        </div>
        <div className="space-y-1 px-1">
          <Skeleton height={9} width={80} className="mb-3" />
          {[100, 90, 70].map((w, i) => (
            <Skeleton key={i} height={8} width={`${w}%`} />
          ))}
        </div>
        <SkeletonCard />
        <SkeletonCard />
      </div>
      {/* Center */}
      <div className="p-5 space-y-4">
        <div className="flex items-center justify-between mb-5">
          <Skeleton width={140} height={12} />
          <Skeleton width={60} height={9} />
        </div>
        {[...Array(3)].map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
      {/* Right */}
      <div className="p-5 space-y-4">
        <div className="flex items-center justify-between mb-5">
          <Skeleton width={100} height={12} />
          <Skeleton width={40} height={9} />
        </div>
        {[...Array(2)].map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    </div>
  )
}
