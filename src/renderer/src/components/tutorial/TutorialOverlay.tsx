import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import {
  Brain, Plus, Clock, Zap, Network, Eye, Sparkles,
  ArrowRight, ArrowLeft
} from 'lucide-react'
import { useTutorialStore } from '@store/tutorialStore'
import { useMemoryStore } from '@store/memoryStore'
import { useToast } from '@store/toastStore'
import type { LucideIcon } from 'lucide-react'

// ── Step definitions ──────────────────────────────────────────────────────

interface Step {
  icon:        LucideIcon
  iconColor:   string
  iconBg:      string
  title:       string
  body:        string
  showBeacon?: boolean    // pulsing ring near Add Memory btn
  isFinal?:    boolean
  ctaLabel?:   string
  ctaPath?:    string
}

const STEPS: Step[] = [
  {
    icon:      Brain,
    iconColor: 'text-violet-400',
    iconBg:    'bg-violet-950/50',
    title:     'Welcome to Orivane',
    body:      'Your personal intelligence model that learns from your memories, decisions, and reflections. Memories stored locally — insights powered by NVIDIA.',
  },
  {
    icon:       Plus,
    iconColor:  'text-white/70',
    iconBg:     'bg-white/[0.07]',
    title:      'Add your first reflection',
    body:       'Click "+ Add Reflection" in the top bar (highlighted above). Write a journal entry, goal, decision, or reflection — anything you want Orivane to learn from.',
    showBeacon: true,
  },
  {
    icon:      Clock,
    iconColor: 'text-emerald-400',
    iconBg:    'bg-emerald-950/50',
    title:     'Your Reflections',
    body:      'Every reflection you log deepens your psychological model. Journals teach emotion. Goals reveal intent. Decisions expose how you think under pressure. Each type is analyzed differently.',
  },
  {
    icon:      Zap,
    iconColor: 'text-cyan-400',
    iconBg:    'bg-cyan-950/50',
    title:     'Future Simulator',
    body:      'After 15+ memories, the Future Simulator can model how a scenario would play out for you — probability-weighted, grounded in your actual patterns. Not predictions. Scenarios.',
  },
  {
    icon:      Network,
    iconColor: 'text-amber-400',
    iconBg:    'bg-amber-950/50',
    title:     'Mind Map',
    body:      'Your reflections are automatically connected into a living map of goals, beliefs, habits, and projects. Auto-build it from your reflections with one click.',
  },
  {
    icon:      Eye,
    iconColor: 'text-red-400',
    iconBg:    'bg-red-950/50',
    title:     'Blind Spot Detection',
    body:      'After 10 reflections, the engine surfaces patterns you might not see in yourself — repeated mistakes, ignored warnings, bias cycles. Every blind spot is backed by exact quotes from your writing.',
  },
  {
    icon:     Sparkles,
    iconColor: 'text-amber-300',
    iconBg:    'bg-amber-950/50',
    title:    "You're all set!",
    body:     'Start writing and your psychological model will take shape. After 5 reflections, your personality profile appears. After 10, blind spots. After 15, the future simulator activates.',
    isFinal:  true,
    ctaLabel: 'Start writing',
    ctaPath:  '/memories',
  },
]

// ── Beacon: pulsing ring near the Add Memory button ───────────────────────

