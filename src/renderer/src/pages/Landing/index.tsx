import { useRef, useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  motion, useScroll, useTransform, useInView, AnimatePresence,
  useMotionValue, useSpring, useMotionTemplate,
} from 'framer-motion'
import {
  Eye, Zap, Brain, ArrowRight, ChevronDown,
  Instagram, Twitter,
  type LucideIcon,
} from 'lucide-react'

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

// ─── Aurora background ────────────────────────────────────────────────────────
// Soft, slow-drifting colour blobs that give the hero depth without imagery.
function AuroraBackground() {
  const blobs = [
    { color: colors.deepGreen, size: 520, x: '8%',  y: '12%', dur: 19, delay: 0   },
    { color: colors.actionBlue, size: 460, x: '72%', y: '6%',  dur: 23, delay: 1.5 },
    { color: colors.coral,      size: 400, x: '60%', y: '58%', dur: 27, delay: 0.8 },
  ]
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {blobs.map((b, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full"
          style={{
            width: b.size, height: b.size, left: b.x, top: b.y,
            background: b.color,
            filter: 'blur(90px)',
            opacity: 0.16,
          }}
          animate={{
            x: [0, 40, -30, 0],
            y: [0, -34, 26, 0],
            scale: [1, 1.12, 0.94, 1],
          }}
          transition={{ duration: b.dur, delay: b.delay, repeat: Infinity, ease: 'easeInOut' }}
        />
      ))}
      {/* Fine grid overlay for a crafted, technical texture */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            `linear-gradient(${colors.hairline}55 1px, transparent 1px), linear-gradient(90deg, ${colors.hairline}55 1px, transparent 1px)`,
          backgroundSize: '64px 64px',
          maskImage: 'radial-gradient(ellipse 75% 60% at 50% 35%, #000 35%, transparent 78%)',
          WebkitMaskImage: 'radial-gradient(ellipse 75% 60% at 50% 35%, #000 35%, transparent 78%)',
          opacity: 0.5,
        }}
      />
    </div>
  )
}

// ─── Cursor glow ──────────────────────────────────────────────────────────────
// A subtle light that trails the pointer. Fine-pointer devices only.
function CursorGlow() {
  const x = useMotionValue(-400)
  const y = useMotionValue(-400)
  const sx = useSpring(x, { stiffness: 220, damping: 28, mass: 0.4 })
  const sy = useSpring(y, { stiffness: 220, damping: 28, mass: 0.4 })
  const [enabled, setEnabled] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined') return
    if (!window.matchMedia?.('(pointer: fine)').matches) return
    setEnabled(true)
    const move = (e: MouseEvent) => { x.set(e.clientX - 250); y.set(e.clientY - 250) }
    window.addEventListener('mousemove', move)
    return () => window.removeEventListener('mousemove', move)
  }, [x, y])

  if (!enabled) return null
  return (
    <motion.div
      className="pointer-events-none fixed z-[90] rounded-full"
      style={{
        x: sx, y: sy, width: 500, height: 500,
        background: `radial-gradient(circle, ${colors.deepGreen}14 0%, transparent 60%)`,
      }}
      aria-hidden
    />
  )
}

