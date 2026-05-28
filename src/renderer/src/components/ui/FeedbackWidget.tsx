/**
 * FeedbackWidget — floating button + slide-up modal.
 *
 * Submits to a Google Apps Script web-app endpoint that appends rows to a
 * Google Sheet.  Set VITE_FEEDBACK_URL in .env.local to activate.
 * Without the URL the widget renders but submissions are silently skipped
 * (useful for local dev without the sheet wired up).
 */
import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { MessageSquarePlus, X, Send, Star, CheckCircle2 } from 'lucide-react'
import { useLocation } from 'react-router-dom'

// ── Config ────────────────────────────────────────────────────────────────────

const ENDPOINT = (import.meta as unknown as { env: Record<string, string> }).env
  ?.VITE_FEEDBACK_URL ?? ''

// ── Star rating ───────────────────────────────────────────────────────────────

function StarRating({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const [hovered, setHovered] = useState(0)
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map(n => (
        <button
          key={n}
          type="button"
          onMouseEnter={() => setHovered(n)}
          onMouseLeave={() => setHovered(0)}
          onClick={() => onChange(n)}
          className="p-0.5 transition-transform hover:scale-110"
        >
          <Star
            size={18}
            className={`transition-colors ${
              n <= (hovered || value)
                ? 'text-amber-400 fill-amber-400'
                : 'text-white/20'
            }`}
          />
        </button>
      ))}
    </div>
  )
}

// ── Main widget ───────────────────────────────────────────────────────────────

