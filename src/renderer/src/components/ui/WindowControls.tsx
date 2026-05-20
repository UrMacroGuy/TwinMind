import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'

declare global {
  interface Window {
    windowControls: {
      minimize:    () => Promise<void>
      maximize:    () => Promise<void>
      close:       () => Promise<void>
      isMaximized: () => Promise<boolean>
    }
  }
}

interface WindowControlsProps {
  /** Light variant for use on dark landing/pricing pages */
  variant?: 'default' | 'light'
}

export default function WindowControls({ variant = 'default' }: WindowControlsProps) {
  const [isMax, setIsMax] = useState(false)

  useEffect(() => {
    window.windowControls?.isMaximized().then(setIsMax)
  }, [])

  const base = variant === 'light'
    ? 'border border-white/[0.08] hover:border-white/20'
    : 'border border-white/[0.06] hover:border-white/15'

  return (
    <div className="flex items-center gap-1.5 no-drag flex-shrink-0">
      {/* Minimize */}
      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => window.windowControls?.minimize()}
        className={`w-[13px] h-[13px] rounded-full flex items-center justify-center group relative ${base}`}
        style={{ background: 'rgba(251,191,36,0.75)' }}
        title="Minimize"
        aria-label="Minimize window"
      >
        <span className="absolute inset-0 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-100 flex items-center justify-center">
          <svg width="6" height="2" viewBox="0 0 6 2" fill="none">
            <rect width="6" height="1.5" rx="0.75" fill="rgba(0,0,0,0.55)" />
          </svg>
        </span>
      </motion.button>

      {/* Maximize / Restore */}
      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={async () => {
          await window.windowControls?.maximize()
          const m = await window.windowControls?.isMaximized()
          setIsMax(m)
        }}
        className={`w-[13px] h-[13px] rounded-full flex items-center justify-center group relative ${base}`}
        style={{ background: 'rgba(52,211,153,0.75)' }}
        title={isMax ? 'Restore' : 'Maximize'}
        aria-label={isMax ? 'Restore window' : 'Maximize window'}
      >
        <span className="absolute inset-0 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-100 flex items-center justify-center">
          {isMax ? (
            <svg width="7" height="7" viewBox="0 0 7 7" fill="none">
              <rect x="2" y="0" width="5" height="5" rx="0.5" stroke="rgba(0,0,0,0.55)" strokeWidth="1" fill="none"/>
              <rect x="0" y="2" width="5" height="5" rx="0.5" stroke="rgba(0,0,0,0.55)" strokeWidth="1" fill="rgba(52,211,153,0.4)"/>
            </svg>
          ) : (
            <svg width="6" height="6" viewBox="0 0 6 6" fill="none">
              <rect x="0.5" y="0.5" width="5" height="5" rx="0.75" stroke="rgba(0,0,0,0.55)" strokeWidth="1" fill="none"/>
            </svg>
          )}
        </span>
      </motion.button>

      {/* Close */}
      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => window.windowControls?.close()}
        className={`w-[13px] h-[13px] rounded-full flex items-center justify-center group relative ${base}`}
        style={{ background: 'rgba(248,113,113,0.75)' }}
        title="Close"
        aria-label="Close window"
      >
        <span className="absolute inset-0 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-100 flex items-center justify-center">
          <svg width="6" height="6" viewBox="0 0 6 6" fill="none">
            <line x1="1" y1="1" x2="5" y2="5" stroke="rgba(0,0,0,0.55)" strokeWidth="1.2" strokeLinecap="round"/>
            <line x1="5" y1="1" x2="1" y2="5" stroke="rgba(0,0,0,0.55)" strokeWidth="1.2" strokeLinecap="round"/>
          </svg>
        </span>
      </motion.button>
    </div>
  )
}
