import { motion } from 'framer-motion'

export function Spine() {
  return (
    <div
      className="relative flex-shrink-0 self-stretch"
      style={{
        width: 32,
        zIndex: 1,
        /* Convex leather spine — light source from directly above,
           so the center is lightest and edges fall into shadow */
        background:
          'linear-gradient(to right, #0B0602 0%, #1E1008 12%, #321A0C 28%, #402210 50%, #321A0C 72%, #1E1008 88%, #0B0602 100%)',
        /* Spine casts a thin shadow onto both pages */
        boxShadow:
          '-3px 0 8px rgba(0,0,0,0.28), 3px 0 8px rgba(0,0,0,0.28), inset 0 0 16px rgba(0,0,0,0.45)',
      }}
    >
      {/* Central shine — highest point of convex curve, breathes with ambient light */}
      <motion.div
        className="absolute inset-y-0"
        style={{
          left: '50%',
          transform: 'translateX(-50%)',
          width: 2,
          background:
            'linear-gradient(to bottom, transparent 0%, rgba(255,200,100,0.07) 10%, rgba(255,200,100,0.16) 50%, rgba(255,200,100,0.07) 90%, transparent 100%)',
        }}
        animate={{ opacity: [0.6, 1, 0.7, 1, 0.6] }}
        transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
      />

      {/* Secondary off-center gleam — leather has multiple highlight points */}
      <motion.div
        className="absolute inset-y-0"
        style={{
          left: '35%',
          width: 1,
          background:
            'linear-gradient(to bottom, transparent 15%, rgba(255,200,100,0.04) 35%, rgba(255,200,100,0.07) 55%, rgba(255,200,100,0.03) 75%, transparent 100%)',
        }}
        animate={{ opacity: [0.4, 0.8, 0.5, 0.9, 0.4] }}
        transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut', delay: 2 }}
      />

      {/* Headband — decorative cloth at top and bottom of spine */}
      <div
        className="absolute left-0 right-0"
        style={{
          top: 0,
          height: 5,
          background:
            'linear-gradient(to right, #0A0603 0%, #2A1A0B 30%, #3C2410 50%, #2A1A0B 70%, #0A0603 100%)',
          borderBottom: '1px solid rgba(255,180,60,0.07)',
        }}
      />
      <div
        className="absolute left-0 right-0"
        style={{
          bottom: 0,
          height: 5,
          background:
            'linear-gradient(to right, #0A0603 0%, #2A1A0B 30%, #3C2410 50%, #2A1A0B 70%, #0A0603 100%)',
          borderTop: '1px solid rgba(255,180,60,0.07)',
        }}
      />

      {/* Sewing stitches — upper section */}
      {[12, 17, 22].map((pct) => (
        <div
          key={`ts${pct}`}
          className="absolute left-1/2 -translate-x-1/2 rounded-full"
          style={{ top: `${pct}%`, width: 2, height: 2, background: 'rgba(255,190,80,0.11)' }}
        />
      ))}

      {/* Sewing stitches — lower section */}
      {[78, 83, 88].map((pct) => (
        <div
          key={`bs${pct}`}
          className="absolute left-1/2 -translate-x-1/2 rounded-full"
          style={{ top: `${pct}%`, width: 2, height: 2, background: 'rgba(255,190,80,0.11)' }}
        />
      ))}

      {/* Left-side shadow where page meets spine */}
      <div
        className="absolute inset-y-0 left-0 pointer-events-none"
        style={{
          width: 8,
          background:
            'linear-gradient(to right, rgba(0,0,0,0.30) 0%, rgba(0,0,0,0.10) 70%, transparent 100%)',
        }}
      />

      {/* Right-side shadow where page meets spine */}
      <div
        className="absolute inset-y-0 right-0 pointer-events-none"
        style={{
          width: 8,
          background:
            'linear-gradient(to left, rgba(0,0,0,0.30) 0%, rgba(0,0,0,0.10) 70%, transparent 100%)',
        }}
      />
    </div>
  )
}
