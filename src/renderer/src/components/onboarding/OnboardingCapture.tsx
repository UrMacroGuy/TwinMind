import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowRight, Sparkles } from 'lucide-react'
import type { MemoryType } from '../../../../shared/types'

const ONBOARDING_KEY = 'tm:onboarding_done'

const STEPS: { prompt: string; subtext: string; type: MemoryType; placeholder: string }[] = [
  {
    prompt: 'What\'s on your mind right now?',
    subtext: 'A thought, feeling, problem — anything. Your psychological model starts here.',
    type: 'journal',
    placeholder: 'Just start typing…',
  },
  {
    prompt: 'What are you working toward lately?',
    subtext: 'A goal, project, or something you want to get done.',
    type: 'goal',
    placeholder: 'Something you\'re building, learning, or chasing…',
  },
  {
    prompt: 'What\'s something important you recently learned?',
    subtext: 'About yourself, your work, or the world.',
    type: 'reflection',
    placeholder: 'A lesson, realization, or shift in thinking…',
  },
]

interface Props {
  onComplete: () => void
}

export default function OnboardingCapture({ onComplete }: Props) {
  const [step, setStep]         = useState(0)
  const [input, setInput]       = useState('')
  const [saving, setSaving]     = useState(false)
  const [exiting, setExiting]   = useState(false)
  const [entries, setEntries]   = useState<string[]>([])
  const inputRef                = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    // Auto-focus the textarea whenever the step changes
    const t = setTimeout(() => inputRef.current?.focus(), 350)
    return () => clearTimeout(t)
  }, [step])

  const handleSubmit = async () => {
    const text = input.trim()
    if (!text || saving) return

    setSaving(true)
    try {
      await window.api.memory.create({
        content:  text,
        type:     STEPS[step].type,
        source:   'onboarding',
        tags:     ['onboarding'],
        metadata: { onboardingStep: step + 1 },
      })
      setEntries(prev => [...prev, text])
    } catch (e) {
      console.warn('[Onboarding] Failed to save memory:', e)
      // Don't block — let them continue even if save fails
    } finally {
      setSaving(false)
    }

    setInput('')

    if (step < STEPS.length - 1) {
      setStep(s => s + 1)
    } else {
      // All 3 done — mark complete and fade out
      localStorage.setItem(ONBOARDING_KEY, '1')
      setExiting(true)
      setTimeout(onComplete, 700)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  const currentStep = STEPS[step]

  return (
    <AnimatePresence>
      {!exiting && (
        <motion.div
          key="onboarding"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6, ease: 'easeInOut' }}
          className="fixed inset-0 z-[999] flex flex-col items-center justify-center bg-black px-6"
        >
          {/* Subtle radial glow */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background: 'radial-gradient(ellipse 60% 50% at 50% 50%, rgba(99,102,241,0.06) 0%, transparent 70%)',
            }}
          />

          {/* Logo / brand */}
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.5 }}
            className="flex items-center gap-2 mb-16"
          >
            <div className="w-7 h-7 rounded-xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center">
              <Sparkles size={14} className="text-indigo-400" />
            </div>
            <span className="text-[15px] font-semibold text-white/60 tracking-tight">Orivane</span>
          </motion.div>

          {/* Step progress dots + constellation trail */}
          <div className="flex flex-col items-center gap-1.5 mb-10">
            <div className="flex items-center gap-2">
              {STEPS.map((_, i) => (
                <motion.div
                  key={i}
                  animate={{
                    width:           i === step ? 20 : 6,
                    backgroundColor: i < step
                      ? 'rgba(99,102,241,0.8)'
                      : i === step
                        ? 'rgba(165,180,252,0.9)'
                        : 'rgba(255,255,255,0.12)',
                  }}
                  transition={{ duration: 0.3 }}
                  className="h-1.5 rounded-full"
                />
              ))}
            </div>
            {/* Constellation connecting line */}
            <div className="relative h-px" style={{ width: 48 }}>
              <div className="absolute inset-0 rounded-full bg-white/[0.06]" />
              <motion.div
                className="absolute inset-y-0 left-0 rounded-full"
                style={{ background: 'linear-gradient(90deg, rgba(99,102,241,0.7), rgba(165,180,252,0.45))' }}
                animate={{ width: step === 0 ? '0%' : step === 1 ? '50%' : '100%' }}
                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              />
              {/* Travelling glow particle */}
              {step > 0 && (
                <motion.div
                  className="absolute top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full"
                  style={{ background: 'rgba(165,180,252,0.95)', boxShadow: '0 0 5px rgba(99,102,241,0.9)', marginLeft: -3 }}
                  animate={{ left: step === 1 ? 21 : 45 }}
                  transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                />
              )}
            </div>
          </div>

          {/* Prompt */}
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-lg text-center mb-8"
            >
              <h1 className="text-[26px] md:text-[30px] font-semibold text-white/88 tracking-tight leading-snug mb-3">
                {currentStep.prompt}
              </h1>
              <p className="text-[14px] text-white/35 leading-relaxed">
                {currentStep.subtext}
              </p>
            </motion.div>
          </AnimatePresence>

          {/* Input */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15, duration: 0.4 }}
            className="w-full max-w-lg"
          >
            <div className="relative rounded-2xl border border-white/[0.09] bg-white/[0.03] focus-within:border-indigo-500/40 focus-within:bg-white/[0.045] transition-all duration-200">
              <textarea
                ref={inputRef}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={currentStep.placeholder}
                rows={3}
                className="w-full resize-none bg-transparent px-5 pt-4 pb-12 text-[15px] text-white/80 placeholder-white/20 outline-none leading-relaxed"
              />
              {/* Submit button inside textarea */}
              <div className="absolute bottom-3 right-3 flex items-center gap-2">
                <span className="text-[11px] text-white/18">Enter ↵</span>
                <motion.button
                  onClick={handleSubmit}
                  disabled={!input.trim() || saving}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-500/80 hover:bg-indigo-500 disabled:opacity-30 disabled:cursor-not-allowed text-white text-[12px] font-medium transition-colors"
                >
                  {saving ? (
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 0.7, repeat: Infinity, ease: 'linear' }}
                      className="w-3 h-3 border border-white/40 border-t-white rounded-full"
                    />
                  ) : (
                    <>
                      {step < STEPS.length - 1 ? 'Next' : 'Finish'}
                      <ArrowRight size={11} />
                    </>
                  )}
                </motion.button>
              </div>
            </div>

            {/* Skip */}
            <div className="mt-4 text-center">
              <button
                onClick={() => {
                  localStorage.setItem(ONBOARDING_KEY, '1')
                  setExiting(true)
                  setTimeout(onComplete, 700)
                }}
                className="text-[12px] text-white/18 hover:text-white/40 transition-colors"
              >
                Skip for now
              </button>
            </div>
          </motion.div>

          {/* Previous entries — subtle echo */}
          <AnimatePresence>
            {entries.length > 0 && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="mt-10 w-full max-w-lg space-y-1.5"
              >
                {entries.map((e, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="flex items-start gap-2.5 px-4 py-2.5 rounded-xl bg-white/[0.025] border border-white/[0.04]"
                  >
                    <div className="w-1 h-1 rounded-full bg-indigo-400/60 mt-1.5 flex-shrink-0" />
                    <p className="text-[12px] text-white/35 leading-relaxed line-clamp-2">{e}</p>
                  </motion.div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/** Returns true if this user needs onboarding (never done it + no memories yet) */
export async function shouldShowOnboarding(): Promise<boolean> {
  if (localStorage.getItem(ONBOARDING_KEY)) return false
  try {
    const memories = await window.api.memory.list({ limit: 1 })
    return memories.length === 0
  } catch {
    return false // if we can't check, don't block
  }
}