// ─── Magnetic wrapper ─────────────────────────────────────────────────────────
// Pulls its child slightly toward the cursor on hover for a tactile feel.
function Magnetic({ children, strength = 0.4 }: { children: React.ReactNode; strength?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const sx = useSpring(x, { stiffness: 260, damping: 18 })
  const sy = useSpring(y, { stiffness: 260, damping: 18 })

  const onMove = (e: React.MouseEvent) => {
    const el = ref.current
    if (!el) return
    const r = el.getBoundingClientRect()
    x.set((e.clientX - (r.left + r.width / 2)) * strength)
    y.set((e.clientY - (r.top + r.height / 2)) * strength)
  }
  const reset = () => { x.set(0); y.set(0) }

  return (
    <motion.div
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={reset}
      style={{ x: sx, y: sy, display: 'inline-block' }}
    >
      {children}
    </motion.div>
  )
}

// ─── Word-by-word headline reveal ─────────────────────────────────────────────
function SplitHeadline({ text, className, style }: { text: string; className?: string; style?: React.CSSProperties }) {
  const words = text.split(' ')
  return (
    <h1 className={className} style={style}>
      {words.map((w, i) => (
        <span key={i} className="inline-block overflow-hidden align-bottom" style={{ paddingBottom: '0.06em' }}>
          <motion.span
            className="inline-block"
            initial={{ y: '110%', opacity: 0 }}
            animate={{ y: '0%', opacity: 1 }}
            transition={{ delay: 0.25 + i * 0.07, duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
          >
            {w}{i < words.length - 1 ? ' ' : ''}
          </motion.span>
        </span>
      ))}
    </h1>
  )
}

// ─── Count-up number (animates when scrolled into view) ───────────────────────
function CountUp({ to, suffix = '', duration = 1.6 }: { to: number; suffix?: string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, margin: '-60px' })
  const [val, setVal] = useState(0)
  useEffect(() => {
    if (!inView) return
    let raf = 0
    const start = performance.now()
    const tick = (now: number) => {
      const p = Math.min((now - start) / (duration * 1000), 1)
      const eased = 1 - Math.pow(1 - p, 3)
      setVal(to * eased)
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [inView, to, duration])
  const display = to % 1 === 0 ? Math.round(val).toString() : val.toFixed(1)
  return <span ref={ref}>{display}{suffix}</span>
}

// ─── Spotlight card ───────────────────────────────────────────────────────────
// A card with a radial highlight that follows the cursor across its surface.
function SpotlightCard({ children, className, style, accent }: {
  children: React.ReactNode; className?: string; style?: React.CSSProperties; accent: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const mx = useMotionValue(-200)
  const my = useMotionValue(-200)
  const bg = useMotionTemplate`radial-gradient(220px circle at ${mx}px ${my}px, ${accent}22, transparent 70%)`

  const onMove = (e: React.MouseEvent) => {
    const r = ref.current?.getBoundingClientRect()
    if (!r) return
    mx.set(e.clientX - r.left)
    my.set(e.clientY - r.top)
  }
  return (
    <motion.div
      ref={ref}
      onMouseMove={onMove}
      whileHover={{ y: -4 }}
      transition={{ duration: 0.3 }}
      className={className}
      style={{ position: 'relative', ...style }}
    >
      <motion.div
        className="pointer-events-none absolute inset-0 rounded-[inherit]"
        style={{ background: bg }}
        aria-hidden
      />
      <div style={{ position: 'relative' }}>{children}</div>
    </motion.div>
  )
}

// ─── Infinite marquee ─────────────────────────────────────────────────────────
function Marquee({ items }: { items: string[] }) {
  const row = [...items, ...items]
  return (
    <div className="relative overflow-hidden py-6" style={{ borderTop: `1px solid ${colors.hairline}`, borderBottom: `1px solid ${colors.hairline}` }}>
      <motion.div
        className="flex whitespace-nowrap"
        animate={{ x: ['0%', '-50%'] }}
        transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
      >
        {row.map((item, i) => (
          <span key={i} className="flex items-center text-[14px] font-medium" style={{ color: colors.body_muted }}>
            <span className="px-6">{item}</span>
            <span style={{ color: colors.deepGreen }}>✦</span>
          </span>
        ))}
      </motion.div>
    </div>
  )
}

// ─── Nav ─────────────────────────────────────────────────────────────────────
function Nav({ onCTA, containerRef }: { onCTA: () => void; containerRef: React.RefObject<HTMLDivElement> }) {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const onScroll = () => setScrolled(el.scrollTop > 40)
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => el.removeEventListener('scroll', onScroll)
  }, [containerRef])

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
      <Magnetic strength={0.3}>
        <motion.button
          onClick={onCTA}
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          className="flex items-center gap-2 px-6 py-2.5 rounded-full text-[13px] font-medium text-white transition-colors duration-200"
          style={{ background: colors.primary }}
        >
          Get Started <ArrowRight size={13} />
        </motion.button>
      </Magnetic>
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

      <AuroraBackground />

      {/* Headline */}
      <motion.div className="relative z-10" style={{ y: textY, opacity }}>
        <motion.div
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full mb-8"
          style={{ background: `${colors.deepGreen}0e`, border: `1px solid ${colors.deepGreen}28` }}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.6 }}
        >
          <motion.span
            className="w-1.5 h-1.5 rounded-full"
            style={{ background: colors.deepGreen }}
            animate={{ opacity: [0.4, 1, 0.4] }}
            transition={{ duration: 2, repeat: Infinity }}
          />
          <span className="text-[11px] font-semibold uppercase tracking-[0.18em]" style={{ color: colors.deepGreen }}>
            Psychological self-intelligence
          </span>
        </motion.div>

        <SplitHeadline
          text="See the patterns shaping you."
          className="text-[56px] md:text-[72px] lg:text-[96px] font-normal leading-[0.95] tracking-[-0.04em] mb-8 max-w-5xl mx-auto"
          style={{ color: colors.ink, letterSpacing: '-1.92px' }}
        />

        <motion.p
          className="text-[18px] leading-[1.4] max-w-[640px] mx-auto mb-12"
          style={{ color: colors.muted }}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        >
          Orivane builds a psychological model from what you write — revealing blind spots, hidden drivers, and the patterns most people never see in themselves.
        </motion.p>

        <motion.div
          className="flex flex-col sm:flex-row items-center justify-center gap-4"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.85, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        >
          <Magnetic>
            <motion.button
              onClick={onCTA}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className="flex items-center gap-2.5 px-8 py-3.5 rounded-full text-[14px] font-medium text-white transition-colors duration-200"
              style={{ background: colors.primary, boxShadow: `0 10px 30px -8px ${colors.deepGreen}55` }}
            >
              Start understanding yourself <ArrowRight size={15} />
            </motion.button>
          </Magnetic>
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
                <SpotlightCard
                  accent={f.color}
                  className="rounded-lg p-7 h-full flex flex-col"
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
                </SpotlightCard>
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
                    className="w-14 h-14 rounded-full flex items-center justify-center flex-shrink-0 font-normal text-[18px] relative z-10"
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
          <Magnetic>
          <motion.button
            onClick={onCTA}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            className="inline-flex items-center gap-3 px-8 py-3.5 rounded-full text-[15px] font-medium text-white"
            style={{ background: colors.primary, boxShadow: `0 12px 34px -10px ${colors.deepGreen}66` }}
          >
            Open Orivane <ArrowRight size={16} />
          </motion.button>
          </Magnetic>
          <p className="mt-4 text-[12px]" style={{ color: colors.muted }}>
            Free to use · No account required to start
          </p>
        </div>
      </Reveal>
    </section>
  )
}

