import { useState, useEffect, useCallback, CSSProperties } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { format, isToday, isYesterday, startOfDay, endOfDay, subDays, addDays } from 'date-fns'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useMemoryStore } from '@store/memoryStore'
import { useTwinStore } from '@store/twinStore'
import {
  BookLayout,
  JournalSpread,
  WritingSurface,
  PageTurnTransition,
} from '@components/book'

// ── Helpers ───────────────────────────────────────────────────────────────────

function safeStr(val: unknown): string {
  if (typeof val === 'string') return val
  if (val && typeof val === 'object') {
    const o = val as Record<string, unknown>
    return String(o.content ?? o.body ?? o.text ?? o.description ?? o.summary ?? o.name ?? '')
  }
  return ''
}

function formatDateLabel(date: Date): string {
  if (isToday(date)) return format(date, "EEEE, MMMM d")
  if (isYesterday(date)) return `Yesterday — ${format(date, 'MMMM d')}`
  return format(date, 'EEEE, MMMM d, yyyy')
}

// ── Section header ────────────────────────────────────────────────────────────

function SectionLabel({ children }: { children: string }) {
  return (
    <p
      style={{
        fontFamily: 'var(--font-serif)',
        fontSize: 9,
        letterSpacing: '0.24em',
        textTransform: 'uppercase',
        color: 'var(--ink-light)',
        marginBottom: 16,
      }}
    >
      {children}
    </p>
  )
}

// ── Thin rule ─────────────────────────────────────────────────────────────────

function Rule({ mt = 0, mb = 0 }: { mt?: number; mb?: number }) {
  return (
    <div
      style={{
        height: 1,
        background: 'var(--rule-color)',
        marginTop: mt,
        marginBottom: mb,
      }}
    />
  )
}

// ── Page component ─────────────────────────────────────────────────────────────

