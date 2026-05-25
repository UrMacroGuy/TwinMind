/**
 * FeedbackWidget — floating button + slide-up modal.
 *
 * HOW TO CONNECT YOUR GOOGLE SHEET
 * ─────────────────────────────────
 * 1. Go to script.google.com → New project
 * 2. Paste the contents of feedback-apps-script.js (in the project root) into the editor
 * 3. Save, then click "Deploy → New deployment → Web app"
 *    • Execute as: Me
 *    • Who has access: Anyone
 * 4. Copy the deployment URL and paste it below.
 */

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { MessageSquarePlus, X, Star, Send, CheckCircle2, Loader2 } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { APP_VERSION } from '@hooks/useAppUpdate'

// ── Paste your deployed Apps Script URL here ──────────────────────────────────
const APPS_SCRIPT_URL = ''
// ─────────────────────────────────────────────────────────────────────────────

type Status = 'idle' | 'submitting' | 'success' | 'error'

const STAR_LABELS = ['Terrible', 'Bad', 'Okay', 'Good', 'Amazing']

export default function FeedbackWidget() {
  const [open, setOpen]       = useState(false)
  const [rating, setRating]   = useState(0)
  const [hovered, setHovered] = useState(0)
  const [message, setMessage] = useState('')
  const [name, setName]       = useState('')
  const [status, setStatus]   = useState<Status>('idle')
  const location              = useLocation()

  const canSubmit = message.trim().length >= 3 && status === 'idle'

  function reset() {
    setRating(0)
    setHovered(0)
    setMessage('')
    setName('')
    setStatus('idle')
  }

  function handleClose() {
    if (status === 'submitting') return
    setOpen(false)
    setTimeout(reset, 350)
  }

  async function handleSubmit() {
    if (!canSubmit) return
    setStatus('submitting')

    const payload = {
      rating:    rating > 0 ? rating : null,
      message:   message.trim(),
      name:      name.trim() || null,
      page:      location.pathname,
      version:   APP_VERSION,
      timestamp: new Date().toISOString(),
      userAgent: navigator.userAgent,
    }

    try {
      if (!APPS_SCRIPT_URL) {
        // Dev mode — just log it
        console.info('[Feedback]', payload)
        await new Promise(r => setTimeout(r, 800))
      } else {
        // Google Apps Script expects a no-redirect POST
        await fetch(APPS_SCRIPT_URL, {
          method:  'POST',
          mode:    'no-cors',        // Apps Script CORS is one-way; response is opaque
          headers: { 'Content-Type': 'application/json' },
          body:    JSON.stringify(payload),
        })
      }
      setStatus('success')
      setTimeout(() => { handleClose() }, 2200)
    } catch {
      setStatus('error')
    }
  }

  const displayStars = hovered || rating

  return (
    <>
      {/* ── Floating trigger button ───────────────────────────────────────── */}
      <AnimatePresence>
        {!open && (
          <motion.button
            key="fab"
            onClick={() => setOpen(true)}
            initial={{ opacity: 0, scale: 0.8, y: 12 }}
            animate={{ opacity: 1, scale: 1,   y: 0  }}
            exit={{    opacity: 0, scale: 0.8, y: 8  }}
            whileHover={{ scale: 1.06, y: -2 }}
            whileTap={{  scale: 0.94 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="
              fixed z-40 right-4 md:right-6
              bottom-[84px] md:bottom-6
              flex items-center gap-2
              pl-3.5 pr-4 py-2.5
              rounded-full
              text-[12px] font-medium text-white/80
              border border-white/[0.10]
              shadow-[0_4px_24px_rgba(0,0,0,0.7)]
              transition-colors duration-150
              hover:text-white/95 hover:border-white/[0.18]
            "
            style={{ background: 'rgba(18,18,18,0.92)', backdropFilter: 'blur(12px)' }}
          >
            <MessageSquarePlus size={15} className="text-[#0071e3]" />
            <span>Feedback</span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* ── Modal ─────────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 no-drag"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{    opacity: 0 }}
            transition={{ duration: 0.18 }}
          >
            {/* Backdrop */}
            <motion.div
              className="absolute inset-0 bg-black/65 backdrop-blur-[6px]"
              onClick={handleClose}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{    opacity: 0 }}
            />

            {/* Sheet — slides up from bottom on mobile, centres on desktop */}
            <motion.div
              className="
                relative z-10 w-full sm:max-w-md
                flex flex-col
                rounded-t-2xl sm:rounded-2xl
                border border-white/[0.08]
                overflow-hidden
              "
              style={{
                background:  '#0d0d0d',
                boxShadow:   '0 -8px 48px rgba(0,0,0,0.85), 0 0 0 1px rgba(255,255,255,0.05)',
              }}
              initial={{ opacity: 0, y: 60  }}
              animate={{ opacity: 1, y: 0   }}
              exit={{    opacity: 0, y: 40  }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            >
              {/* Drag handle (mobile) */}
              <div className="sm:hidden flex justify-center pt-3 pb-1">
                <div className="w-8 h-1 rounded-full bg-white/[0.15]" />
              </div>

              {/* Header */}
              <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.07]">
                <div>
                  <h2 className="text-[13px] font-semibold text-white/85" style={{ letterSpacing: '-0.01em' }}>
                    Share Feedback
                  </h2>
                  <p className="text-[11px] text-white/30 mt-0.5">
                    We read every single message
                  </p>
                </div>
                <motion.button
                  onClick={handleClose}
                  whileHover={{ scale: 1.08 }}
                  whileTap={{  scale: 0.92 }}
                  className="p-1.5 rounded-lg text-white/28 hover:text-white/65 hover:bg-white/[0.05] transition-colors duration-150"
                >
                  <X size={13} />
                </motion.button>
              </div>

              {/* Body */}
              <div className="px-5 py-5 space-y-5">

                {/* Success state */}
                <AnimatePresence mode="wait">
                  {status === 'success' ? (
                    <motion.div
                      key="success"
                      initial={{ opacity: 0, scale: 0.92 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{    opacity: 0 }}
                      className="flex flex-col items-center gap-3 py-6 text-center"
                    >
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ type: 'spring', stiffness: 320, damping: 20, delay: 0.05 }}
                      >
                        <CheckCircle2 size={36} className="text-emerald-400" />
                      </motion.div>
                      <div>
                        <p className="text-[14px] font-semibold text-white/85">Thank you!</p>
                        <p className="text-[12px] text-white/35 mt-1">Your feedback has been recorded.</p>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div key="form" className="space-y-4">

                      {/* Star rating */}
                      <div className="space-y-2">
                        <label className="text-[11px] font-medium text-white/40 uppercase tracking-wider">
                          How would you rate TwinMind?
                        </label>
                        <div className="flex items-center gap-1.5">
                          {[1, 2, 3, 4, 5].map(n => (
                            <motion.button
                              key={n}
                              onClick={() => setRating(n)}
                              onMouseEnter={() => setHovered(n)}
                              onMouseLeave={() => setHovered(0)}
                              whileHover={{ scale: 1.2, y: -2 }}
                              whileTap={{  scale: 0.9  }}
                              transition={{ duration: 0.12 }}
                              className="p-0.5 rounded focus:outline-none"
                            >
                              <Star
                                size={22}
                                className="transition-colors duration-100"
                                fill={n <= displayStars ? '#f59e0b' : 'transparent'}
                                stroke={n <= displayStars ? '#f59e0b' : 'rgba(255,255,255,0.18)'}
                              />
                            </motion.button>
                          ))}
                          {displayStars > 0 && (
                            <motion.span
                              key={displayStars}
                              initial={{ opacity: 0, x: 4 }}
                              animate={{ opacity: 1, x: 0 }}
                              className="ml-2 text-[11px] text-white/40"
                            >
                              {STAR_LABELS[displayStars - 1]}
                            </motion.span>
                          )}
                        </div>
                      </div>

                      {/* Message */}
                      <div className="space-y-1.5">
                        <label className="text-[11px] font-medium text-white/40 uppercase tracking-wider">
                          Your message <span className="text-[#0071e3]/70 lowercase normal-case tracking-normal">*</span>
                        </label>
                        <textarea
                          value={message}
                          onChange={e => setMessage(e.target.value)}
                          placeholder="What's working well? What could be better?"
                          rows={4}
                          className="
                            w-full resize-none rounded-[10px] px-3.5 py-2.5
                            text-[13px] text-white/80 placeholder-white/20
                            bg-white/[0.04] border border-white/[0.08]
                            focus:outline-none focus:border-[rgba(0,113,227,0.45)] focus:bg-white/[0.05]
                            transition-all duration-150
                            scrollbar-none
                          "
                          style={{ lineHeight: '1.55' }}
                        />
                        <p className="text-right text-[10px] text-white/18 tabular-nums">
                          {message.length}/1000
                        </p>
                      </div>

                      {/* Optional name */}
                      <div className="space-y-1.5">
                        <label className="text-[11px] font-medium text-white/40 uppercase tracking-wider">
                          Name or email <span className="text-white/20 lowercase normal-case tracking-normal text-[10px]">(optional)</span>
                        </label>
                        <input
                          type="text"
                          value={name}
                          onChange={e => setName(e.target.value)}
                          placeholder="So we can follow up"
                          className="
                            w-full rounded-[10px] px-3.5 py-2.5
                            text-[13px] text-white/80 placeholder-white/20
                            bg-white/[0.04] border border-white/[0.08]
                            focus:outline-none focus:border-[rgba(0,113,227,0.45)] focus:bg-white/[0.05]
                            transition-all duration-150
                          "
                        />
                      </div>

                    </motion.div>
                  )}
                </AnimatePresence>

              </div>

              {/* Footer */}
              {status !== 'success' && (
                <div className="px-5 pb-5 pt-1 flex items-center justify-between gap-3">
                  {status === 'error' && (
                    <p className="text-[11px] text-red-400/70">Failed to send — try again.</p>
                  )}
                  {status !== 'error' && <div />}

                  <motion.button
                    onClick={handleSubmit}
                    disabled={!canSubmit}
                    whileHover={canSubmit ? { scale: 1.02, y: -0.5 } : {}}
                    whileTap={canSubmit ? { scale: 0.97 } : {}}
                    className="
                      flex items-center gap-2 px-4 py-2.5 rounded-[10px]
                      text-[12px] font-semibold text-white
                      disabled:opacity-30 disabled:cursor-not-allowed
                      transition-all duration-150
                    "
                    style={{ background: '#0071e3' }}
                  >
                    {status === 'submitting' ? (
                      <><Loader2 size={13} className="animate-spin" /> Sending…</>
                    ) : (
                      <><Send size={12} /> Send feedback</>
                    )}
                  </motion.button>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
