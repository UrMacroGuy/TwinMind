import { useRef, useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, useScroll, useTransform, useInView, AnimatePresence } from 'framer-motion'
import {
  Eye, Zap, Brain, ArrowRight, ChevronDown,
  Instagram, Twitter, Linkedin,
  type LucideIcon,
} from 'lucide-react'
import { useLicenseStore } from '@store/licenseStore'

const env = (import.meta as unknown as { env: Record<string, string> }).env
const CLERK_ENABLED = Boolean(env?.VITE_CLERK_PUBLISHABLE_KEY)

// Cohere color palette
const colors = {
  primary: '#17171c',
  cohereBlack: '#000000',
  ink: '#212121',
  deepGreen: '#003c33',
  darkNavy: '#071829',
  canvas: '#ffffff',
  softStone: '#eeece7',
  paleGreen: '#edfce9',
  paleBlue: '#f1f5ff',
  hairline: '#d9d9dd',
  coral: '#ff7759',
  actionBlue: '#1863dc',
  focusBlue: '#4c6ee6',
  muted: '#93939f',
  body_muted: '#616161',
  error: '#b30000',
}

// ─── Scroll progress bar ──────────────────────────────────────────────────────
function ScrollProgress({ containerRef }: { containerRef: React.RefObject<HTMLDivElement> }) {
  const { scrollYProgress } = useScroll({ container: containerRef })
  const scaleX = useTransform(scrollYProgress, [0, 1], [0, 1])
  return (
    <motion.div
      className="fixed top-0 left-0 right-0 h-[1px] origin-left z-[100]"
      style={{ scaleX, background: colors.deepGreen }}
    />
  )
}

// ─── Section fade-in wrapper ──────────────────────────────────────────────────
function Reveal({ children, delay = 0, className = '' }: { children: React.ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, margin: '-80px 0px' })
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 32 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.7, delay, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

// ─── Nav ─────────────────────────────────────────────────────────────────────
function Nav({ onCTA }: { onCTA: () => void }) {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <motion.nav
      className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 md:px-12 h-[64px] transition-all duration-300"
      style={{
        background: scrolled ? colors.canvas : 'transparent',
        borderBottom: scrolled ? `1px solid ${colors.hairline}` : '1px solid transparent',
      }}
    >
      {/* Logo */}
      <div className="flex items-center gap-3">
        <img
          src="/icon.jpeg"
          alt="Orivane"
          className="w-8 h-8 rounded-lg object-cover"
          style={{ border: `1px solid ${colors.hairline}` }}
        />
        <span
          className="text-[14px] font-semibold tracking-[-0.02em]"
          style={{ color: scrolled ? colors.ink : colors.canvas }}
        >
          Orivane
        </span>
      </div>

      {/* CTA */}
      <motion.button
        onClick={onCTA}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        className="flex items-center gap-2 px-6 py-2.5 rounded-full text-[13px] font-medium text-white transition-all duration-200"
        style={{ background: colors.primary }}
      >
        Get Started <ArrowRight size={13} />
      </motion.button>
    </motion.nav>
  )
}

