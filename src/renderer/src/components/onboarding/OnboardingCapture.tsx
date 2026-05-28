import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowRight, Brain, CheckCircle2, Mail, User } from 'lucide-react'
import type { MemoryType } from '../../../../shared/types'
import {
  buildPsychProfile,
  savePsychProfile,
  type OnboardingAnswers,
} from '../../lib/psychProfile'

const ONBOARDING_KEY = 'tm:onboarding_done'
const AMBER = 'rgba(217,119,6,1)'

// ── Question definitions ────────────────────────────────────────────────────

interface Question {
  id:          keyof OnboardingAnswers
  question:    string
  subtext:     string
  placeholder: string
  tags:        string[]
}

const QUESTIONS: Question[] = [
  {
    id:          'pattern',
    question:    'What pattern keeps repeating in your life — no matter how many times you try to break it?',
    subtext:     'Not a bad habit. A deeper loop. The kind you recognise only in hindsight.',
    placeholder: 'I keep ending up in situations where…',
    tags:        ['procrastination', 'people-pleasing', 'overthinking', 'self-doubt', 'avoidance', 'perfectionism'],
  },
  {
    id:          'goal',
    question:    'What goal do you keep returning to in your mind — but haven\'t fully committed to?',
    subtext:     'Something you\'ve thought about more than once. Maybe more than a hundred times.',
    placeholder: 'The thing I keep orbiting without landing on is…',
    tags:        ['health', 'career change', 'creative work', 'learning', 'relationships', 'finances'],
  },
  {
    id:          'identity',
    question:    'What kind of person are you actively trying to become?',
    subtext:     'Not who you are right now. Who you feel yourself becoming — or struggling to become.',
    placeholder: 'I\'m trying to become someone who…',
    tags:        ['disciplined', 'present', 'creative', 'confident', 'calm', 'authentic'],
  },
  {
    id:          'misunderstood',
    question:    'What do people consistently misunderstand about you?',
    subtext:     'The thing you\'ve tried to explain and they still don\'t quite get.',
    placeholder: 'People think I\'m ___ but actually I\'m…',
    tags:        ['too intense', 'too quiet', 'too ambitious', 'too cautious', 'complex', 'private'],
  },
  {
    id:          'conflict',
    question:    'What\'s your biggest internal conflict right now?',
    subtext:     'Two parts of you pulling in opposite directions. Both have a point.',
    placeholder: 'Part of me wants ___, but another part of me…',
    tags:        ['stability vs freedom', 'rest vs ambition', 'connection vs independence', 'risk vs safety'],
  },
  {
    id:          'habit',
    question:    'What habit — when you actually keep it up — makes everything feel better?',
    subtext:     'The thing that works. The one you keep dropping.',
    placeholder: 'When I actually do ___, everything else seems to…',
    tags:        ['exercise', 'writing', 'sleep', 'meditation', 'creating', 'planning'],
  },
]

// ── Building steps ──────────────────────────────────────────────────────────

const BUILD_STEPS = [
  'Analyzing your patterns…',
  'Mapping your cognitive profile…',
  'Identifying recurring themes…',
  'Building your psychological model…',
  'Calibrating your intelligence layer…',
]

// ── Phase type ──────────────────────────────────────────────────────────────

type Phase = 'welcome' | 'question' | 'building' | 'capture-email' | 'capture-name'

interface Props {
  onComplete: () => void
}

// ── Ambient orb ─────────────────────────────────────────────────────────────

function AmbientOrb({ color = 'rgba(217,119,6,0.12)' }: { color?: string }) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      <motion.div
        className="absolute rounded-full"
        style={{
          width: 700, height: 700,
          left: '50%', top: '50%',
          marginLeft: -350, marginTop: -350,
          background: `radial-gradient(circle, ${color} 0%, transparent 65%)`,
          filter: 'blur(80px)',
        }}
        animate={{ scale: [1, 1.07, 1], opacity: [0.5, 0.75, 0.5] }}
        transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
      />
    </div>
  )
}

// ── Welcome screen ───────────────────────────────────────────────────────────