export default function FeedbackWidget() {
  const location = useLocation()
  const [open, setOpen]       = useState(false)
  const [name, setName]             = useState('')
  const [description, setDescription] = useState('')
  const [message, setMessage]       = useState('')
  const [rating, setRating]         = useState(0)
  const [sending, setSending]       = useState(false)
  const [done, setDone]             = useState(false)

  const reset = () => {
    setName(''); setDescription(''); setMessage(''); setRating(0); setDone(false); setSending(false)
  }

  const close = () => { setOpen(false); setTimeout(reset, 400) }

  const submit = async () => {
    if (!message.trim()) return
    setSending(true)

    const payload = {
      name:        name.trim() || 'Anonymous',
      description: description.trim(),
      message:     message.trim(),
      rating:      rating || null,
      page:        location.pathname,
      timestamp:   new Date().toISOString(),
      userAgent:   navigator.userAgent,
    }

    try {
      if (ENDPOINT) {
        // fire-and-forget with no-cors (Google Apps Script CORS quirk)
        fetch(ENDPOINT, {
          method: 'POST',
          mode:   'no-cors',
          body:   JSON.stringify(payload),
        }).catch(() => {/* swallow — sheet still receives it */})
      }
      // Optimistic success — no-cors means we can't read the response anyway
      setDone(true)
      setTimeout(close, 2200)
    } catch {
      setSending(false)
    }
  }

  return (
    <>
      {/* ── Floating trigger button ────────────────────────────────────────── */}
      <motion.button
        onClick={() => { setOpen(true); setDone(false) }}
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.93 }}
        className="
          fixed z-[60] right-4 bottom-[84px] md:bottom-6 md:right-6
          flex items-center gap-2
          px-3.5 py-2.5 rounded-full
          bg-white/[0.07] hover:bg-white/[0.11]
          border border-white/[0.10] hover:border-white/[0.18]
          text-white/55 hover:text-white/80
          shadow-lg shadow-black/30
          backdrop-blur-xl
          transition-colors duration-150
          select-none
        "
        style={{ bottom: 'calc(env(safe-area-inset-bottom) + 76px)' }}
        aria-label="Share feedback"
      >
        <MessageSquarePlus size={15} />
        <span className="text-[12px] font-medium hidden sm:inline">Feedback</span>
      </motion.button>

      {/* ── Modal ─────────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {open && (
          <>
            {/* Backdrop */}
            <motion.div
              key="fb-bd"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="fixed inset-0 z-[70] bg-black/55 backdrop-blur-sm"
              onClick={close}
            />

            {/* Panel */}
            <motion.div
              key="fb-panel"
              initial={{ opacity: 0, y: 24, scale: 0.97 }}
              animate={{ opacity: 1, y: 0,  scale: 1    }}
              exit={{   opacity: 0, y: 16,  scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 400, damping: 34 }}
              className="
                fixed z-[80] right-4 left-4
                md:left-auto md:right-6 md:w-[360px]
                bottom-4 md:bottom-6
                rounded-2xl overflow-hidden
              "
              style={{
                background:  'rgba(10,10,10,0.97)',
                border:      '1px solid rgba(255,255,255,0.09)',
                boxShadow:   '0 24px 60px rgba(0,0,0,0.6)',
                paddingBottom: 'env(safe-area-inset-bottom)',
              }}
            >
              {/* Header */}
              <div className="flex items-center justify-between px-5 pt-5 pb-3">
                <div>
                  <h3 className="text-[14px] font-semibold text-white/85">Share Feedback</h3>
                  <p className="text-[11px] text-white/30 mt-0.5">We read every message.</p>
                </div>
                <button
                  onClick={close}
                  className="p-1.5 rounded-lg text-white/25 hover:text-white/55 hover:bg-white/[0.06] transition-all"
                >
                  <X size={15} />
                </button>
              </div>

              <div className="px-5 pb-5">
                <AnimatePresence mode="wait">
                  {done ? (
                    /* ── Success state ── */
                    <motion.div
                      key="success"
                      initial={{ opacity: 0, scale: 0.94 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0 }}
                      className="flex flex-col items-center justify-center py-8 gap-3"
                    >
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ type: 'spring', stiffness: 300, damping: 20, delay: 0.1 }}
                      >
                        <CheckCircle2 size={36} className="text-emerald-400/80" />
                      </motion.div>
                      <p className="text-[13px] font-medium text-white/75">Thanks for the feedback!</p>
                      <p className="text-[11px] text-white/30">It's been sent to our sheet.</p>
                    </motion.div>
                  ) : (
                    /* ── Form ── */
                    <motion.div
                      key="form"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="space-y-3"
                    >
                      {/* Name */}
                      <div>
                        <p className="text-[10px] font-medium text-white/30 uppercase tracking-wider mb-1.5">
                          Name <span className="normal-case text-white/18">(optional)</span>
                        </p>
                        <input
                          type="text"
                          value={name}
                          onChange={e => setName(e.target.value)}
                          placeholder="Your name"
                          className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/[0.07] text-[12px] text-white/70 placeholder-white/18 focus:outline-none focus:border-white/[0.16] transition-colors"
                        />
                      </div>

                      {/* Description (short subject) */}
                      <div>
                        <p className="text-[10px] font-medium text-white/30 uppercase tracking-wider mb-1.5">
                          Description <span className="normal-case text-white/18">(optional)</span>
                        </p>
                        <input
                          type="text"
                          value={description}
                          onChange={e => setDescription(e.target.value)}
                          placeholder="e.g. Bug on Goals page, Feature idea…"
                          className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/[0.07] text-[12px] text-white/70 placeholder-white/18 focus:outline-none focus:border-white/[0.16] transition-colors"
                        />
                      </div>

                      {/* Rating */}
                      <div>
                        <p className="text-[10px] font-medium text-white/30 uppercase tracking-wider mb-1.5">
                          Rating <span className="normal-case text-white/18">(optional)</span>
                        </p>
                        <StarRating value={rating} onChange={setRating} />
                      </div>

                      {/* Message */}
                      <div>
                        <p className="text-[10px] font-medium text-white/30 uppercase tracking-wider mb-1.5">
                          Message
                        </p>
                        <textarea
                          value={message}
                          onChange={e => setMessage(e.target.value)}
                          placeholder="What's on your mind? Bug, idea, praise — anything goes."
                          rows={4}
                          className="w-full px-3 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.07] text-[12px] text-white/70 placeholder-white/18 resize-none focus:outline-none focus:border-white/[0.16] transition-colors leading-relaxed"
                        />
                      </div>

                      {/* Submit */}
                      <motion.button
                        onClick={submit}
                        disabled={!message.trim() || sending}
                        whileHover={message.trim() ? { scale: 1.02 } : {}}
                        whileTap={message.trim() ? { scale: 0.97 } : {}}
                        className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-white/[0.08] border border-white/[0.12] text-[12.5px] font-medium text-white/72 hover:bg-white/[0.12] hover:text-white/90 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                      >
                        {sending ? (
                          <motion.div
                            animate={{ rotate: 360 }}
                            transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
                            className="w-3.5 h-3.5 border border-white/30 border-t-white/70 rounded-full"
                          />
                        ) : (
                          <>
                            <Send size={12} />
                            Send feedback
                          </>
                        )}
                      </motion.button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  )
}
