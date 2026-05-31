import { ReactNode } from 'react'
import { motion } from 'framer-motion'

interface Props {
  children: ReactNode
}

/* Stable dust mote positions — fixed at module load to avoid re-render flicker */
const DUST_MOTES = [
  { x: 15, y: 22, size: 1.2, dur: 14, delay: 0,   dx: 12,  dy: -8  },
  { x: 72, y: 18, size: 0.9, dur: 11, delay: 2.5, dx: -15, dy: 10  },
  { x: 45, y: 65, size: 1.5, dur: 16, delay: 1,   dx: 8,   dy: -12 },
  { x: 88, y: 45, size: 1.0, dur: 13, delay: 4,   dx: -10, dy: 6   },
  { x: 30, y: 75, size: 0.8, dur: 18, delay: 6,   dx: 14,  dy: -5  },
  { x: 60, y: 30, size: 1.3, dur: 12, delay: 3,   dx: -8,  dy: 14  },
  { x: 20, y: 50, size: 1.0, dur: 15, delay: 7,   dx: 10,  dy: -10 },
  { x: 80, y: 70, size: 0.7, dur: 10, delay: 1.5, dx: -12, dy: 8   },
  { x: 55, y: 85, size: 1.1, dur: 17, delay: 5,   dx: 6,   dy: -15 },
  { x: 35, y: 40, size: 0.8, dur: 11, delay: 8,   dx: -6,  dy: 12  },
  { x: 70, y: 55, size: 1.4, dur: 19, delay: 2,   dx: 10,  dy: -6  },
  { x: 10, y: 80, size: 0.9, dur: 13, delay: 9,   dx: 15,  dy: 7   },
]

export function BookLayout({ children }: Props) {
  return (
    <div
      className="w-full h-full relative overflow-hidden"
      style={{
        background:
          'radial-gradient(ellipse at 50% 38%, #2E1E10 0%, #1C0F07 38%, #110A05 100%)',
      }}
    >
      {/* Subtle wood-grain horizontal texture */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage:
            'repeating-linear-gradient(0deg, transparent 0px, transparent 22px, rgba(0,0,0,0.014) 22px, rgba(0,0,0,0.014) 23px)',
          opacity: 0.7,
        }}
      />

      {/* Warm ambient candle glow — breathes slowly */}
      <motion.div
        className="absolute inset-x-0 bottom-0 pointer-events-none"
        style={{ height: '62%' }}
        animate={{ opacity: [0.6, 1, 0.7, 1, 0.6] }}
        transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
      >
        <div
          style={{
            width: '100%',
            height: '100%',
            background:
              'radial-gradient(ellipse at 50% 100%, rgba(210,125,30,0.09) 0%, rgba(180,90,20,0.04) 45%, transparent 70%)',
          }}
        />
      </motion.div>

      {/* Ceiling lamp — soft warm top highlight */}
      <div
        className="absolute inset-x-0 top-0 pointer-events-none"
        style={{
          height: '40%',
          background:
            'radial-gradient(ellipse at 50% 0%, rgba(255,210,110,0.028) 0%, transparent 58%)',
        }}
      />

      {/* Left-desk edge vignette — depth of field illusion */}
      <div
        className="absolute inset-y-0 left-0 pointer-events-none"
        style={{
          width: '12%',
          background: 'linear-gradient(to right, rgba(0,0,0,0.18) 0%, transparent 100%)',
        }}
      />
      {/* Right-desk edge vignette */}
      <div
        className="absolute inset-y-0 right-0 pointer-events-none"
        style={{
          width: '12%',
          background: 'linear-gradient(to left, rgba(0,0,0,0.18) 0%, transparent 100%)',
        }}
      />

      {/* Floating dust motes — ambient particles in lamplight */}
      {DUST_MOTES.map((m) => (
        <motion.div
          key={m.x * 100 + m.y}
          className="absolute rounded-full pointer-events-none"
          style={{
            left: `${m.x}%`,
            top: `${m.y}%`,
            width: m.size,
            height: m.size,
            background: 'rgba(255,205,110,0.7)',
            boxShadow: '0 0 3px rgba(255,185,60,0.5)',
          }}
          animate={{
            x: [0, m.dx * 0.6, m.dx, m.dx * 0.4, 0],
            y: [0, m.dy * 0.5, m.dy, m.dy * 1.3, 0],
            opacity: [0, 0.55, 0.8, 0.35, 0.65, 0],
            scale:   [0.4, 1, 0.7, 1.2, 0.5],
          }}
          transition={{
            duration: m.dur,
            delay: m.delay,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />
      ))}

      {children}
    </div>
  )
}