function WelcomeScreen({ onStart }: { onStart: () => void }) {
  return (
    <motion.div
      key="welcome"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.5 }}
      className="flex flex-col items-center justify-center text-center px-8 max-w-lg mx-auto"
    >
      {/* Logo */}
      <motion.div
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="flex items-center gap-2.5 mb-14"
      >
        <div
          className="w-8 h-8 rounded-xl flex items-center justify-center"
          style={{ background: 'rgba(217,119,6,0.15)', border: '1px solid rgba(217,119,6,0.3)' }}
        >
          <Brain size={15} className="text-amber-400" />
        </div>
        <span className="text-[16px] font-semibold tracking-tight" style={{ color: 'rgba(255,255,255,0.55)' }}>
          Orivane
        </span>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
      >
        <h1
          className="text-[38px] md:text-[46px] font-bold leading-[1.1] tracking-tight mb-5"
          style={{ color: 'rgba(255,255,255,0.9)' }}
        >
          Before we begin,<br />
          <span style={{
            background: 'linear-gradient(135deg, rgba(251,191,36,0.95), rgba(217,119,6,0.9))',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}>
            tell us about you.
          </span>
        </h1>
        <p className="text-[15px] leading-relaxed" style={{ color: 'rgba(255,255,255,0.35)' }}>
          Six questions. No right answers. Everything stays on your device.
          <br />
          Your answers shape how Orivane understands and talks to you.
        </p>
      </motion.div>

      <motion.button
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.55, duration: 0.5 }}
        onClick={onStart}
        whileHover={{ scale: 1.03, y: -1 }}
        whileTap={{ scale: 0.97 }}
        className="mt-10 relative flex items-center gap-2 px-7 py-3.5 rounded-2xl text-[14px] font-semibold overflow-hidden group"
        style={{
          background: 'linear-gradient(135deg, rgba(180,83,9,0.9), rgba(217,119,6,1))',
          color: 'rgba(255,255,255,0.95)',
          boxShadow: '0 0 28px rgba(217,119,6,0.35), 0 2px 8px rgba(0,0,0,0.4)',
        }}
      >
        <div
          className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
          style={{ background: 'linear-gradient(105deg, transparent 30%, rgba(255,255,255,0.1) 50%, transparent 70%)' }}
        />
        <span className="relative z-10">Begin</span>
        <ArrowRight size={14} className="relative z-10" />
      </motion.button>

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.75, duration: 0.5 }}
        className="mt-5 text-[11px]"
        style={{ color: 'rgba(255,255,255,0.18)' }}
      >
        Stored locally · Never uploaded · Powered by NVIDIA on-device AI
      </motion.p>
    </motion.div>
  )
}

// ── Tag chip ─────────────────────────────────────────────────────────────────

function TagChip({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <motion.button
      onClick={onClick}
      whileHover={{ scale: 1.04, y: -1 }}
      whileTap={{ scale: 0.96 }}
      className="px-3 py-1.5 rounded-full text-[11px] transition-all duration-150"
      style={{
        background: 'rgba(255,255,255,0.04)',
        border: '1px solid rgba(255,255,255,0.08)',
        color: 'rgba(255,255,255,0.45)',
      }}
    >
      {label}
    </motion.button>
  )
}

// ── Question screen ──────────────────────────────────────────────────────────