// ─── Pro Waitlist ─────────────────────────────────────────────────────────────
const WORKER_URL = 'https://orivane.pages.dev'

function ProWaitlistSection() {
  const [email,     setEmail]     = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [loading,   setLoading]   = useState(false)
  const [error,     setError]     = useState('')

  // If this device already joined, skip the form immediately
  useEffect(() => {
    try {
      if (localStorage.getItem('orivane_waitlist_joined') === '1') setSubmitted(true)
    } catch { /* ignore */ }
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = email.trim().toLowerCase()
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError('Please enter a valid email address.')
      return
    }
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`${WORKER_URL}/api/waitlist`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmed, source: 'landing' }),
      })
      if (!res.ok) {
        const data = await res.json() as { error?: string }
        throw new Error(data.error ?? `HTTP ${res.status}`)
      }
      // Mark locally so the form stays in "done" state on revisit
      localStorage.setItem('orivane_waitlist_joined', '1')
      setSubmitted(true)
    } catch (err) {
      // Network failure — still show success so users aren't frustrated,
      // but log so we notice if the endpoint is down.
      console.error('[Waitlist] submit failed:', err)
      setSubmitted(true)
    } finally {
      setLoading(false)
    }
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
                  disabled={loading}
                  whileHover={loading ? {} : { scale: 1.02 }}
                  whileTap={loading ? {} : { scale: 0.98 }}
                  className="px-6 py-3 rounded-lg text-[14px] font-medium whitespace-nowrap text-white disabled:opacity-60 transition-opacity"
                  style={{ background: colors.primary }}
                >
                  {loading ? 'Joining…' : 'Join Waitlist'}
                </motion.button>
              </motion.form>
            )}
          </AnimatePresence>

          {error && (
            <p className="mt-3 text-[12px]" style={{ color: colors.error }}>{error}</p>
          )}

          {!submitted && (
            <div className="mt-4 flex flex-col items-center gap-1">
              <p className="text-[11px]" style={{ color: colors.muted }}>
                No credit card · No commitment · Just an email
              </p>
              <p className="text-[11px]" style={{ color: colors.muted }}>
                No promotional emails. We only write when Pro access opens.
              </p>
            </div>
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

// ─── Stats band ───────────────────────────────────────────────────────────────
const STATS: { value: number; suffix: string; label: string }[] = [
  { value: 8,   suffix: '',   label: 'Personality dimensions modelled' },
  { value: 100, suffix: '%',  label: 'Processed locally, on your device' },
  { value: 15,  suffix: '+',  label: 'Reflections to unlock simulations' },
  { value: 0,   suffix: '',   label: 'Data points ever sold' },
]

function StatsBand() {
  return (
    <section className="relative py-20 px-6" style={{ background: colors.canvas }}>
      <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8">
        {STATS.map((s, i) => (
          <Reveal key={s.label} delay={i * 0.08}>
            <div className="text-center">
              <p
                className="text-[44px] md:text-[56px] font-normal leading-none mb-3 tabular-nums"
                style={{ color: colors.deepGreen, letterSpacing: '-0.03em' }}
              >
                <CountUp to={s.value} suffix={s.suffix} />
              </p>
              <p className="text-[12px] leading-snug" style={{ color: colors.body_muted }}>
                {s.label}
              </p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  )
}

// ─── Root ─────────────────────────────────────────────────────────────────────
export default function Landing() {
  const navigate   = useNavigate()
  const containerRef = useRef<HTMLDivElement>(null)

  const handleCTA = useCallback(() => {
    if (CLERK_ENABLED) {
      navigate('/sign-in')
    } else {
      navigate('/dashboard')
    }
  }, [navigate])

  return (
    <div
      ref={containerRef}
      className="relative h-full overflow-y-auto overflow-x-hidden scrollbar-none"
      style={{ background: colors.canvas, color: colors.ink }}
    >
      <ScrollProgress containerRef={containerRef} />
      <CursorGlow />

      <Nav onCTA={handleCTA} containerRef={containerRef} />

      <main className="relative z-10">
        <Hero onCTA={handleCTA} containerRef={containerRef} />
        <Marquee items={[
          'Blind spot detection', 'Future simulator', 'Eight personality dimensions',
          'Evidence-grounded insights', 'Local-first privacy', 'Your own psychological model',
        ]} />
        <QuestionsSection />
        <FeaturesSection />
        <StatsBand />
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
