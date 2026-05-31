import { ReactNode, CSSProperties } from 'react'

interface Props {
  side: 'left' | 'right'
  runningHead?: string
  pageNumber?: string | number
  children: ReactNode
}

/* Fine grain layer — high frequency noise for paper surface */
const PAPER_GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='300'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='300' height='300' filter='url(%23n)' opacity='0.042'/%3E%3C/svg%3E\")"

/* Coarser texture layer — lower frequency for laid-paper feel */
const PAPER_LAID =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='l'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.28' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='200' height='200' filter='url(%23l)' opacity='0.018'/%3E%3C/svg%3E\")"

export function JournalPage({ side, runningHead, pageNumber, children }: Props) {
  const isLeft = side === 'left'

  /*
   * Page curl illusion:
   * - Both pages tilt slightly away from the spine (outer edges come toward viewer)
   * - Left page: right edge anchored (spine side), outer-left rises forward → rotateY positive
   * - Right page: left edge anchored (spine side), outer-right rises forward → rotateY negative
   * Very subtle (0.7°) — perceptible depth without distorting content
   */
  const perspective3D: CSSProperties = {
    transform: `perspective(1100px) rotateY(${isLeft ? '0.7deg' : '-0.7deg'})`,
    transformOrigin: isLeft ? 'right center' : 'left center',
  }

  /* Gutter shadow — pages curl into the spine */
  const gutterShadow: CSSProperties = isLeft
    ? { boxShadow: 'inset -24px 0 36px rgba(0,0,0,0.09), inset -6px 0 10px rgba(0,0,0,0.06)' }
    : { boxShadow: 'inset 24px 0 36px rgba(0,0,0,0.09), inset 6px 0 10px rgba(0,0,0,0.06)' }

  /* Outer edge depth shadow — pages have physical thickness */
  const outerEdgeShadow: CSSProperties = isLeft
    ? { boxShadow: '-3px 0 6px rgba(0,0,0,0.18)' }
    : { boxShadow: '3px 0 6px rgba(0,0,0,0.18)' }

  const runningHeadAlign: CSSProperties = isLeft
    ? {}
    : { marginLeft: 'auto', display: 'block' }

  const pageNumAlign: CSSProperties = isLeft ? {} : { marginLeft: 'auto' }

  return (
    <div
      className="relative flex flex-col w-full h-full"
      style={{
        ...perspective3D,
        overflow: 'hidden',
        /* Combine gutter + outer edge shadows */
        boxShadow: [
          isLeft
            ? 'inset -24px 0 36px rgba(0,0,0,0.09), inset -6px 0 10px rgba(0,0,0,0.06)'
            : 'inset 24px 0 36px rgba(0,0,0,0.09), inset 6px 0 10px rgba(0,0,0,0.06)',
          isLeft ? '-3px 0 5px rgba(0,0,0,0.14)' : '3px 0 5px rgba(0,0,0,0.14)',
        ].join(', '),
      }}
    >
      {/* Paper base — warm cream with dual grain layers */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ background: '#F8F4EF' }}
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ backgroundImage: PAPER_LAID, backgroundRepeat: 'repeat' }}
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ backgroundImage: PAPER_GRAIN, backgroundRepeat: 'repeat' }}
      />

      {/* Outer-edge aging — pages yellow and fox slightly at the cut edges */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: isLeft
            ? 'linear-gradient(to right, rgba(160,120,70,0.08) 0%, rgba(160,120,70,0.03) 10%, transparent 22%)'
            : 'linear-gradient(to left, rgba(160,120,70,0.08) 0%, rgba(160,120,70,0.03) 10%, transparent 22%)',
        }}
      />

      {/* Top / bottom edge aging */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(to bottom, rgba(140,110,65,0.06) 0%, transparent 10%, transparent 88%, rgba(140,110,65,0.05) 100%)',
        }}
      />

      {/* Corner foxing — tiny warm amber blush at outer corners */}
      <div
        className="absolute pointer-events-none"
        style={{
          ...(isLeft
            ? { top: 0, left: 0, width: 60, height: 60 }
            : { top: 0, right: 0, width: 60, height: 60 }),
          background: isLeft
            ? 'radial-gradient(ellipse at 0% 0%, rgba(180,130,60,0.07) 0%, transparent 70%)'
            : 'radial-gradient(ellipse at 100% 0%, rgba(180,130,60,0.07) 0%, transparent 70%)',
        }}
      />
      <div
        className="absolute pointer-events-none"
        style={{
          ...(isLeft
            ? { bottom: 0, left: 0, width: 50, height: 50 }
            : { bottom: 0, right: 0, width: 50, height: 50 }),
          background: isLeft
            ? 'radial-gradient(ellipse at 0% 100%, rgba(160,110,50,0.06) 0%, transparent 70%)'
            : 'radial-gradient(ellipse at 100% 100%, rgba(160,110,50,0.06) 0%, transparent 70%)',
        }}
      />

      {/* ── Running head ─────────────────────────────────────────────────── */}
      <div
        className="relative flex-shrink-0 flex items-center px-10 h-10"
        style={{ borderBottom: '1px solid rgba(100,80,60,0.11)' }}
      >
        <span
          style={{
            fontFamily: 'var(--font-serif)',
            fontSize: 9,
            letterSpacing: '0.26em',
            textTransform: 'uppercase',
            color: 'var(--ink-light)',
            ...runningHeadAlign,
          }}
        >
          {runningHead ?? (isLeft ? 'Journal' : 'Awareness')}
        </span>
      </div>

      {/* ── Page content ──────────────────────────────────────────────────── */}
      <div
        className="relative flex-1 min-h-0 overflow-y-auto scrollbar-none px-10 py-8 book-surface"
        style={{
          fontFamily: 'var(--font-serif)',
          color: 'var(--ink-dark)',
        }}
      >
        {children}
      </div>

      {/* ── Footer ───────────────────────────────────────────────────────── */}
      <div
        className="relative flex-shrink-0 flex items-center px-10 h-9"
        style={{ borderTop: '1px solid rgba(100,80,60,0.11)' }}
      >
        <span
          style={{
            fontFamily: 'var(--font-serif)',
            fontSize: 9,
            fontStyle: 'italic',
            color: 'var(--ink-faint)',
            ...pageNumAlign,
          }}
        >
          {pageNumber}
        </span>
      </div>
    </div>
  )
}
