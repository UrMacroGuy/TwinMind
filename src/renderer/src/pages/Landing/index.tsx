import { useRef, useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, useScroll, useTransform, useInView, AnimatePresence } from 'framer-motion'
import {
  Eye, Zap, Brain, ArrowRight, ChevronDown,
  Instagram, Twitter, Linkedin, MessageCircle,
  type LucideIcon,
} from 'lucide-react'
import { useLicenseStore } from '@store/licenseStore'

const env = (import.meta as unknown as { env: Record<string, string> }).env
const CLERK_ENABLED = Boolean(env?.VITE_CLERK_PUBLISHABLE_KEY)

// ─── Ambient canvas glow ──────────────────────────────────────────────────────
function AmbientOrbs() {
  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
      {/* Large slow-drifting amber orb */}
      <motion.div
        className="absolute rounded-full"
        style={{
          width: 700, height: 700,
          background: 'radial-gradient(circle, rgba(217,119,6,0.07) 0%, transparent 70%)',
          top: '10%', left: '60%', transform: 'translate(-50%,-50%)',
        }}
        animate={{ x: [0, 40, -20, 0], y: [0, -30, 20, 0] }}
        transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
      />
      {/* Teal orb — echoes the icon's inner line colour */}
      <motion.div
        className="absolute rounded-full"
        style={{
          width: 500, height: 500,
          background: 'radial-gradient(circle, rgba(45,160,150,0.06) 0%, transparent 70%)',
          top: '55%', left: '20%', transform: 'translate(-50%,-50%)',
        }}
        animate={{ x: [0, -30, 15, 0], y: [0, 25, -15, 0] }}
        transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut', delay: 3 }}
      />
      {/* Subtle cream warmth — matches icon background */}
      <motion.div
        className="absolute rounded-full"
        style={{
          width: 400, height: 400,
          background: 'radial-gradient(circle, rgba(245,240,232,0.04) 0%, transparent 70%)',
          bottom: '15%', right: '10%',
        }}
        animate={{ scale: [1, 1.15, 1], opacity: [0.5, 1, 0.5] }}
        transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut', delay: 6 }}
      />
    </div>
  )
}

