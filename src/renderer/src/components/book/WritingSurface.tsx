import { useRef, useState, useCallback, CSSProperties } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

interface Props {
  placeholder?: string
  onSubmit: (text: string) => void
  isSubmitting?: boolean
}

/* Hairline ruled lines that align with 28px line-height text */
const RULED_LINES =
  'repeating-linear-gradient(to bottom, transparent 0px, transparent 27px, rgba(100,80,60,0.09) 27px, rgba(100,80,60,0.09) 28px)'

export function WritingSurface({
  placeholder = 'Begin writing…',
  onSubmit,
  isSubmitting = false,
}: Props) {
  const [value, setValue] = useState('')
  const ref = useRef<HTMLTextAreaElement>(null)

  const autoResize = useCallback(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [])

  const handleSubmit = useCallback(() => {
    const text = value.trim()
    if (!text || isSubmitting) return
    onSubmit(text)
    setValue('')
    if (ref.current) ref.current.style.height = 'auto'
  }, [value, isSubmitting, onSubmit])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault()
      handleSubmit()
    }
  }

  const hasContent = value.trim().length > 0

  const containerStyle: CSSProperties = {
    position: 'relative',
    /* Ruled-line background aligns with 28px line-height */
    backgroundImage: RULED_LINES,
    backgroundSize: '100% 28px',
    /* Offset so first rule appears at the right position (below first line of text) */
    backgroundPositionY: '27px',
    paddingBottom: 4,
  }

  const textareaStyle: CSSProperties = {
    display: 'block',
    width: '100%',
    resize: 'none',
    border: 'none',
    outline: 'none',
    background: 'transparent',
    fontFamily: 'var(--font-serif)',
    fontSize: 14.5,
    lineHeight: '28px',
    color: 'var(--ink-dark)',
    caretColor: 'var(--ink-accent)',
    userSelect: 'text',
    WebkitUserSelect: 'text',
    padding: 0,
    minHeight: 84, /* 3 lines × 28px */
  }

  return (
    <div>
      <style>{`
        .journal-textarea::placeholder {
          font-family: var(--font-serif);
          font-style: italic;
          color: var(--ink-faint);
        }
        .journal-textarea:focus { outline: none; }
      `}</style>

      <div style={containerStyle}>
        <textarea
          ref={ref}
          className="journal-textarea"
          value={value}
          onChange={(e) => { setValue(e.target.value); autoResize() }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          rows={3}
          style={textareaStyle}
        />
      </div>

      <AnimatePresence>
        {hasContent && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 12 }}
          >
            <motion.button
              onClick={handleSubmit}
              disabled={isSubmitting}
              whileHover={{ opacity: 0.80 }}
              whileTap={{ scale: 0.96 }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                padding: '5px 16px',
                fontFamily: 'var(--font-serif)',
                fontSize: 10,
                letterSpacing: '0.15em',
                textTransform: 'uppercase',
                background: 'var(--ink-dark)',
                color: 'var(--paper-warm)',
                border: 'none',
                borderRadius: 2,
                cursor: isSubmitting ? 'wait' : 'pointer',
              } as CSSProperties}
            >
              {isSubmitting ? 'Saving…' : 'Record entry'}
            </motion.button>
            <span
              style={{
                fontFamily: 'var(--font-serif)',
                fontSize: 10,
                color: 'var(--ink-faint)',
                fontStyle: 'italic',
              }}
            >
              or ⌘↩
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