// ─── Hero ─────────────────────────────────────────────────────────────────────
function Hero({ onCTA, containerRef }: { onCTA: () => void; containerRef: React.RefObject<HTMLDivElement> }) {
  const heroRef = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: heroRef, container: containerRef, offset: ['start start', 'end start'] })
  const textY   = useTransform(scrollYProgress, [0, 1], [0, -40])
  const opacity = useTransform(scrollYProgress, [0, 0.6], [1, 0])

  return (
    <section ref={heroRef} className="relative min-h-screen flex flex-col items-center justify-center px-6 pt-32 pb-16 text-center overflow-hidden" style={{ background: colors.canvas }}>

      {/* Headline */}
      <motion.div style={{ y: textY, opacity }}>
        <motion.p
          className="text-[12px] font-semibold uppercase tracking-[0.2em] mb-8"
          style={{ color: colors.deepGreen }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.6 }}
        >
          Psychological self-intelligence
        </motion.p>

        <motion.h1
          className="text-[56px] md:text-[72px] lg:text-[96px] font-normal leading-[0.95] tracking-[-0.04em] mb-8 max-w-5xl"
          style={{ color: colors.ink, letterSpacing: '-1.92px' }}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        >
          See the patterns<br />shaping you.
        </motion.h1>

        <motion.p
          className="text-[18px] leading-[1.4] max-w-[640px] mx-auto mb-12"
          style={{ color: colors.muted }}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        >
          Orivane builds a psychological model from what you write — revealing blind spots, hidden drivers, and the patterns most people never see in themselves.
        </motion.p>

        <motion.div
          className="flex flex-col sm:flex-row items-center justify-center gap-4"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        >
          <motion.button
            onClick={onCTA}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="flex items-center gap-2.5 px-8 py-3 rounded-full text-[14px] font-medium text-white transition-all duration-200"
            style={{ background: colors.primary }}
          >
            Start understanding yourself <ArrowRight size={15} />
          </motion.button>
          <span className="text-[12px]" style={{ color: colors.muted }}>
            Free · Private · Local-first
          </span>
        </motion.div>
      </motion.div>

      {/* Scroll hint */}
      <motion.div
        className="absolute bottom-12 flex flex-col items-center gap-2"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2, duration: 0.8 }}
      >
        <span className="text-[11px] uppercase tracking-[0.15em]" style={{ color: colors.muted }}>
          Scroll to explore
        </span>
        <motion.div
          animate={{ y: [0, 6, 0] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
        >
          <ChevronDown size={16} style={{ color: colors.deepGreen }} />
        </motion.div>
      </motion.div>
    </section>
  )
}

// ─── Questions hook ───────────────────────────────────────────────────────────
const QUESTIONS = [
  {
    q: 'Why do you keep repeating the same mistake?',
    hint: "The pattern has a name. You just haven't seen it written down yet.",
  },
  {
    q: 'What are you avoiding that you already know matters?',
    hint: 'Orivane finds the gap between what you say you want and what your writing reveals.',
  },
  {
    q: 'What would your future self change about right now?',
    hint: 'Run a simulation grounded in your real psychology — not generic advice.',
  },
]