function QuestionScreen({
  question, qIndex, total, onNext, onSkipAll,
}: {
  question:  Question
  qIndex:    number
  total:     number
  onNext:    (text: string) => Promise<void>
  onSkipAll: () => void
}) {
  const [input,   setInput]   = useState('')
  const [saving,  setSaving]  = useState(false)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    setInput('')
    const t = setTimeout(() => inputRef.current?.focus(), 320)
    return () => clearTimeout(t)
  }, [qIndex])

  const canSubmit = input.trim().length >= 2

  const handleSubmit = async () => {
    const text = input.trim()
    if (!canSubmit || saving) return
    setSaving(true)
    await onNext(text)
    setSaving(false)
  }

  const handleTag = (tag: string) => {
    setInput(prev => {
      const trimmed = prev.trim()
      // Don't re-append the same tag
      if (trimmed.toLowerCase().includes(tag.toLowerCase())) return prev
      return trimmed ? `${trimmed} ${tag}` : tag
    })
    inputRef.current?.focus()
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  const progress = (qIndex / total) * 100

  return (
    <motion.div
      key={`q-${qIndex}`}
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -16 }}
      transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
      className="w-full max-w-[540px] mx-auto px-6 flex flex-col"
    >
      {/* Progress */}
      <div className="mb-10">
        <div className="flex items-center justify-between mb-2.5">
          <div className="flex items-center gap-1.5">
            {Array.from({ length: total }).map((_, i) => (
              <motion.div
                key={i}
                className="h-[3px] rounded-full"
                animate={{
                  width: i === qIndex ? 22 : 6,
                  backgroundColor:
                    i < qIndex ? AMBER
                    : i === qIndex ? 'rgba(251,191,36,0.85)'
                    : 'rgba(255,255,255,0.10)',
                }}
                transition={{ duration: 0.3 }}
              />
            ))}
          </div>
          <span className="text-[10px] tabular-nums" style={{ color: 'rgba(255,255,255,0.2)' }}>
            {qIndex + 1} of {total}
          </span>
        </div>
        <div className="h-px w-full rounded-full" style={{ background: 'rgba(255,255,255,0.06)' }}>
          <motion.div
            className="h-full rounded-full"
            style={{ background: 'linear-gradient(90deg, rgba(180,83,9,0.8), rgba(217,119,6,0.9))' }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          />
        </div>
      </div>

      {/* Question text */}
      <div className="mb-8">
        <h2
          className="text-[26px] md:text-[30px] font-semibold leading-[1.2] tracking-tight mb-3"
          style={{ color: 'rgba(255,255,255,0.88)' }}
        >
          {question.question}
        </h2>
        <p className="text-[13px] leading-relaxed" style={{ color: 'rgba(255,255,255,0.32)' }}>
          {question.subtext}
        </p>
      </div>

      {/* Textarea */}
      <div
        className="relative rounded-2xl transition-all duration-200"
        style={{
          background: 'rgba(255,255,255,0.025)',
          border: `1px solid ${canSubmit ? 'rgba(217,119,6,0.35)' : 'rgba(255,255,255,0.07)'}`,
          boxShadow: canSubmit ? '0 0 20px rgba(217,119,6,0.06)' : 'none',
        }}
      >
        <textarea
          ref={inputRef}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={question.placeholder}
          rows={4}
          className="w-full resize-none bg-transparent px-5 pt-4 pb-14 text-[15px] outline-none leading-relaxed"
          style={{ color: 'rgba(255,255,255,0.82)', caretColor: AMBER }}
        />
        <style>{`textarea::placeholder { color: rgba(255,255,255,0.18); }`}</style>

        {/* Toolbar */}
        <div className="absolute bottom-3 left-4 right-3 flex items-center justify-between">
          <span className="text-[10px]" style={{ color: 'rgba(255,255,255,0.14)' }}>↵ to continue</span>
          <motion.button
            onClick={handleSubmit}
            disabled={!canSubmit || saving}
            whileHover={canSubmit ? { scale: 1.04, y: -0.5 } : {}}
            whileTap={canSubmit ? { scale: 0.96 } : {}}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-[12px] font-medium transition-all duration-200 overflow-hidden"
            style={canSubmit ? {
              background: 'linear-gradient(135deg, rgba(180,83,9,0.9), rgba(217,119,6,1))',
              color: 'rgba(255,255,255,0.95)',
              boxShadow: '0 0 12px rgba(217,119,6,0.3)',
            } : {
              background: 'rgba(255,255,255,0.05)',
              color: 'rgba(255,255,255,0.25)',
              cursor: 'default',
            }}
          >
            {saving ? (
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 0.7, repeat: Infinity, ease: 'linear' }}
                className="w-3 h-3 border border-white/40 border-t-white rounded-full"
              />
            ) : (
              <>
                <span>{qIndex < total - 1 ? 'Next' : 'Finish'}</span>
                <ArrowRight size={11} />
              </>
            )}
          </motion.button>
        </div>
      </div>

      {/* Tag chips */}
      <div className="mt-4 flex flex-wrap gap-2">
        {question.tags.map(tag => (
          <TagChip key={tag} label={tag} onClick={() => handleTag(tag)} />
        ))}
      </div>

      {/* Skip */}
      <div className="mt-6 text-center">
        <button
          onClick={onSkipAll}
          className="text-[11px] transition-colors duration-150"
          style={{ color: 'rgba(255,255,255,0.16)' }}
          onMouseEnter={e => ((e.target as HTMLElement).style.color = 'rgba(255,255,255,0.38)')}
          onMouseLeave={e => ((e.target as HTMLElement).style.color = 'rgba(255,255,255,0.16)')}
        >
          Skip for now
        </button>
      </div>
    </motion.div>
  )
}