function AddMemoryBeacon() {
  const [pos, setPos] = useState<{ top: number; right: number } | null>(null)

  const measure = () => {
    const el = document.getElementById('add-memory-btn')
    if (!el) return
    const rect = el.getBoundingClientRect()
    setPos({ top: rect.top + rect.height / 2, right: window.innerWidth - rect.right - rect.width / 2 })
  }

  useLayoutEffect(() => {
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [])

  if (!pos) return null

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed z-[9200] pointer-events-none"
      style={{ top: pos.top - 22, right: pos.right - 22 }}
    >
      {/* Outer pulsing ring */}
      <motion.div
        className="absolute inset-0 w-11 h-11 rounded-full border-2 border-white/50"
        animate={{ scale: [1, 1.7, 1], opacity: [0.7, 0, 0.7] }}
        transition={{ duration: 1.6, repeat: Infinity, ease: 'easeOut' }}
      />
      {/* Middle ring */}
      <motion.div
        className="absolute inset-1 w-9 h-9 rounded-full border border-white/30"
        animate={{ scale: [1, 1.4, 1], opacity: [0.5, 0, 0.5] }}
        transition={{ duration: 1.6, repeat: Infinity, ease: 'easeOut', delay: 0.2 }}
      />
      {/* Center dot */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-white/70" />
    </motion.div>
  )
}

// ── Progress pills ─────────────────────────────────────────────────────────

function ProgressPills({ current, total }: { current: number; total: number }) {
  return (
    <div className="flex items-center gap-1.5">
      {Array.from({ length: total }).map((_, i) => (
        <motion.div
          key={i}
          className="h-[3px] rounded-full bg-white/15"
          animate={{ backgroundColor: i <= current ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.12)' }}
          style={{ flex: i === current ? 2 : 1 }}
          transition={{ duration: 0.3 }}
        />
      ))}
    </div>
  )
}

// ── Main overlay ───────────────────────────────────────────────────────────

export default function TutorialOverlay() {
  const { active, step, totalSteps, next, back, skip, finish } = useTutorialStore()
  const { memories, loadMemories } = useMemoryStore()
  const navigate = useNavigate()
  const toast    = useToast()
  const current  = STEPS[step]
  const isFirst  = step === 0
  const isFinal  = !!current?.isFinal

  // Load memories so we can gate the tutorial on reflection count
  useEffect(() => {
    loadMemories({ limit: 5 })
  }, [])

  // Only show tutorial after user has added 3+ real reflections (excluding onboarding seeds)
  const realMemories = memories.filter(m => (m as any).source !== 'onboarding')
  const shouldShow = active && realMemories.length >= 3

  const handleNext = () => {
    if (isFinal) {
      finish()
      if (current.ctaPath) navigate(current.ctaPath)
      toast.success('Your model is ready. Start reflecting!')
    } else {
      next()
    }
  }

  return (
    <AnimatePresence>
      {shouldShow && (
        <>
          {/* Dark overlay */}
          <motion.div
            key="tut-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 z-[9000] bg-black/72 backdrop-blur-[3px]"
            onClick={skip}
          />

          {/* Beacon for step 1 */}
          {current?.showBeacon && (
            <motion.div
              key="tut-beacon"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <AddMemoryBeacon />
            </motion.div>
          )}

          {/* Floating card */}
          <div
            className="fixed z-[9100] bottom-10 left-1/2 -translate-x-1/2"
            onClick={e => e.stopPropagation()}
          >
            <motion.div
              key="tut-card"
              initial={{ opacity: 0, y: 28, scale: 0.96 }}
              animate={{ opacity: 1, y: 0,  scale: 1    }}
              exit={{    opacity: 0, y: 16, scale: 0.97 }}
              transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-[480px] rounded-2xl bg-[#0c0c0c]/97 border border-white/[0.10]
                         shadow-modal backdrop-blur-[20px] overflow-hidden"
            >
              {/* Top shimmer line */}
              <div className="pointer-events-none absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/[0.12] to-transparent" />

              {/* Ambient corner glow */}
              <div className="pointer-events-none absolute -top-12 -right-12 w-36 h-36 rounded-full opacity-30"
                style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.04) 0%, transparent 70%)' }}
              />

              {/* Progress + counter */}
              <div className="px-6 pt-5 pb-0 flex items-center justify-between gap-4">
                <ProgressPills current={step} total={totalSteps} />
                <span className="text-[10px] text-white/20 flex-shrink-0 tabular-nums">
                  {step + 1} / {totalSteps}
                </span>
              </div>

              {/* Step content — animated per step */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={step}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0  }}
                  exit={{    opacity: 0, y: -8 }}
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                  className="p-6"
                >
                  {current && (
                    <>
                      <div className="flex items-start gap-4 mb-5">
                        <div className={`p-2.5 rounded-xl ${current.iconBg} flex-shrink-0`}>
                          <current.icon size={17} className={current.iconColor} />
                        </div>
                        <div>
                          <h3 className="text-[16px] font-semibold text-white/85 mb-2 leading-snug">
                            {current.title}
                          </h3>
                          <p className="text-[13px] text-white/40 leading-relaxed">
                            {current.body}
                          </p>
                        </div>
                      </div>

                      {/* Buttons */}
                      <div className="flex items-center justify-between">
                        <button
                          onClick={skip}
                          className="text-[11px] text-white/20 hover:text-white/45 transition-colors"
                        >
                          Skip tour
                        </button>

                        <div className="flex items-center gap-2">
                          {!isFirst && (
                            <motion.button
                              onClick={back}
                              whileHover={{ scale: 1.04 }}
                              whileTap={{ scale: 0.96 }}
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg
                                         text-[12px] text-white/32 hover:text-white/58 transition-colors"
                            >
                              <ArrowLeft size={11} />
                              Back
                            </motion.button>
                          )}

                          <motion.button
                            onClick={handleNext}
                            whileHover={{ scale: 1.03, y: -0.5 }}
                            whileTap={{ scale: 0.97 }}
                            className="relative flex items-center gap-1.5 px-5 py-2 rounded-xl
                                       bg-white/[0.09] border border-white/[0.14]
                                       text-[13px] text-white/80 font-medium
                                       hover:bg-white/[0.13] hover:text-white hover:border-white/[0.22]
                                       transition-all duration-150 overflow-hidden group"
                          >
                            {/* Shimmer sweep on hover */}
                            <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
                              style={{ background: 'linear-gradient(105deg, transparent 35%, rgba(255,255,255,0.07) 50%, transparent 65%)' }}
                            />
                            <span className="relative z-10">
                              {isFinal ? (current.ctaLabel ?? 'Done') : 'Next'}
                            </span>
                            {!isFinal && <ArrowRight size={12} className="relative z-10" />}
                          </motion.button>
                        </div>
                      </div>
                    </>
                  )}
                </motion.div>
              </AnimatePresence>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  )
}