export default function TodayPage() {
  const [currentDate, setCurrentDate] = useState(() => new Date())
  // null = first load (simple fade), then 'forward' or 'backward' after navigation
  const [direction, setDirection] = useState<'forward' | 'backward' | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isMobile, setIsMobile] = useState(() => window.innerWidth < 768)

  const { memories, loadMemories, addMemory } = useMemoryStore()
  const { profile, insights, loadProfile, loadInsights, recompute } = useTwinStore()

  const isCurrentToday = isToday(currentDate)
  const dayStart = startOfDay(currentDate).getTime()
  const dayEnd   = endOfDay(currentDate).getTime()

  const dayMemories = memories.filter(
    (m) => m.createdAt >= dayStart && m.createdAt <= dayEnd
  )

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useEffect(() => {
    async function init() {
      await loadMemories()
      await loadProfile()
      const { profile: p, recompute: rec } = useTwinStore.getState()
      const { memories: ms } = useMemoryStore.getState()
      if (ms.filter(m => (m as any).source !== 'onboarding').length >= 5 &&
          p !== null && p.evidenceCount === 0) {
        await rec()
      }
      await loadInsights()
    }
    init()
  }, [])

  const goToPrev = useCallback(() => {
    setDirection('backward')
    setCurrentDate((d) => subDays(d, 1))
  }, [])

  const goToNext = useCallback(() => {
    if (isCurrentToday) return
    setDirection('forward')
    setCurrentDate((d) => addDays(d, 1))
  }, [isCurrentToday])

  // Keyboard navigation: ← previous day, → next day
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLTextAreaElement) return
      if (e.target instanceof HTMLInputElement) return
      if (e.key === 'ArrowLeft')  goToPrev()
      if (e.key === 'ArrowRight') goToNext()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [goToPrev, goToNext])

  const handleNewEntry = useCallback(
    async (text: string) => {
      setIsSubmitting(true)
      try {
        await addMemory({
          content: text,
          type: 'journal',
          importance: 0.5,
          tags: ['journal'],
          source: 'manual',
          metadata: {},
        })
        // Refresh right-page awareness content after saving
        await loadInsights()
        // Schedule a background recompute so next visit has fresh insights
        const { memories: ms } = useMemoryStore.getState()
        if (ms.filter(m => (m as any).source !== 'onboarding').length >= 5) {
          recompute().catch(() => {})
        }
      } finally {
        setIsSubmitting(false)
      }
    },
    [addMemory, loadInsights, recompute]
  )

  const patterns = (profile?.behaviorPatterns ?? []) as unknown[]
  const drivers = (profile?.motivationDrivers ?? []) as unknown[]

  // ── LEFT PAGE ─────────────────────────────────────────────────────────────

  const leftContent = (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Date header */}
      <div style={{ marginBottom: 26 }}>
        <p
          style={{
            fontFamily: 'var(--font-serif)',
            fontSize: 9,
            letterSpacing: '0.24em',
            textTransform: 'uppercase',
            color: 'var(--ink-light)',
            marginBottom: 10,
          }}
        >
          {format(currentDate, 'yyyy')}
        </p>
        <h1
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 'clamp(20px, 2.1vw, 28px)',
            fontWeight: 500,
            color: 'var(--ink-dark)',
            lineHeight: 1.18,
            letterSpacing: '-0.02em',
          }}
        >
          {formatDateLabel(currentDate)}
        </h1>
        <Rule mt={14} />
      </div>

      {/* Writing surface — today only */}
      <AnimatePresence>
        {isCurrentToday && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{ marginBottom: 26 }}
          >
            <SectionLabel>New entry</SectionLabel>
            <WritingSurface
              placeholder="What is on your mind today?"
              onSubmit={handleNewEntry}
              isSubmitting={isSubmitting}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Divider before entries */}
      {dayMemories.length > 0 && <Rule mb={22} />}

      {/* Day's entries */}
      <div style={{ flex: 1, overflowY: 'auto', minHeight: 0 }} className="scrollbar-none">
        {dayMemories.length > 0 ? (
          <div>
            {dayMemories.map((m, i) => (
              <motion.div
                key={m.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: i * 0.04, duration: 0.28 }}
                style={{ marginBottom: 24 }}
              >
                <p
                  style={{
                    fontFamily: 'var(--font-serif)',
                    fontSize: 9,
                    letterSpacing: '0.14em',
                    textTransform: 'uppercase',
                    color: 'var(--ink-faint)',
                    marginBottom: 7,
                  }}
                >
                  {format(new Date(m.createdAt), 'h:mm a')}
                  {m.type !== 'journal' && ` · ${m.type}`}
                </p>
                <p
                  style={{
                    fontFamily: 'var(--font-serif)',
                    fontSize: 14,
                    lineHeight: 1.78,
                    color: 'var(--ink-dark)',
                  }}
                >
                  {m.content.length > 300 ? `${m.content.slice(0, 300)}…` : m.content}
                </p>
              </motion.div>
            ))}
          </div>
        ) : (
          <p
            style={{
              fontFamily: 'var(--font-serif)',
              fontSize: 13.5,
              fontStyle: 'italic',
              color: 'var(--ink-faint)',
              lineHeight: 1.75,
            }}
          >
            {isCurrentToday
              ? 'This page awaits your first words.'
              : 'No entries recorded this day.'}
          </p>
        )}
      </div>

      {/* Footer note */}
      {memories.length > 0 && (
        <div style={{ paddingTop: 10, borderTop: '1px solid rgba(100,80,60,0.07)', marginTop: 'auto' }}>
          <p
            style={{
              fontFamily: 'var(--font-serif)',
              fontSize: 9,
              color: 'var(--ink-faint)',
              letterSpacing: '0.06em',
            }}
          >
            {memories.length} {memories.length === 1 ? 'entry' : 'entries'} in this journal
          </p>
        </div>
      )}
    </div>
  )

  // ── RIGHT PAGE ────────────────────────────────────────────────────────────

  const hasInsights = insights.length > 0
  const hasPatterns = patterns.length > 0
  const hasDrivers = drivers.length > 0
  const hasAwareness = hasInsights || hasPatterns || hasDrivers

  const rightContent = (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', gap: 28 }}>
      {/* From your journal — AI insights */}
      {hasInsights && (
        <section>
          <SectionLabel>From your journal</SectionLabel>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {(insights as Array<{ id: string; title: string; body: string; type: string }>).slice(0, 2).map((insight, i) => (
              <motion.div
                key={insight.id ?? i}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.08 + i * 0.06, duration: 0.3 }}
              >
                {insight.title && (
                  <p
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: 13,
                      fontWeight: 500,
                      fontStyle: 'italic',
                      color: 'var(--ink-mid)',
                      marginBottom: 6,
                    }}
                  >
                    {insight.title}
                  </p>
                )}
                <p
                  style={{
                    fontFamily: 'var(--font-serif)',
                    fontSize: 13.5,
                    lineHeight: 1.80,
                    color: 'var(--ink-dark)',
                  }}
                >
                  {insight.body.length > 240 ? `${insight.body.slice(0, 240)}…` : insight.body}
                </p>
                {i < Math.min(insights.length, 2) - 1 && <Rule mt={18} />}
              </motion.div>
            ))}
          </div>
        </section>
      )}

      {/* Patterns emerging */}
      {hasPatterns && (
        <section>
          <SectionLabel>Patterns emerging</SectionLabel>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {patterns.slice(0, 3).map((pattern, i) => {
              const desc = safeStr(pattern)
              if (!desc) return null
              return (
                <motion.div
                  key={i}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.12 + i * 0.05, duration: 0.28 }}
                  style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}
                >
                  <span
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: 11,
                      color: 'var(--ink-gold)',
                      lineHeight: '22px',
                      flexShrink: 0,
                      marginTop: 1,
                    }}
                  >
                    ◆
                  </span>
                  <p
                    style={{
                      fontFamily: 'var(--font-serif)',
                      fontSize: 13,
                      lineHeight: 1.72,
                      color: 'var(--ink-mid)',
                    }}
                  >
                    {desc.length > 180 ? `${desc.slice(0, 180)}…` : desc}
                  </p>
                </motion.div>
              )
            })}
          </div>
        </section>
      )}

      {/* Core drivers */}
      {hasDrivers && (
        <section>
          <SectionLabel>Core drivers</SectionLabel>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {(drivers as Array<{ id: string; label: string; strength: number }>).slice(0, 3).map((driver, i) => {
              const name = driver.label
              const strength = driver.strength
              if (!name) return null
              return (
                <motion.div
                  key={i}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.16 + i * 0.04, duration: 0.28 }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      marginBottom: 5,
                    }}
                  >
                    <span
                      style={{
                        fontFamily: 'var(--font-serif)',
                        fontSize: 13,
                        color: 'var(--ink-dark)',
                      }}
                    >
                      {name}
                    </span>
                    <span
                      style={{
                        fontFamily: 'var(--font-serif)',
                        fontSize: 10,
                        color: 'var(--ink-light)',
                      }}
                    >
                      {Math.round(strength * 100)}%
                    </span>
                  </div>
                  {(
                    <div
                      style={{
                        height: 1,
                        background: 'rgba(100,80,60,0.12)',
                        overflow: 'hidden',
                      }}
                    >
                      <motion.div
                        style={{
                          height: '100%',
                          background: 'var(--ink-gold)',
                          transformOrigin: 'left',
                        }}
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: strength }}
                        transition={{
                          duration: 0.8,
                          delay: 0.3 + i * 0.1,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                      />
                    </div>
                  )}
                </motion.div>
              )
            })}
          </div>
        </section>
      )}

      {/* Empty awareness state */}
      {!hasAwareness && (
        <section>
          <SectionLabel>Awareness</SectionLabel>
          <p
            style={{
              fontFamily: 'var(--font-serif)',
              fontSize: 13.5,
              fontStyle: 'italic',
              color: 'var(--ink-faint)',
              lineHeight: 1.80,
            }}
          >
            Your patterns, insights, and emerging themes will appear on this page as your journal grows.
          </p>
          {memories.length === 0 && (
            <p
              style={{
                fontFamily: 'var(--font-serif)',
                fontSize: 12,
                color: 'var(--ink-faint)',
                lineHeight: 1.7,
                marginTop: 18,
                fontStyle: 'italic',
              }}
            >
              Begin by writing your first entry on the facing page.
            </p>
          )}
        </section>
      )}

      {/* Model confidence footer */}
      {profile && profile.confidence > 0 && (
        <div
          style={{
            marginTop: 'auto',
            paddingTop: 10,
            borderTop: '1px solid rgba(100,80,60,0.07)',
          }}
        >
          <p
            style={{
              fontFamily: 'var(--font-serif)',
              fontSize: 9,
              color: 'var(--ink-faint)',
              letterSpacing: '0.06em',
            }}
          >
            Self model · {Math.round(profile.confidence * 100)}% clarity
          </p>
        </div>
      )}
    </div>
  )

  // ── Mobile Layout ─────────────────────────────────────────────────────────

  if (isMobile) {
    return (
      <div
        className="absolute inset-0 overflow-y-auto scrollbar-none"
        style={{ backgroundColor: 'var(--bg-base)' }}
      >
        {/* Sticky date navigation header */}
        <div
          className="sticky top-0 z-10 flex items-center justify-between px-4 py-3"
          style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', backgroundColor: 'var(--bg-base)' }}
        >
          <motion.button
            onClick={goToPrev}
            whileTap={{ scale: 0.88 }}
            className="w-9 h-9 flex items-center justify-center rounded-full"
            style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}
          >
            <ChevronLeft size={16} style={{ color: 'rgba(255,255,255,0.45)' }} />
          </motion.button>

          <AnimatePresence mode="wait">
            <motion.div
              key={format(currentDate, 'yyyy-MM-dd')}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
              className="text-center"
            >
              <p style={{ fontFamily: 'var(--font-display)', fontSize: 15, fontWeight: 500, color: 'rgba(255,255,255,0.85)', letterSpacing: '-0.01em' }}>
                {formatDateLabel(currentDate)}
              </p>
              <p style={{ fontFamily: 'var(--font-serif)', fontSize: 9, letterSpacing: '0.16em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.25)', marginTop: 1 }}>
                {format(currentDate, 'yyyy')}
              </p>
            </motion.div>
          </AnimatePresence>

          <motion.button
            onClick={goToNext}
            disabled={isCurrentToday}
            whileTap={isCurrentToday ? {} : { scale: 0.88 }}
            className="w-9 h-9 flex items-center justify-center rounded-full"
            style={{
              background: isCurrentToday ? 'transparent' : 'rgba(255,255,255,0.05)',
              border: `1px solid ${isCurrentToday ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.08)'}`,
            }}
          >
            <ChevronRight size={16} style={{ color: isCurrentToday ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.45)' }} />
          </motion.button>
        </div>

        {/* Scrollable content */}
        <div style={{ padding: '16px 16px 32px' }}>

          {/* Write surface — today only */}
          <AnimatePresence>
            {isCurrentToday && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22 }}
                style={{ marginBottom: 20 }}
              >
                <div
                  className="rounded-2xl"
                  style={{
                    background: 'var(--paper-warm)',
                    padding: '16px 16px 12px',
                    boxShadow: '0 2px 16px rgba(0,0,0,0.40), 0 0 0 1px rgba(0,0,0,0.14)',
                  }}
                >
                  <p style={{ fontFamily: 'var(--font-serif)', fontSize: 9, letterSpacing: '0.22em', textTransform: 'uppercase', color: 'var(--ink-light)', marginBottom: 10 }}>
                    New entry
                  </p>
                  <WritingSurface
                    placeholder="What is on your mind today?"
                    onSubmit={handleNewEntry}
                    isSubmitting={isSubmitting}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Day entries */}
          {dayMemories.length > 0 ? (
            <div style={{ marginBottom: 24 }}>
              <p style={{ fontFamily: 'var(--font-serif)', fontSize: 9, letterSpacing: '0.20em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.20)', marginBottom: 12 }}>
                {dayMemories.length} {dayMemories.length === 1 ? 'entry' : 'entries'}
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {dayMemories.map((m, i) => (
                  <motion.div
                    key={m.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.04, duration: 0.24 }}
                    className="rounded-2xl"
                    style={{
                      background: 'var(--paper-warm)',
                      padding: '14px 16px',
                      boxShadow: '0 2px 12px rgba(0,0,0,0.32), 0 0 0 1px rgba(0,0,0,0.10)',
                    }}
                  >
                    <p style={{ fontFamily: 'var(--font-serif)', fontSize: 9, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--ink-faint)', marginBottom: 8 }}>
                      {format(new Date(m.createdAt), 'h:mm a')}
                      {m.type !== 'journal' && ` · ${m.type}`}
                    </p>
                    <p style={{ fontFamily: 'var(--font-serif)', fontSize: 14, lineHeight: 1.78, color: 'var(--ink-dark)' }}>
                      {m.content.length > 400 ? `${m.content.slice(0, 400)}…` : m.content}
                    </p>
                  </motion.div>
                ))}
              </div>
            </div>
          ) : (
            <p style={{ fontFamily: 'var(--font-serif)', fontSize: 13.5, fontStyle: 'italic', color: 'rgba(255,255,255,0.20)', lineHeight: 1.75, marginBottom: 20 }}>
              {isCurrentToday ? 'This page awaits your first words.' : 'No entries recorded this day.'}
            </p>
          )}

          {/* Awareness section */}
          {hasAwareness && (
            <div>
              <div style={{ height: 1, background: 'rgba(255,255,255,0.06)', marginBottom: 16 }} />
              <p style={{ fontFamily: 'var(--font-serif)', fontSize: 9, letterSpacing: '0.22em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.20)', marginBottom: 14 }}>
                Awareness
              </p>

              {hasInsights && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
                  {(insights as Array<{ id: string; title: string; body: string; type: string }>).slice(0, 2).map((insight, i) => (
                    <motion.div
                      key={insight.id ?? i}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.06 + i * 0.05 }}
                      className="rounded-2xl"
                      style={{ background: 'rgba(139,105,20,0.10)', border: '1px solid rgba(139,105,20,0.16)', padding: '14px 16px' }}
                    >
                      {insight.title && (
                        <p style={{ fontFamily: 'var(--font-display)', fontSize: 13, fontWeight: 500, fontStyle: 'italic', color: 'rgba(255,255,255,0.62)', marginBottom: 6 }}>
                          {insight.title}
                        </p>
                      )}
                      <p style={{ fontFamily: 'var(--font-serif)', fontSize: 13.5, lineHeight: 1.78, color: 'rgba(255,255,255,0.50)' }}>
                        {insight.body.length > 280 ? `${insight.body.slice(0, 280)}…` : insight.body}
                      </p>
                    </motion.div>
                  ))}
                </div>
              )}

              {hasPatterns && (
                <div style={{ marginBottom: 16 }}>
                  <p style={{ fontFamily: 'var(--font-serif)', fontSize: 9, letterSpacing: '0.18em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.16)', marginBottom: 10 }}>
                    Patterns emerging
                  </p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {patterns.slice(0, 3).map((pattern, i) => {
                      const desc = safeStr(pattern)
                      if (!desc) return null
                      return (
                        <motion.div
                          key={i}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: 0.10 + i * 0.04 }}
                          style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}
                        >
                          <span style={{ color: 'var(--ink-gold)', fontSize: 10, lineHeight: '20px', flexShrink: 0 }}>◆</span>
                          <p style={{ fontFamily: 'var(--font-serif)', fontSize: 13, lineHeight: 1.72, color: 'rgba(255,255,255,0.42)' }}>
                            {desc.length > 200 ? `${desc.slice(0, 200)}…` : desc}
                          </p>
                        </motion.div>
                      )
                    })}
                  </div>
                </div>
              )}

              {hasDrivers && (
                <div style={{ marginBottom: 8 }}>
                  <p style={{ fontFamily: 'var(--font-serif)', fontSize: 9, letterSpacing: '0.18em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.16)', marginBottom: 10 }}>
                    Core drivers
                  </p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {(drivers as Array<{ id: string; label: string; strength: number }>).slice(0, 3).map((driver, i) => {
                      if (!driver.label) return null
                      return (
                        <motion.div key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.14 + i * 0.04 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                            <span style={{ fontFamily: 'var(--font-serif)', fontSize: 13, color: 'rgba(255,255,255,0.52)' }}>{driver.label}</span>
                            <span style={{ fontFamily: 'var(--font-serif)', fontSize: 10, color: 'rgba(255,255,255,0.22)' }}>{Math.round(driver.strength * 100)}%</span>
                          </div>
                          <div style={{ height: 1, background: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
                            <motion.div
                              style={{ height: '100%', background: 'var(--ink-gold)', transformOrigin: 'left' }}
                              initial={{ scaleX: 0 }}
                              animate={{ scaleX: driver.strength }}
                              transition={{ duration: 0.8, delay: 0.3 + i * 0.1, ease: [0.16, 1, 0.3, 1] }}
                            />
                          </div>
                        </motion.div>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Empty awareness state */}
          {!hasAwareness && memories.length > 0 && (
            <div>
              <div style={{ height: 1, background: 'rgba(255,255,255,0.06)', marginBottom: 16 }} />
              <p style={{ fontFamily: 'var(--font-serif)', fontSize: 13, fontStyle: 'italic', color: 'rgba(255,255,255,0.18)', lineHeight: 1.75 }}>
                Patterns, insights, and themes will appear here as your journal grows.
              </p>
            </div>
          )}

          {/* Footer count */}
          {memories.length > 0 && (
            <p style={{ fontFamily: 'var(--font-serif)', fontSize: 9, letterSpacing: '0.06em', color: 'rgba(255,255,255,0.12)', marginTop: 24 }}>
              {memories.length} {memories.length === 1 ? 'entry' : 'entries'} in this journal
              {profile && profile.confidence > 0 && ` · ${Math.round(profile.confidence * 100)}% clarity`}
            </p>
          )}
        </div>
      </div>
    )
  }

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <BookLayout>
      {/* Book spread — centered in the desk area */}
      <div
        className="absolute inset-0 flex items-center justify-center"
        style={{ paddingBottom: 52 }}
      >
        <PageTurnTransition
          direction={direction}
          pageKey={format(currentDate, 'yyyy-MM-dd')}
          onTurnForward={goToNext}
          onTurnBackward={goToPrev}
        >
          <JournalSpread
            leftContent={leftContent}
            rightContent={rightContent}
            leftRunningHead={isCurrentToday ? 'Today' : format(currentDate, 'MMMM d')}
            rightRunningHead="Awareness"
            leftPageNumber="i"
            rightPageNumber="ii"
          />
        </PageTurnTransition>
      </div>

      {/* Date navigation — below the book */}
      <div
        className="absolute bottom-0 left-0 right-0 flex items-center justify-center"
        style={{ paddingBottom: 16, zIndex: 10 }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <motion.button
            onClick={goToPrev}
            whileHover={{ scale: 1.12 }}
            whileTap={{ scale: 0.90 }}
            style={{
              width: 26,
              height: 26,
              borderRadius: '50%',
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.07)',
              color: 'rgba(255,255,255,0.28)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            } as CSSProperties}
          >
            <ChevronLeft size={11} />
          </motion.button>

          <AnimatePresence mode="wait">
            <motion.span
              key={format(currentDate, 'yyyy-MM-dd')}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              style={{
                fontFamily: 'var(--font-serif)',
                fontSize: 10,
                letterSpacing: '0.20em',
                textTransform: 'uppercase',
                color: 'rgba(255,255,255,0.22)',
                minWidth: 64,
                textAlign: 'center',
              } as CSSProperties}
            >
              {format(currentDate, 'MMM d')}
            </motion.span>
          </AnimatePresence>

          <motion.button
            onClick={goToNext}
            disabled={isCurrentToday}
            whileHover={isCurrentToday ? {} : { scale: 1.12 }}
            whileTap={isCurrentToday ? {} : { scale: 0.90 }}
            style={{
              width: 26,
              height: 26,
              borderRadius: '50%',
              background: isCurrentToday ? 'transparent' : 'rgba(255,255,255,0.04)',
              border: `1px solid ${isCurrentToday ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.07)'}`,
              color: isCurrentToday ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.28)',
              cursor: isCurrentToday ? 'default' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            } as CSSProperties}
          >
            <ChevronRight size={11} />
          </motion.button>
        </div>
      </div>
    </BookLayout>
  )
}