// ── Building screen ──────────────────────────────────────────────────────────

function BuildingScreen({ onDone }: { onDone: () => void }) {
  const [stepIdx,   setStepIdx]   = useState(0)
  const [complete,  setComplete]  = useState(false)

  useEffect(() => {
    const advance = (i: number) => {
      if (i >= BUILD_STEPS.length) {
        setComplete(true)
        setTimeout(onDone, 900)
        return
      }
      setStepIdx(i)
      setTimeout(() => advance(i + 1), 820)
    }
    const t = setTimeout(() => advance(0), 300)
    return () => clearTimeout(t)
  }, [onDone])

  return (
    <motion.div
      key="building"
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 1.02 }}
      transition={{ duration: 0.5 }}
      className="flex flex-col items-center justify-center text-center px-8 max-w-sm mx-auto"
    >
      {/* Orbital animation */}
      <div className="relative w-28 h-28 mb-10">
        {/* Core */}
        <motion.div
          className="absolute inset-0 flex items-center justify-center"
          animate={complete ? { scale: [1, 1.2, 1] } : {}}
          transition={{ duration: 0.4 }}
        >
          <div
            className="w-14 h-14 rounded-full flex items-center justify-center transition-all duration-400"
            style={{
              background: complete
                ? 'linear-gradient(135deg, rgba(180,83,9,0.9), rgba(217,119,6,1))'
                : 'rgba(217,119,6,0.12)',
              border: `1px solid ${complete ? 'rgba(217,119,6,0.6)' : 'rgba(217,119,6,0.2)'}`,
              boxShadow: complete ? '0 0 30px rgba(217,119,6,0.4)' : '0 0 15px rgba(217,119,6,0.1)',
            }}
          >
            {complete
              ? <CheckCircle2 size={22} className="text-white" />
              : <Brain size={18} className="text-amber-400" />
            }
          </div>
        </motion.div>

        {/* Orbit 1 */}
        <motion.div
          className="absolute inset-0 rounded-full"
          style={{ border: '1px solid rgba(217,119,6,0.15)' }}
          animate={{ rotate: 360 }}
          transition={{ duration: 3.5, repeat: Infinity, ease: 'linear' }}
        >
          <div
            className="absolute w-2.5 h-2.5 rounded-full left-1/2 -translate-x-1/2"
            style={{
              top: -5,
              background: 'rgba(251,191,36,0.7)',
              boxShadow: '0 0 6px rgba(217,119,6,0.6)',
            }}
          />
        </motion.div>

        {/* Orbit 2 */}
        <motion.div
          className="absolute inset-[14px] rounded-full"
          style={{ border: '1px solid rgba(217,119,6,0.08)' }}
          animate={{ rotate: -360 }}
          transition={{ duration: 2.2, repeat: Infinity, ease: 'linear' }}
        >
          <div
            className="absolute w-1.5 h-1.5 rounded-full left-1/2 -translate-x-1/2"
            style={{ top: -3, background: 'rgba(217,119,6,0.5)' }}
          />
        </motion.div>
      </div>

      {/* Message */}
      <AnimatePresence mode="wait">
        <motion.div
          key={complete ? 'done' : stepIdx}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.25 }}
          className="mb-2"
        >
          <p className="text-[18px] font-semibold tracking-tight" style={{ color: 'rgba(255,255,255,0.85)' }}>
            {complete ? 'Your model is ready.' : BUILD_STEPS[stepIdx]}
          </p>
        </motion.div>
      </AnimatePresence>

      <p className="text-[12px]" style={{ color: 'rgba(255,255,255,0.28)' }}>
        {complete ? 'Taking you to your dashboard…' : 'Building your psychological profile'}
      </p>

      {!complete && (
        <div className="flex items-center gap-1.5 mt-8">
          {BUILD_STEPS.map((_, i) => (
            <motion.div
              key={i}
              className="w-1.5 h-1.5 rounded-full"
              animate={{
                backgroundColor:
                  i < stepIdx ? AMBER
                  : i === stepIdx ? 'rgba(251,191,36,0.7)'
                  : 'rgba(255,255,255,0.10)',
                scale: i === stepIdx ? 1.3 : 1,
              }}
              transition={{ duration: 0.3 }}
            />
          ))}
        </div>
      )}
    </motion.div>
  )
}