// ─── Scroll progress bar ──────────────────────────────────────────────────────
function ScrollProgress({ containerRef }: { containerRef: React.RefObject<HTMLDivElement> }) {
  const { scrollYProgress } = useScroll({ container: containerRef })
  const scaleX = useTransform(scrollYProgress, [0, 1], [0, 1])
  return (
    <motion.div
      className="fixed top-0 left-0 right-0 h-[2px] origin-left z-[100]"
      style={{ scaleX, background: 'linear-gradient(90deg, #D97706, #F59E0B, #D97706)' }}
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
      className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 md:px-10 h-[64px] transition-all duration-500"
      style={{
        background: scrolled ? 'rgba(6,6,10,0.85)' : 'transparent',
        backdropFilter: scrolled ? 'blur(20px)' : 'none',
        borderBottom: scrolled ? '1px solid rgba(255,255,255,0.06)' : '1px solid transparent',
      }}
    >
      {/* Logo */}
      <div className="flex items-center gap-3">
        <img
          src="/icon.jpeg"
          alt="Orivane"
          className="w-9 h-9 rounded-xl object-cover"
          style={{ border: '1px solid rgba(255,255,255,0.10)' }}
        />
        <span
          className="text-[15px] font-semibold tracking-[-0.02em]"
          style={{ color: 'rgba(255,255,255,0.82)' }}
        >
          Orivane
        </span>
      </div>

      {/* CTA */}
      <motion.button
        onClick={onCTA}
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.97 }}
        className="flex items-center gap-2 px-4 py-2 rounded-lg text-[13px] font-medium text-white transition-all duration-200"
        style={{ background: '#D97706', boxShadow: '0 0 24px rgba(217,119,6,0.35)' }}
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
  const iconY   = useTransform(scrollYProgress, [0, 1], [0, -60])
  const textY   = useTransform(scrollYProgress, [0, 1], [0, -30])
  const opacity = useTransform(scrollYProgress, [0, 0.65], [1, 0])

  return (
    <section ref={heroRef} className="relative min-h-screen flex flex-col items-center justify-center px-6 pt-20 pb-16 text-center overflow-hidden">

      {/* Icon */}
      <motion.div style={{ y: iconY, opacity }} className="relative mb-10">
        {/* Pulsing amber halo */}
        <motion.div
          className="absolute inset-0 rounded-[28px] -m-6"
          style={{ background: 'radial-gradient(circle, rgba(217,119,6,0.20) 0%, transparent 70%)' }}
          animate={{ scale: [1, 1.18, 1], opacity: [0.6, 1, 0.6] }}
          transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute inset-0 rounded-[28px] -m-3"
          style={{ background: 'radial-gradient(circle, rgba(217,119,6,0.10) 0%, transparent 70%)' }}
          animate={{ scale: [1, 1.3, 1], opacity: [0.4, 0.8, 0.4] }}
          transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
        />
        <motion.img
          src="/icon.jpeg"
          alt="Orivane"
          className="relative z-10 w-[140px] h-[140px] md:w-[180px] md:h-[180px] rounded-[28px] object-cover"
          style={{
            border: '1px solid rgba(255,255,255,0.10)',
            boxShadow: '0 32px 96px rgba(0,0,0,0.7), 0 0 60px rgba(217,119,6,0.18)',
          }}
          initial={{ scale: 0.82, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        />
      </motion.div>

      {/* Headline */}
      <motion.div style={{ y: textY, opacity }}>
        <motion.p
          className="text-[12px] font-semibold uppercase tracking-[0.22em] mb-5"
          style={{ color: '#D97706' }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.6 }}
        >
          Psychological self-intelligence
        </motion.p>

        <motion.h1
          className="text-[40px] md:text-[62px] lg:text-[76px] font-bold leading-[1.05] tracking-[-0.04em] mb-6 max-w-4xl"
          style={{
            background: 'linear-gradient(170deg, rgba(255,255,255,0.97) 0%, rgba(255,255,255,0.55) 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        >
          See the patterns<br />
          <span style={{
            background: 'linear-gradient(135deg, #FCD34D 0%, #D97706 60%, #92400E 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}>shaping you.</span>
        </motion.h1>

        <motion.p
          className="text-[16px] md:text-[18px] leading-relaxed max-w-[560px] mx-auto mb-10"
          style={{ color: 'rgba(255,255,255,0.42)' }}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.55, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        >
          Orivane builds a psychological model from what you write —
          revealing blind spots, hidden drivers, and the patterns most people never see in themselves.
        </motion.p>

        <motion.div
          className="flex flex-col sm:flex-row items-center justify-center gap-4"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        >
          <motion.button
            onClick={onCTA}
            whileHover={{ scale: 1.04, boxShadow: '0 0 48px rgba(217,119,6,0.55)' }}
            whileTap={{ scale: 0.97 }}
            className="flex items-center gap-2.5 px-7 py-3.5 rounded-xl text-[15px] font-semibold text-white transition-all duration-200"
            style={{ background: 'linear-gradient(135deg, #D97706 0%, #B45309 100%)', boxShadow: '0 0 32px rgba(217,119,6,0.40)' }}
          >
            Start understanding yourself <ArrowRight size={15} />
          </motion.button>
          <span className="text-[12px]" style={{ color: 'rgba(255,255,255,0.22)' }}>
            Free · Private · Local-first
          </span>
        </motion.div>
      </motion.div>

      {/* Scroll hint */}
      <motion.div
        className="absolute bottom-8 flex flex-col items-center gap-2"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.4, duration: 0.8 }}
      >
        <span className="text-[10px] uppercase tracking-[0.18em]" style={{ color: 'rgba(255,255,255,0.18)' }}>
          Scroll to explore
        </span>
        <motion.div
          animate={{ y: [0, 6, 0] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
        >
          <ChevronDown size={14} style={{ color: 'rgba(255,255,255,0.18)' }} />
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
    <section className="relative py-28 px-6">
      <div className="max-w-4xl mx-auto">
        <Reveal>
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] mb-4 text-center" style={{ color: '#D97706' }}>
            The questions most people can't answer
          </p>
          <h2
            className="text-[32px] md:text-[46px] font-bold text-center leading-[1.1] tracking-[-0.03em] mb-16"
            style={{
              background: 'linear-gradient(180deg, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0.48) 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            You live inside your mind.<br />You rarely get to see it.
          </h2>
        </Reveal>

        <div className="space-y-4">
          {QUESTIONS.map((item, i) => (
            <Reveal key={i} delay={i * 0.12}>
              <motion.div
                whileHover={{ x: 6 }}
                transition={{ duration: 0.22 }}
                className="relative rounded-2xl p-6 md:p-8 group cursor-default overflow-hidden"
                style={{
                  background: 'rgba(255,255,255,0.025)',
                  border: '1px solid rgba(255,255,255,0.07)',
                }}
              >
                {/* Hover amber edge glow */}
                <div
                  className="absolute left-0 top-0 bottom-0 w-[3px] rounded-l-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                  style={{ background: 'linear-gradient(180deg, #D97706, #F59E0B, #D97706)' }}
                />
                <p
                  className="text-[18px] md:text-[22px] font-semibold mb-3 leading-snug"
                  style={{ color: 'rgba(255,255,255,0.85)', letterSpacing: '-0.02em' }}
                >
                  {item.q}
                </p>
                <p className="text-[13.5px] leading-relaxed" style={{ color: 'rgba(255,255,255,0.30)' }}>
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
    <section className="relative py-28 px-6">
      {/* Divider line */}
      <div className="max-w-5xl mx-auto mb-20">
        <div className="h-px" style={{ background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.08), transparent)' }} />
      </div>

      <div className="max-w-5xl mx-auto">
        <Reveal>
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] mb-4 text-center" style={{ color: '#D97706' }}>
            What Orivane reveals
          </p>
          <h2
            className="text-[32px] md:text-[46px] font-bold text-center leading-[1.1] tracking-[-0.03em] mb-16"
            style={{
              background: 'linear-gradient(180deg, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0.48) 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            Not a journal.<br />Not a chatbot.<br />Something new.
          </h2>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {FEATURES.map((f, i) => {
            const Icon = f.icon
            return (
              <Reveal key={f.label} delay={i * 0.1}>
                <motion.div
                  whileHover={{ y: -6, boxShadow: `0 32px 80px rgba(0,0,0,0.6), 0 0 40px ${f.glow}` }}
                  transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                  className="relative rounded-2xl p-7 overflow-hidden group h-full flex flex-col"
                  style={{
                    background: 'rgba(255,255,255,0.025)',
                    border: '1px solid rgba(255,255,255,0.07)',
                  }}
                >
                  {/* Ambient glow on hover */}
                  <div
                    className="absolute -top-12 -right-12 w-40 h-40 rounded-full pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                    style={{ background: `radial-gradient(circle, ${f.glow} 0%, transparent 70%)` }}
                  />

                  {/* Icon */}
                  <div
                    className="w-11 h-11 rounded-xl flex items-center justify-center mb-5 flex-shrink-0"
                    style={{ background: f.glow, border: `1px solid ${f.color}22` }}
                  >
                    <Icon size={18} style={{ color: f.color }} />
                  </div>

                  <p className="text-[11px] font-semibold uppercase tracking-wider mb-2" style={{ color: f.color }}>
                    {f.label}
                  </p>
                  <p
                    className="text-[18px] font-bold mb-3 leading-snug tracking-[-0.02em]"
                    style={{ color: 'rgba(255,255,255,0.88)' }}
                  >
                    {f.tagline}
                  </p>
                  <p className="text-[13px] leading-relaxed flex-1" style={{ color: 'rgba(255,255,255,0.36)' }}>
                    {f.desc}
                  </p>
                  <div className="mt-5 pt-4" style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                    <span className="text-[10px] font-mono" style={{ color: 'rgba(255,255,255,0.18)' }}>
                      Unlocks · {f.detail}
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
    <section className="relative py-28 px-6">
      <div className="max-w-4xl mx-auto">
        <Reveal>
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] mb-4 text-center" style={{ color: '#D97706' }}>
            How it works
          </p>
          <h2
            className="text-[32px] md:text-[46px] font-bold text-center leading-[1.1] tracking-[-0.03em] mb-20"
            style={{
              background: 'linear-gradient(180deg, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0.48) 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            Simple to start.<br />Profound over time.
          </h2>
        </Reveal>

        <div className="relative">
          {/* Connecting line */}
          <div
            className="absolute left-[27px] top-10 bottom-10 w-px hidden md:block"
            style={{ background: 'linear-gradient(180deg, #D97706, #A78BFA, #34D399)' }}
          />

          <div className="space-y-10">
            {STEPS.map((step, i) => (
              <Reveal key={step.n} delay={i * 0.15}>
                <div className="flex items-start gap-8">
                  {/* Step number bubble */}
                  <div
                    className="w-14 h-14 rounded-full flex items-center justify-center flex-shrink-0 font-mono text-[13px] font-bold relative z-10"
                    style={{
                      background: `rgba(6,6,10,1)`,
                      border: `1px solid ${step.color}55`,
                      color: step.color,
                      boxShadow: `0 0 24px ${step.color}25`,
                    }}
                  >
                    {step.n}
                  </div>
                  <div className="pt-3.5">
                    <p
                      className="text-[20px] font-bold mb-2 tracking-[-0.02em]"
                      style={{ color: 'rgba(255,255,255,0.88)' }}
                    >
                      {step.label}
                    </p>
                    <p className="text-[14px] leading-relaxed" style={{ color: 'rgba(255,255,255,0.36)' }}>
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
    <section className="relative py-20 px-6">
      <Reveal>
        <div
          className="max-w-3xl mx-auto rounded-3xl p-10 md:p-14 text-center relative overflow-hidden"
          style={{
            background: 'linear-gradient(135deg, rgba(217,119,6,0.07) 0%, rgba(6,6,10,0) 60%)',
            border: '1px solid rgba(217,119,6,0.15)',
          }}
        >
          <div
            className="pointer-events-none absolute -top-20 -right-20 w-64 h-64 rounded-full"
            style={{ background: 'radial-gradient(circle, rgba(217,119,6,0.12) 0%, transparent 70%)' }}
          />
          <img
            src="/icon.jpeg"
            alt="Orivane"
            className="w-14 h-14 rounded-2xl object-cover mx-auto mb-6"
            style={{ border: '1px solid rgba(255,255,255,0.08)', opacity: 0.9 }}
          />
          <p className="text-[13px] font-semibold uppercase tracking-[0.18em] mb-4" style={{ color: '#D97706' }}>
            Your mind belongs to you
          </p>
          <h3
            className="text-[28px] md:text-[36px] font-bold mb-5 tracking-[-0.03em] leading-snug"
            style={{
              background: 'linear-gradient(180deg, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0.55) 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            Everything stays on your device.
          </h3>
          <p className="text-[15px] leading-relaxed max-w-xl mx-auto" style={{ color: 'rgba(255,255,255,0.38)' }}>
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
    <section className="relative py-28 px-6">
      <div className="max-w-5xl mx-auto mb-20">
        <div className="h-px" style={{ background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.07), transparent)' }} />
      </div>

      <div className="max-w-5xl mx-auto">
        <Reveal>
          <h2
            className="text-[28px] md:text-[38px] font-bold text-center leading-[1.15] tracking-[-0.03em] mb-14"
            style={{
              background: 'linear-gradient(180deg, rgba(255,255,255,0.88) 0%, rgba(255,255,255,0.45) 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            Early readers.<br />Real reflections.
          </h2>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {QUOTES.map((q, i) => (
            <Reveal key={i} delay={i * 0.1}>
              <div
                className="rounded-2xl p-6 h-full flex flex-col justify-between"
                style={{
                  background: 'rgba(255,255,255,0.022)',
                  border: '1px solid rgba(255,255,255,0.06)',
                }}
              >
                {/* Quote mark */}
                <div className="text-[36px] leading-none mb-4" style={{ color: 'rgba(217,119,6,0.35)', fontFamily: 'Georgia, serif' }}>"</div>
                <p className="text-[14px] leading-relaxed flex-1 mb-6" style={{ color: 'rgba(255,255,255,0.52)' }}>
                  {q.text}
                </p>
                <p className="text-[11px]" style={{ color: 'rgba(255,255,255,0.22)' }}>{q.author}</p>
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
    <section className="relative py-32 px-6">
      <Reveal>
        <div className="text-center max-w-2xl mx-auto">
          <img
            src="/icon.jpeg"
            alt="Orivane"
            className="w-16 h-16 rounded-2xl object-cover mx-auto mb-8"
            style={{
              border: '1px solid rgba(255,255,255,0.09)',
              boxShadow: '0 0 48px rgba(217,119,6,0.25)',
            }}
          />
          <h2
            className="text-[36px] md:text-[52px] font-bold leading-[1.08] tracking-[-0.04em] mb-6"
            style={{
              background: 'linear-gradient(170deg, rgba(255,255,255,0.96) 0%, rgba(255,255,255,0.50) 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            Most people never understand<br />what drives them.
          </h2>
          <p className="text-[16px] leading-relaxed mb-10" style={{ color: 'rgba(255,255,255,0.35)' }}>
            You already know something is off. Orivane helps you see exactly what it is.
          </p>
          <motion.button
            onClick={onCTA}
            whileHover={{ scale: 1.04, boxShadow: '0 0 64px rgba(217,119,6,0.6)' }}
            whileTap={{ scale: 0.97 }}
            className="inline-flex items-center gap-3 px-8 py-4 rounded-xl text-[16px] font-semibold text-white"
            style={{
              background: 'linear-gradient(135deg, #D97706 0%, #B45309 100%)',
              boxShadow: '0 0 40px rgba(217,119,6,0.45)',
            }}
          >
            Open Orivane <ArrowRight size={16} />
          </motion.button>
          <p className="mt-4 text-[12px]" style={{ color: 'rgba(255,255,255,0.18)' }}>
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
    // Store locally — no backend yet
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
    <section className="relative py-24 px-6">
      <Reveal>
        <div
          className="max-w-2xl mx-auto rounded-3xl p-10 md:p-14 text-center relative overflow-hidden"
          style={{
            background: 'linear-gradient(135deg, rgba(217,119,6,0.06) 0%, rgba(6,6,10,0) 70%)',
            border: '1px solid rgba(217,119,6,0.14)',
          }}
        >
          {/* Corner glow */}
          <div
            className="pointer-events-none absolute -top-16 -left-16 w-56 h-56 rounded-full"
            style={{ background: 'radial-gradient(circle, rgba(217,119,6,0.10) 0%, transparent 70%)' }}
          />
          <div
            className="pointer-events-none absolute -bottom-16 -right-16 w-56 h-56 rounded-full"
            style={{ background: 'radial-gradient(circle, rgba(217,119,6,0.07) 0%, transparent 70%)' }}
          />

          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full mb-6"
            style={{ background: 'rgba(217,119,6,0.12)', border: '1px solid rgba(217,119,6,0.22)' }}>
            <motion.div
              className="w-1.5 h-1.5 rounded-full"
              style={{ background: '#D97706' }}
              animate={{ opacity: [0.5, 1, 0.5] }}
              transition={{ duration: 1.8, repeat: Infinity }}
            />
            <span className="text-[11px] font-semibold tracking-widest uppercase" style={{ color: '#D97706' }}>
              Pro · Early Access
            </span>
          </div>

          <h2
            className="text-[28px] md:text-[38px] font-bold leading-[1.1] tracking-[-0.03em] mb-4"
            style={{
              background: 'linear-gradient(170deg, rgba(255,255,255,0.94) 0%, rgba(255,255,255,0.52) 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            Be first when Pro unlocks.
          </h2>
          <p className="text-[15px] leading-relaxed mb-8" style={{ color: 'rgba(255,255,255,0.35)' }}>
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
                  style={{ background: 'rgba(52,211,153,0.12)', border: '1px solid rgba(52,211,153,0.25)' }}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="rgba(52,211,153,0.9)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </div>
                <p className="text-[16px] font-semibold" style={{ color: 'rgba(255,255,255,0.82)' }}>You're on the list.</p>
                <p className="text-[13px]" style={{ color: 'rgba(255,255,255,0.32)' }}>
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
                  className="flex-1 px-4 py-3 rounded-xl text-[14px] outline-none transition-all duration-200"
                  style={{
                    background:   'rgba(255,255,255,0.04)',
                    border:       `1px solid ${error ? 'rgba(248,113,113,0.5)' : 'rgba(255,255,255,0.09)'}`,
                    color:        'rgba(255,255,255,0.82)',
                    caretColor:   '#D97706',
                  }}
                />
                <motion.button
                  type="submit"
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  className="px-6 py-3 rounded-xl text-[14px] font-semibold whitespace-nowrap"
                  style={{
                    background:  'linear-gradient(135deg, #D97706, #B45309)',
                    color:       'white',
                    boxShadow:   '0 0 24px rgba(217,119,6,0.3)',
                  }}
                >
                  Join Waitlist
                </motion.button>
              </motion.form>
            )}
          </AnimatePresence>

          {error && (
            <p className="mt-3 text-[12px]" style={{ color: 'rgba(248,113,113,0.8)' }}>{error}</p>
          )}

          {!submitted && (
            <p className="mt-4 text-[11px]" style={{ color: 'rgba(255,255,255,0.16)' }}>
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
    <section className="relative py-24 px-6">
      <div className="max-w-5xl mx-auto mb-20">
        <div className="h-px" style={{ background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.07), transparent)' }} />
      </div>

      <div className="max-w-4xl mx-auto">
        <Reveal>
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] mb-4 text-center" style={{ color: '#D97706' }}>
            Community
          </p>
          <h2
            className="text-[30px] md:text-[42px] font-bold text-center leading-[1.12] tracking-[-0.03em] mb-5"
            style={{
              background: 'linear-gradient(180deg, rgba(255,255,255,0.90) 0%, rgba(255,255,255,0.48) 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            Follow the build.
          </h2>
          <p className="text-[15px] text-center mb-14" style={{ color: 'rgba(255,255,255,0.30)' }}>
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
                whileHover={{ y: -5, boxShadow: `0 20px 60px rgba(0,0,0,0.6)` }}
                whileTap={{ scale: 0.98 }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                className="group flex items-center gap-4 px-5 py-4 rounded-2xl cursor-pointer block"
                style={{
                  background: 'rgba(255,255,255,0.025)',
                  border: '1px solid rgba(255,255,255,0.07)',
                  textDecoration: 'none',
                }}
              >
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 transition-all duration-300"
                  style={{ background: `${link.color}18`, color: link.color, border: `1px solid ${link.color}30` }}
                >
                  {link.icon}
                </div>
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold" style={{ color: 'rgba(255,255,255,0.72)' }}>
                    {link.label}
                  </p>
                  <p className="text-[11px] truncate" style={{ color: 'rgba(255,255,255,0.28)' }}>
                    {link.handle}
                  </p>
                </div>
                <ArrowRight
                  size={13}
                  className="ml-auto flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                  style={{ color: 'rgba(255,255,255,0.40)' }}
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
    <footer className="relative py-12 px-6" style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
      <div className="max-w-5xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-3">
          <img
            src="/icon.jpeg"
            alt="Orivane"
            className="w-8 h-8 rounded-xl object-cover"
            style={{ border: '1px solid rgba(255,255,255,0.08)', opacity: 0.75 }}
          />
          <div>
            <p className="text-[13px] font-semibold" style={{ color: 'rgba(255,255,255,0.55)', letterSpacing: '-0.01em' }}>
              Orivane
            </p>
            <p className="text-[10px]" style={{ color: 'rgba(255,255,255,0.22)' }}>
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
              style={{ color: 'rgba(255,255,255,0.28)' }}
              className="hover:text-white/60 transition-colors duration-150"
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

        <p className="text-[11px]" style={{ color: 'rgba(255,255,255,0.18)' }}>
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
      style={{ background: '#06060A', color: 'white' }}
    >
      <ScrollProgress containerRef={containerRef} />
      <AmbientOrbs />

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