function QuestionsSection() {
  return (
    <section className="relative py-24 px-6" style={{ background: colors.canvas }}>
      <div className="max-w-4xl mx-auto">
        <Reveal>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] mb-4 text-center" style={{ color: colors.deepGreen }}>
            The questions most people can't answer
          </p>
          <h2
            className="text-[48px] md:text-[60px] font-normal text-center leading-[1] tracking-[-0.02em] mb-20"
            style={{ color: colors.ink }}
          >
            You live inside your mind.<br />You rarely get to see it.
          </h2>
        </Reveal>

        <div className="space-y-4">
          {QUESTIONS.map((item, i) => (
            <Reveal key={i} delay={i * 0.1}>
              <motion.div
                whileHover={{ x: 4 }}
                transition={{ duration: 0.2 }}
                className="relative rounded-lg p-6 md:p-7 group cursor-default"
                style={{
                  background: colors.paleGreen,
                  borderTop: `3px solid ${colors.deepGreen}`,
                }}
              >
                <p
                  className="text-[20px] md:text-[22px] font-normal mb-2 leading-snug"
                  style={{ color: colors.ink, letterSpacing: '-0.01em' }}
                >
                  {item.q}
                </p>
                <p className="text-[14px] leading-relaxed" style={{ color: colors.body_muted }}>
                  {item.hint}
                </p>
              </motion.div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}

// ─── Feature cards ────────────────────────────────────────────────────────────
interface Feature {
  icon: LucideIcon
  color: string
  glow: string
  label: string
  tagline: string
  desc: string
  detail: string
}

const FEATURES: Feature[] = [
  {
    icon: Eye,
    color: '#F87171',
    glow: 'rgba(248,113,113,0.18)',
    label: 'Blind Spot Detection',
    tagline: 'See what you keep ignoring.',
    desc: 'Orivane surfaces patterns you repeat, contradictions you avoid, and signals you consistently miss — all backed by your own words.',
    detail: 'Across 10+ reflections',
  },
  {
    icon: Brain,
    color: '#A78BFA',
    glow: 'rgba(167,139,250,0.18)',
    label: 'Psychological Self Model',
    tagline: 'Know the architecture of your mind.',
    desc: 'Eight personality dimensions. Core motivation drivers. Dominant traits. All extracted from what you write — nothing invented, nothing generic.',
    detail: 'Across 5+ reflections',
  },
  {
    icon: Zap,
    color: '#34D399',
    glow: 'rgba(52,211,153,0.18)',
    label: 'Future Simulator',
    tagline: 'Run your decision before you make it.',
    desc: 'Describe a path and Orivane simulates how you — not some generic person — would actually handle it based on your real psychology.',
    detail: 'Across 15+ reflections',
  },
]

function FeaturesSection() {
  return (
    <section className="relative py-24 px-6" style={{ background: colors.canvas }}>
      {/* Divider line */}
      <div className="max-w-5xl mx-auto mb-20">
        <div className="h-px" style={{ background: colors.hairline }} />
      </div>

      <div className="max-w-5xl mx-auto">
        <Reveal>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] mb-4 text-center" style={{ color: colors.deepGreen }}>
            What Orivane reveals
          </p>
          <h2
            className="text-[48px] md:text-[60px] font-normal text-center leading-[1] tracking-[-0.02em] mb-20"
            style={{ color: colors.ink }}
          >
            Not a journal.<br />Not a chatbot.<br />Something new.
          </h2>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {FEATURES.map((f, i) => {
            const Icon = f.icon
            return (
              <Reveal key={f.label} delay={i * 0.1}>
                <motion.div
                  whileHover={{ y: -4 }}
                  transition={{ duration: 0.3 }}
                  className="relative rounded-lg p-7 h-full flex flex-col"
                  style={{
                    background: colors.softStone,
                    border: `1px solid ${colors.hairline}`,
                  }}
                >
                  {/* Icon */}
                  <div
                    className="w-10 h-10 rounded-lg flex items-center justify-center mb-5 flex-shrink-0"
                    style={{ background: f.color + '18', border: `1px solid ${f.color}35` }}
                  >
                    <Icon size={18} style={{ color: f.color }} />
                  </div>

                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] mb-2" style={{ color: f.color }}>
                    {f.label}
                  </p>
                  <p
                    className="text-[20px] font-normal mb-3 leading-snug"
                    style={{ color: colors.ink }}
                  >
                    {f.tagline}
                  </p>
                  <p className="text-[14px] leading-relaxed flex-1" style={{ color: colors.body_muted }}>
                    {f.desc}
                  </p>
                  <div className="mt-5 pt-4" style={{ borderTop: `1px solid ${colors.hairline}` }}>
                    <span className="text-[11px]" style={{ color: colors.muted }}>
                      {f.detail}
                    </span>
                  </div>
                </motion.div>
              </Reveal>
            )
          })}
        </div>
      </div>
    </section>
  )
}

// ─── How it works ─────────────────────────────────────────────────────────────
const STEPS = [
  {
    n: '01',
    label: 'Write anything.',
    desc: 'Journal entries. Decisions. Goals. Frustrations. Reflections. Orivane works from raw, honest writing — the more real, the better.',
    color: '#D97706',
  },
  {
    n: '02',
    label: 'Watch the model form.',
    desc: 'Every reflection is analyzed for personality dimensions, emotional tone, motivation patterns, and contradictions — locally on your device.',
    color: '#A78BFA',
  },
  {
    n: '03',
    label: 'See yourself differently.',
    desc: 'Your blind spots surface. Your core drivers clarify. Future decisions become less guesswork and more architecture.',
    color: '#34D399',
  },
]

function HowItWorksSection() {
  return (
    <section className="relative py-24 px-6 rounded-3xl" style={{ background: colors.deepGreen, margin: '60px 24px' }}>
      <div className="max-w-4xl mx-auto">
        <Reveal>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] mb-4 text-center" style={{ color: colors.coral }}>
            How it works
          </p>
          <h2
            className="text-[48px] md:text-[60px] font-normal text-center leading-[1] tracking-[-0.02em] mb-20"
            style={{ color: colors.canvas }}
          >
            Simple to start.<br />Profound over time.
          </h2>
        </Reveal>

        <div className="relative">
          {/* Connecting line */}
          <div
            className="absolute left-7 top-10 bottom-10 w-px hidden md:block"
            style={{ background: `${colors.canvas}22` }}
          />

          <div className="space-y-10">
            {STEPS.map((step, i) => (
              <Reveal key={step.n} delay={i * 0.12}>
                <div className="flex items-start gap-8">
                  {/* Step number bubble */}
                  <div
                    className="w-14 h-14 rounded-full flex items-center justify-center flex-shrink-0 font-normal text-[18px] relative z-10 flex-shrink-0"
                    style={{
                      background: colors.canvas,
                      color: colors.deepGreen,
                    }}
                  >
                    {step.n}
                  </div>
                  <div className="pt-2">
                    <p
                      className="text-[20px] font-normal mb-1 leading-snug"
                      style={{ color: colors.canvas }}
                    >
                      {step.label}
                    </p>
                    <p className="text-[15px] leading-relaxed" style={{ color: `${colors.canvas}cc` }}>
                      {step.desc}
                    </p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

// ─── Privacy promise ──────────────────────────────────────────────────────────
function PrivacySection() {
  return (
    <section className="relative py-20 px-6" style={{ background: colors.canvas }}>
      <Reveal>
        <div
          className="max-w-3xl mx-auto rounded-2xl p-10 md:p-14 text-center relative overflow-hidden"
          style={{
            background: colors.softStone,
            border: `1px solid ${colors.hairline}`,
          }}
        >
          <img
            src="/icon.jpeg"
            alt="Orivane"
            className="w-14 h-14 rounded-lg object-cover mx-auto mb-6"
            style={{ border: `1px solid ${colors.hairline}` }}
          />
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] mb-4" style={{ color: colors.deepGreen }}>
            Your mind belongs to you
          </p>
          <h3
            className="text-[36px] md:text-[48px] font-normal mb-6 tracking-[-0.02em] leading-snug"
            style={{ color: colors.ink }}
          >
            Everything stays on your device.
          </h3>
          <p className="text-[16px] leading-relaxed max-w-2xl mx-auto" style={{ color: colors.body_muted }}>
            Orivane processes all your reflections locally. No cloud training. No data sold.
            No human ever reads your writing. The most personal intelligence engine ever built
            is also the most private.
          </p>
        </div>
      </Reveal>
    </section>
  )
}

// ─── Testimonials ─────────────────────────────────────────────────────────────
const QUOTES = [
  {
    text: 'It found a pattern I\'d had for years — I always start with intensity and abandon things before they matter. Seeing it written back to me finally made me change it.',
    author: 'Early tester · product designer',
  },
  {
    text: 'I asked it to simulate what would happen if I quit my job. It pulled from 40 of my reflections and nailed exactly how I\'d rationalize the decision.',
    author: 'Early tester · indie developer',
  },
  {
    text: 'The fact that nothing leaves my device is the only reason I gave it a real try. The blind spots section alone was worth it.',
    author: 'Early tester · privacy researcher',
  },
]

function TestimonialsSection() {
  return (
    <section className="relative py-24 px-6" style={{ background: colors.canvas }}>
      <div className="max-w-5xl mx-auto mb-20">
        <div className="h-px" style={{ background: colors.hairline }} />
      </div>

      <div className="max-w-5xl mx-auto">
        <Reveal>
          <h2
            className="text-[42px] md:text-[60px] font-normal text-center leading-[1] tracking-[-0.02em] mb-16"
            style={{ color: colors.ink }}
          >
            Early readers.<br />Real reflections.
          </h2>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {QUOTES.map((q, i) => (
            <Reveal key={i} delay={i * 0.1}>
              <div
                className="rounded-lg p-6 h-full flex flex-col justify-between"
                style={{
                  background: colors.paleBlue,
                  border: `1px solid ${colors.hairline}`,
                }}
              >
                {/* Quote mark */}
                <div className="text-[36px] leading-none mb-3" style={{ color: colors.actionBlue, fontFamily: 'Georgia, serif' }}>"</div>
                <p className="text-[15px] leading-relaxed flex-1 mb-4" style={{ color: colors.body_muted }}>
                  {q.text}
                </p>
                <p className="text-[11px]" style={{ color: colors.muted }}>{q.author}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}

// ─── Final CTA ────────────────────────────────────────────────────────────────
function FinalCTA({ onCTA }: { onCTA: () => void }) {
  return (
    <section className="relative py-24 px-6" style={{ background: colors.canvas }}>
      <Reveal>
        <div className="text-center max-w-2xl mx-auto">
          <img
            src="/icon.jpeg"
            alt="Orivane"
            className="w-16 h-16 rounded-lg object-cover mx-auto mb-8"
            style={{ border: `1px solid ${colors.hairline}` }}
          />
          <h2
            className="text-[48px] md:text-[64px] font-normal leading-[1] tracking-[-0.03em] mb-6"
            style={{ color: colors.ink }}
          >
            Most people never<br />understand what drives them.
          </h2>
          <p className="text-[16px] leading-relaxed mb-10" style={{ color: colors.body_muted }}>
            You already know something is off. Orivane helps you see exactly what it is.
          </p>
          <motion.button
            onClick={onCTA}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="inline-flex items-center gap-3 px-8 py-3.5 rounded-full text-[15px] font-medium text-white"
            style={{ background: colors.primary }}
          >
            Open Orivane <ArrowRight size={16} />
          </motion.button>
          <p className="mt-4 text-[12px]" style={{ color: colors.muted }}>
            Free to use · No account required to start
          </p>
        </div>
      </Reveal>
    </section>
  )
}

// ─── Pro Waitlist ─────────────────────────────────────────────────────────────
function ProWaitlistSection() {
  const [email,     setEmail]     = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [error,     setError]     = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = email.trim().toLowerCase()
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError('Please enter a valid email address.')
      return
    }
    try {
      const existing: string[] = JSON.parse(localStorage.getItem('orivane_waitlist') ?? '[]')
      if (!existing.includes(trimmed)) {
        localStorage.setItem('orivane_waitlist', JSON.stringify([...existing, trimmed]))
      }
    } catch { /* ignore */ }
    setSubmitted(true)
    setError('')
  }

  return (
    <section className="relative py-24 px-6" style={{ background: colors.canvas }}>
      <Reveal>
        <div
          className="max-w-2xl mx-auto rounded-2xl p-10 md:p-14 text-center relative overflow-hidden"
          style={{
            background: colors.paleBlue,
            border: `1px solid ${colors.hairline}`,
          }}
        >
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full mb-6"
            style={{ background: `${colors.actionBlue}15`, border: `1px solid ${colors.actionBlue}35` }}>
            <motion.div
              className="w-1.5 h-1.5 rounded-full"
              style={{ background: colors.actionBlue }}
              animate={{ opacity: [0.5, 1, 0.5] }}
              transition={{ duration: 1.8, repeat: Infinity }}
            />
            <span className="text-[11px] font-semibold tracking-wider uppercase" style={{ color: colors.actionBlue }}>
              Pro · Early Access
            </span>
          </div>

          <h2
            className="text-[32px] md:text-[44px] font-normal leading-[1.1] tracking-[-0.02em] mb-4"
            style={{ color: colors.ink }}
          >
            Be first when Pro unlocks.
          </h2>
          <p className="text-[15px] leading-relaxed mb-8" style={{ color: colors.body_muted }}>
            Pro features — deeper simulations, advanced blind spot analysis, team models — are coming.
            Join the waitlist and you will be first to know.
          </p>

          <AnimatePresence mode="wait">
            {submitted ? (
              <motion.div
                key="done"
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                className="flex flex-col items-center gap-3"
              >
                <div
                  className="w-12 h-12 rounded-full flex items-center justify-center"
                  style={{ background: `${colors.actionBlue}18`, border: `1px solid ${colors.actionBlue}35` }}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={colors.actionBlue} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </div>
                <p className="text-[16px] font-medium" style={{ color: colors.ink }}>You're on the list.</p>
                <p className="text-[13px]" style={{ color: colors.muted }}>
                  We'll reach out when Pro access opens. No spam, ever.
                </p>
              </motion.div>
            ) : (
              <motion.form
                key="form"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                onSubmit={handleSubmit}
                className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto"
              >
                <input
                  type="email"
                  value={email}
                  onChange={e => { setEmail(e.target.value); setError('') }}
                  placeholder="your@email.com"
                  className="flex-1 px-4 py-3 rounded-lg text-[14px] outline-none transition-all duration-200"
                  style={{
                    background: colors.canvas,
                    border: `1px solid ${error ? colors.error : colors.hairline}`,
                    color: colors.ink,
                    caretColor: colors.actionBlue,
                  }}
                />
                <motion.button
                  type="submit"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="px-6 py-3 rounded-lg text-[14px] font-medium whitespace-nowrap text-white"
                  style={{ background: colors.primary }}
                >
                  Join Waitlist
                </motion.button>
              </motion.form>
            )}
          </AnimatePresence>

          {error && (
            <p className="mt-3 text-[12px]" style={{ color: colors.error }}>{error}</p>
          )}

          {!submitted && (
            <p className="mt-4 text-[11px]" style={{ color: colors.muted }}>
              No credit card · No commitment · Just an email
            </p>
          )}
        </div>
      </Reveal>
    </section>
  )
}

// ─── Social / Community ───────────────────────────────────────────────────────
interface SocialLink {
  label: string
  handle: string
  url: string
  icon: React.ReactNode
  color: string
}

const SOCIAL_LINKS: SocialLink[] = [
  {
    label: 'X (Twitter)',
    handle: '@OrivaneOfficial',
    url: 'https://x.com/OrivaneOfficial',
    icon: <Twitter size={18} />,
    color: 'rgba(255,255,255,0.85)',
  },
  {
    label: 'Instagram',
    handle: '@orivane.official',
    url: 'https://www.instagram.com/orivane.official/',
    icon: <Instagram size={18} />,
    color: '#E1306C',
  },
  {
    label: 'Reddit',
    handle: 'u/Helpful-Wealth-500',
    url: 'https://www.reddit.com/user/Helpful-Wealth-500/',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 4.028 12c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.906.617a1.214 1.214 0 0 1 1.108-.701zM9.25 12C8.561 12 8 12.562 8 13.25c0 .687.561 1.248 1.25 1.248.687 0 1.248-.561 1.248-1.249 0-.688-.561-1.249-1.249-1.249zm5.5 0c-.687 0-1.248.561-1.248 1.25 0 .687.561 1.248 1.249 1.248.688 0 1.249-.561 1.249-1.249 0-.687-.562-1.249-1.25-1.249zm-5.466 3.99a.327.327 0 0 0-.231.094.33.33 0 0 0 0 .463c.842.842 2.484.913 2.961.913.477 0 2.105-.056 2.961-.913a.361.361 0 0 0 .029-.463.33.33 0 0 0-.464 0c-.547.533-1.684.73-2.512.73-.828 0-1.979-.196-2.512-.73a.326.326 0 0 0-.232-.095z"/>
      </svg>
    ),
    color: '#FF4500',
  },
  {
    label: 'LinkedIn',
    handle: 'Orivane',
    url: 'https://www.linkedin.com/in/orivane-cognitive-intelligence-010a6a411/',
    icon: <Linkedin size={18} />,
    color: '#0A66C2',
  },
  {
    label: 'Product Hunt',
    handle: '@orivanee',
    url: 'https://www.producthunt.com/@orivanee',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
        <path d="M13.604 8.4h-3.405V12h3.405a1.8 1.8 0 0 0 0-3.6zM12 0C5.373 0 0 5.372 0 12c0 6.627 5.373 12 12 12 6.628 0 12-5.373 12-12 0-6.628-5.372-12-12-12zm1.604 14.4h-3.405V18H7.8V6h5.804a4.2 4.2 0 0 1 0 8.4z"/>
      </svg>
    ),
    color: '#DA552F',
  },
]

function CommunitySection() {
  return (
    <section className="relative py-24 px-6" style={{ background: colors.canvas }}>
      <div className="max-w-5xl mx-auto mb-20">
        <div className="h-px" style={{ background: colors.hairline }} />
      </div>

      <div className="max-w-4xl mx-auto">
        <Reveal>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] mb-4 text-center" style={{ color: colors.deepGreen }}>
            Community
          </p>
          <h2
            className="text-[42px] md:text-[56px] font-normal text-center leading-[1] tracking-[-0.02em] mb-6"
            style={{ color: colors.ink }}
          >
            Follow the build.
          </h2>
          <p className="text-[15px] text-center mb-14" style={{ color: colors.body_muted }}>
            We share updates, insights, and early access drops across these channels.
          </p>
        </Reveal>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {SOCIAL_LINKS.map((link, i) => (
            <Reveal key={link.label} delay={i * 0.08}>
              <motion.a
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.98 }}
                transition={{ duration: 0.25 }}
                className="group flex items-center gap-4 px-5 py-4 rounded-lg cursor-pointer block"
                style={{
                  background: colors.softStone,
                  border: `1px solid ${colors.hairline}`,
                  textDecoration: 'none',
                }}
              >
                <div
                  className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 transition-all duration-300"
                  style={{ background: `${link.color}18`, color: link.color, border: `1px solid ${link.color}30` }}
                >
                  {link.icon}
                </div>
                <div className="min-w-0">
                  <p className="text-[13px] font-medium" style={{ color: colors.ink }}>
                    {link.label}
                  </p>
                  <p className="text-[11px] truncate" style={{ color: colors.muted }}>
                    {link.handle}
                  </p>
                </div>
                <ArrowRight
                  size={13}
                  className="ml-auto flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                  style={{ color: colors.muted }}
                />
              </motion.a>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}

// ─── Footer ───────────────────────────────────────────────────────────────────
function Footer() {
  return (
    <footer className="relative py-12 px-6" style={{ borderTop: `1px solid ${colors.hairline}`, background: colors.canvas }}>
      <div className="max-w-5xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-3">
          <img
            src="/icon.jpeg"
            alt="Orivane"
            className="w-8 h-8 rounded-lg object-cover"
            style={{ border: `1px solid ${colors.hairline}` }}
          />
          <div>
            <p className="text-[13px] font-medium" style={{ color: colors.ink, letterSpacing: '-0.01em' }}>
              Orivane
            </p>
            <p className="text-[10px]" style={{ color: colors.muted }}>
              See the patterns shaping you
            </p>
          </div>
        </div>

        <div className="flex items-center gap-6">
          {SOCIAL_LINKS.map(link => (
            <a
              key={link.label}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: colors.muted }}
              className="hover:text-gray-800 transition-colors duration-150"
            >
              {link.label === 'X (Twitter)' ? (
                <Twitter size={14} />
              ) : link.label === 'Instagram' ? (
                <Instagram size={14} />
              ) : link.label === 'LinkedIn' ? (
                <Linkedin size={14} />
              ) : (
                <div style={{ width: 14, height: 14 }}>{link.icon}</div>
              )}
            </a>
          ))}
        </div>

        <p className="text-[11px]" style={{ color: colors.muted }}>
          © {new Date().getFullYear()} Orivane. All rights reserved.
        </p>
      </div>
    </footer>
  )
}

// ─── Root ─────────────────────────────────────────────────────────────────────
export default function Landing() {
  const isPro      = useLicenseStore(s => s.isPro)
  const navigate   = useNavigate()
  const containerRef = useRef<HTMLDivElement>(null)

  // Pro users skip the landing
  useEffect(() => {
    if (isPro) navigate('/dashboard', { replace: true })
  }, [isPro, navigate])

  const handleCTA = useCallback(() => {
    if (CLERK_ENABLED) {
      navigate('/sign-in')
    } else {
      navigate('/dashboard')
    }
  }, [navigate])

  if (isPro) return null

  return (
    <div
      ref={containerRef}
      className="relative h-full overflow-y-auto overflow-x-hidden scrollbar-none"
      style={{ background: colors.canvas, color: colors.ink }}
    >
      <ScrollProgress containerRef={containerRef} />

      <Nav onCTA={handleCTA} />

      <main className="relative z-10">
        <Hero onCTA={handleCTA} containerRef={containerRef} />
        <QuestionsSection />
        <FeaturesSection />
        <HowItWorksSection />
        <PrivacySection />
        <TestimonialsSection />
        <FinalCTA onCTA={handleCTA} />
        <ProWaitlistSection />
        <CommunitySection />
      </main>

      <Footer />
    </div>
  )
}