// ── Capture screen (email / name) ────────────────────────────────────────────

function CaptureScreen({
  type, title, subtitle, placeholder, onNext, onSkip,
}: {
  type: 'email' | 'name'
  title: string
  subtitle: string
  placeholder: string
  onNext: (value: string) => void
  onSkip: () => void
}) {
  const [value, setValue] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const t = setTimeout(() => inputRef.current?.focus(), 200)
    return () => clearTimeout(t)
  }, [])

  const canSubmit = value.trim().length >= 1

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && canSubmit) onNext(value.trim())
  }

  return (
    <motion.div
      key={`capture-${type}`}
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -16 }}
      transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
      className="w-full max-w-[440px] mx-auto px-6 flex flex-col items-center text-center"
    >
      {/* Icon orb */}
      <motion.div
        className="w-16 h-16 rounded-2xl mb-8 flex items-center justify-center"
        style={{ background: 'rgba(217,119,6,0.12)', border: '1px solid rgba(217,119,6,0.25)' }}
        animate={{ scale: [1, 1.04, 1], boxShadow: ['0 0 0px rgba(217,119,6,0)', '0 0 20px rgba(217,119,6,0.12)', '0 0 0px rgba(217,119,6,0)'] }}
        transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
      >
        {type === 'email'
          ? <Mail size={24} className="text-amber-400" />
          : <User size={24} className="text-amber-400" />
        }
      </motion.div>

      <motion.h2
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.08 }}
        className="text-[28px] md:text-[32px] font-bold mb-3 leading-tight"
        style={{ color: 'rgba(255,255,255,0.9)', letterSpacing: '-0.03em' }}
      >
        {title}
      </motion.h2>
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.15 }}
        className="text-[13px] leading-relaxed mb-9 max-w-[320px]"
        style={{ color: 'rgba(255,255,255,0.32)' }}
      >
        {subtitle}
      </motion.p>

      {/* Input */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.22 }}
        className="w-full"
      >
        <div
          className="rounded-2xl transition-all duration-200"
          style={{
            background: 'rgba(255,255,255,0.025)',
            border: `1px solid ${canSubmit ? 'rgba(217,119,6,0.35)' : 'rgba(255,255,255,0.07)'}`,
            boxShadow: canSubmit ? '0 0 20px rgba(217,119,6,0.06)' : 'none',
          }}
        >
          <input
            ref={inputRef}
            type={type === 'email' ? 'email' : 'text'}
            value={value}
            onChange={e => setValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            autoComplete={type === 'email' ? 'email' : 'given-name'}
            className="w-full bg-transparent px-5 py-4 text-[16px] text-center outline-none"
            style={{ color: 'rgba(255,255,255,0.85)', caretColor: AMBER }}
          />
        </div>
        <style>{`input::placeholder { color: rgba(255,255,255,0.18); text-align: center; }`}</style>

        <motion.button
          onClick={() => canSubmit && onNext(value.trim())}
          disabled={!canSubmit}
          whileHover={canSubmit ? { scale: 1.02, y: -1 } : {}}
          whileTap={canSubmit ? { scale: 0.97 } : {}}
          className="mt-4 w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl text-[14px] font-semibold transition-all duration-200"
          style={canSubmit ? {
            background: 'linear-gradient(135deg, rgba(180,83,9,0.9), rgba(217,119,6,1))',
            color: 'rgba(255,255,255,0.95)',
            boxShadow: '0 0 24px rgba(217,119,6,0.3)',
          } : {
            background: 'rgba(255,255,255,0.05)',
            color: 'rgba(255,255,255,0.22)',
          }}
        >
          <span>Continue</span>
          <ArrowRight size={14} />
        </motion.button>

        <button
          onClick={onSkip}
          className="mt-4 text-[11px] transition-colors"
          style={{ color: 'rgba(255,255,255,0.16)' }}
          onMouseEnter={e => ((e.target as HTMLElement).style.color = 'rgba(255,255,255,0.38)')}
          onMouseLeave={e => ((e.target as HTMLElement).style.color = 'rgba(255,255,255,0.16)')}
        >
          Skip for now
        </button>
      </motion.div>
    </motion.div>
  )
}

