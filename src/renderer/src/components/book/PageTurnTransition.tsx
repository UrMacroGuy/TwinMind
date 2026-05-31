import { ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

interface Props {
  children: ReactNode
  direction: 'forward' | 'backward' | null
  pageKey: string | number
  onTurnForward?: () => void
  onTurnBackward?: () => void
}

/**
 * Book page-turn animation wrapping the JournalSpread.
 *
 * Physics: spring mass=1, stiffness=100, damping=15 — "heavy paper" feel,
 *          restDelta=0.001 stops calculations early to save battery on mobile.
 * Flip:    rotateY 0 ↔ ±90 (sync mode — exiting page spins away while entering
 *          page spins in, both edge-on at the midpoint for a clean crossover)
 * Shadow:  separate layer so box-shadow is never directly animated (GPU only)
 * Drag:    horizontal flick snaps to nearest page via spring, dragConstraints
 *          prevent over-drag on touch devices
 * a11y:    prefers-reduced-motion falls back to a plain opacity fade
 */

const SPRING = {
  type: 'spring' as const,
  mass: 1,
  stiffness: 100,
  damping: 15,
  restDelta: 0.001,
}

const WRAP: React.CSSProperties = {
  width: '100%',
  height: '100%',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

export function PageTurnTransition({
  children,
  direction,
  pageKey,
  onTurnForward,
  onTurnBackward,
}: Props) {
  // ── Accessibility: plain fade when motion is reduced or on first load ────────
  if (prefersReducedMotion() || direction === null) {
    return (
      <div style={WRAP}>
        <AnimatePresence mode="wait">
          <motion.div
            key={pageKey}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
            style={WRAP}
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </div>
    )
  }

  const fwd = direction === 'forward'
  // Entry from spine-side edge, exit toward spine-side edge
  const entryAngle = fwd ? 90 : -90
  const exitAngle  = fwd ? -90 : 90

  return (
    /*
     * Perspective sits on the PARENT of the rotating element —
     * correct for a single-camera 3-D projection.
     * perspectiveOrigin slightly above centre simulates a reader
     * looking down at a book on a desk.
     */
    <div
      style={{
        ...WRAP,
        perspective: '1800px',
        perspectiveOrigin: '50% 42%',
        position: 'relative',
      }}
    >
      {/*
       * mode="sync": outgoing page spins away while incoming page spins in
       * simultaneously. At the crossover both are edge-on (±90°) and
       * invisible, giving a clean, physical page-flip look.
       */}
      <AnimatePresence mode="sync">
        <motion.div
          key={pageKey}
          initial={{ rotateY: entryAngle, scale: 0.95 }}
          animate={{ rotateY: 0, scale: 1 }}
          exit={{ rotateY: exitAngle, scale: 0.95 }}
          transition={SPRING}
          style={{
            position: 'absolute',
            width: '100%',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            // Required for correct 3-D child rendering
            transformStyle: 'preserve-3d',
            // Hide the back face so the reversed side never bleeds through
            backfaceVisibility: 'hidden',
            // Hint the GPU to promote this layer during animation
            willChange: 'transform',
          }}
          // ── Drag-to-turn ────────────────────────────────────────────────
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.12}
          onDragEnd={(_, info) => {
            const VELOCITY_THRESHOLD = 400
            const DISTANCE_THRESHOLD = 90
            if (
              info.velocity.x < -VELOCITY_THRESHOLD ||
              info.offset.x < -DISTANCE_THRESHOLD
            ) {
              onTurnForward?.()
            } else if (
              info.velocity.x > VELOCITY_THRESHOLD ||
              info.offset.x > DISTANCE_THRESHOLD
            ) {
              onTurnBackward?.()
            }
          }}
        >
          {children}

          {/*
           * Fold shadow — simulates the dark crease that forms as a page bends.
           * Keyframes: 0 → peak → 0, so it brightens at the midpoint of the flip
           * and dissolves as the spread settles flat.
           * The gradient origin is the spine edge so the darkest band is where
           * the paper would be curling.
           */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.46, 0] }}
            transition={{ duration: 0.44, ease: [0.4, 0, 0.6, 1], times: [0, 0.42, 1] }}
            style={{
              position: 'absolute',
              inset: 0,
              background: fwd
                ? 'linear-gradient(to left,  rgba(0,0,0,0.34) 0%, rgba(0,0,0,0.12) 30%, transparent 58%)'
                : 'linear-gradient(to right, rgba(0,0,0,0.34) 0%, rgba(0,0,0,0.12) 30%, transparent 58%)',
              pointerEvents: 'none',
              zIndex: 20,
              borderRadius: 1,
            }}
          />
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