// ── Main component ───────────────────────────────────────────────────────────

export default function OnboardingCapture({ onComplete }: Props) {
  const [phase,   setPhase]   = useState<Phase>('welcome')
  const [qIndex,  setQIndex]  = useState(0)
  const [answers, setAnswers] = useState<Partial<OnboardingAnswers>>({})
  const [exiting, setExiting] = useState(false)

  const handleStart = () => setPhase('question')

  const handleNext = async (text: string) => {
    const q = QUESTIONS[qIndex]
    const updated = { ...answers, [q.id]: text }
    setAnswers(updated)

    if (qIndex < QUESTIONS.length - 1) {
      setQIndex(i => i + 1)
    } else {
      // All done — silently build + save profile, then show building screen
      const profile = buildPsychProfile(updated)
      savePsychProfile(profile)
      setPhase('building')
    }
  }

  const handleSkipAll = () => {
    // If user skips, save whatever we have so far (might be empty)
    if (Object.keys(answers).length > 0) {
      savePsychProfile(buildPsychProfile(answers))
    }
    completeOnboarding()
  }

  const completeOnboarding = () => {
    localStorage.setItem(ONBOARDING_KEY, '1')
    setExiting(true)
    setTimeout(onComplete, 400)
  }

  const handleBuildDone = () => {
    setPhase('capture-email')
  }

  const handleEmailCapture = (email: string) => {
    if (email) localStorage.setItem('orivane_user_email', email)
    setPhase('capture-name')
  }

  const handleNameCapture = (name: string) => {
    if (name) localStorage.setItem('orivane_user_name', name)
    completeOnboarding()
  }

  return (
    <AnimatePresence>
      {!exiting && (
        <motion.div
          key="onboarding-root"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5 }}
          className="fixed inset-0 z-[999] flex flex-col items-center justify-center"
          style={{ background: '#060609' }}
        >
          <AmbientOrb
            color={
              phase === 'building' ? 'rgba(217,119,6,0.22)'
              : phase === 'question' ? 'rgba(217,119,6,0.13)'
              : 'rgba(217,119,6,0.10)'
            }
          />

          <AnimatePresence mode="wait">
            {phase === 'welcome' && (
              <WelcomeScreen key="welcome" onStart={handleStart} />
            )}
            {phase === 'question' && (
              <QuestionScreen
                key={`question-${qIndex}`}
                question={QUESTIONS[qIndex]}
                qIndex={qIndex}
                total={QUESTIONS.length}
                onNext={handleNext}
                onSkipAll={handleSkipAll}
              />
            )}
            {phase === 'building' && (
              <BuildingScreen key="building" onDone={handleBuildDone} />
            )}
            {phase === 'capture-email' && (
              <CaptureScreen
                key="capture-email"
                type="email"
                title="What's your email?"
                subtitle="We'll use it to sync your model in the future. Nothing promotional — ever."
                placeholder="you@example.com"
                onNext={handleEmailCapture}
                onSkip={() => handleEmailCapture('')}
              />
            )}
            {phase === 'capture-name' && (
              <CaptureScreen
                key="capture-name"
                type="name"
                title="What should we call you?"
                subtitle="Orivane will use your name throughout the experience."
                placeholder="Your first name"
                onNext={handleNameCapture}
                onSkip={() => handleNameCapture('')}
              />
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

// ── Utility export ────────────────────────────────────────────────────────────

/** Returns true if this user needs onboarding (never done it + no memories yet) */
export async function shouldShowOnboarding(): Promise<boolean> {
  if (localStorage.getItem(ONBOARDING_KEY)) return false
  try {
    const memories = await window.api.memory.list({ limit: 1 })
    return memories.length === 0
  } catch {
    return false
  }
}
