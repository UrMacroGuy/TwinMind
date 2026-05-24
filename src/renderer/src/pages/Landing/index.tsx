import { useRef, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'

// In web/Clerk mode the "Enter App" button becomes "Sign In"
const env = (import.meta as unknown as { env: Record<string, string> }).env
const CLERK_ENABLED = Boolean(env?.VITE_CLERK_PUBLISHABLE_KEY)
import {
  motion,
  useScroll,
  useTransform,
  useSpring,
  useInView,
  useMotionValue,
} from 'framer-motion'
import {
  Brain, Zap, Eye, Shield, ArrowRight, Sparkles,
  ChevronRight, Lock, Layers, Network, Clock, Star, Quote,
} from 'lucide-react'
import { useLicenseStore } from '@store/licenseStore'
import WindowControls from '@components/ui/WindowControls'

// ── Floating particles canvas ─────────────────────────────────────────────────
interface Particle {
  x: number; y: number; vx: number; vy: number
  size: number; opacity: number; color: string
}

function ParticleField() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const particles  = useRef<Particle[]>([])

  const COLORS = [
    'rgba(139,92,246,',   // violet
    'rgba(56,189,248,',   // cyan
    'rgba(167,139,250,',  // lavender
    'rgba(99,102,241,',   // indigo
  ]

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const resize = () => {
      canvas.width  = window.innerWidth
      canvas.height = window.innerHeight
    }
    resize()
    window.addEventListener('resize', resize)

    // Spawn particles
    particles.current = Array.from({ length: 55 }, () => ({
      x:       Math.random() * window.innerWidth,
      y:       Math.random() * window.innerHeight,
      vx:      (Math.random() - 0.5) * 0.25,
      vy:      (Math.random() - 0.5) * 0.25,
      size:    Math.random() * 1.6 + 0.4,
      opacity: Math.random() * 0.35 + 0.06,
      color:   COLORS[Math.floor(Math.random() * COLORS.length)],
    }))

    let rafId: number
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      for (const p of particles.current) {
        p.x += p.vx; p.y += p.vy
        if (p.x < 0) p.x = canvas.width
        if (p.x > canvas.width) p.x = 0
        if (p.y < 0) p.y = canvas.height
        if (p.y > canvas.height) p.y = 0
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
        ctx.fillStyle = `${p.color}${p.opacity})`
        ctx.fill()
      }
      rafId = requestAnimationFrame(draw)
    }
    draw()

    return () => {
      window.removeEventListener('resize', resize)
      cancelAnimationFrame(rafId)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-0"
      style={{ opacity: 0.7 }}
    />
  )
}

// ── Scroll progress bar ───────────────────────────────────────────────────────
function ScrollProgressBar({ containerRef }: { containerRef: React.RefObject<HTMLDivElement> }) {
  const { scrollYProgress } = useScroll({ container: containerRef })
  const scaleX = useSpring(scrollYProgress, { stiffness: 200, damping: 30 })
  return (
    <motion.div
      className="fixed top-0 left-0 right-0 h-[2px] z-[999] origin-left"
      style={{
        scaleX,
        background: 'linear-gradient(90deg, rgba(139,92,246,0.9) 0%, rgba(56,189,248,0.9) 100%)',
      }}
    />
  )
}

// ── Scroll-triggered reveal ───────────────────────────────────────────────────
function ScrollReveal({
  children, delay = 0, direction = 'up', className = '',
}: {
  children: React.ReactNode; delay?: number
  direction?: 'up' | 'left' | 'right' | 'none'; className?: string
}) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: '-60px 0px' })
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: direction === 'up' ? 30 : 0, x: direction === 'left' ? -30 : direction === 'right' ? 30 : 0, filter: 'blur(6px)' }}
      animate={inView ? { opacity: 1, y: 0, x: 0, filter: 'blur(0px)' } : {}}
      transition={{ duration: 0.65, delay, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

// ── Animated headline word-by-word ────────────────────────────────────────────
function AnimatedHeadline({ text, delay = 0, gradient = false }: { text: string; delay?: number; gradient?: boolean }) {
  const words = text.split(' ')
  return (
    <span className="inline-flex flex-wrap justify-center gap-x-[0.28em] gap-y-0">
      {words.map((word, i) => (
        <motion.span
          key={i}
          initial={{ opacity: 0, y: 28, filter: 'blur(8px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{ duration: 0.65, delay: delay + i * 0.09, ease: [0.16, 1, 0.3, 1] }}
          className="inline-block"
          style={gradient ? {
            background: 'linear-gradient(135deg, #e9d5ff 0%, #a5f3fc 50%, #c4b5fd 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
          } : {}}
        >
          {word}
        </motion.span>
      ))}
    </span>
  )
}

// ── Pulsing orb (hero centre-piece) ──────────────────────────────────────────
function HeroOrb() {
  return (
    <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden">
      {/* Core glow */}
      <motion.div
        className="absolute w-[560px] h-[560px] rounded-full"
        style={{ background: 'radial-gradient(circle, rgba(139,92,246,0.13) 0%, rgba(56,189,248,0.06) 45%, transparent 70%)' }}
        animate={{ scale: [1, 1.08, 1], opacity: [0.7, 1, 0.7] }}
        transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
      />
      {/* Inner bright ring */}
      <motion.div
        className="absolute w-[280px] h-[280px] rounded-full"
        style={{ border: '1px solid rgba(139,92,246,0.18)', background: 'radial-gradient(circle, rgba(139,92,246,0.07) 0%, transparent 60%)' }}
        animate={{ scale: [1, 1.12, 1], opacity: [0.5, 0.9, 0.5] }}
        transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
      />
      {/* Rotating dashed ring */}
      <motion.div
        className="absolute w-[420px] h-[420px] rounded-full"
        style={{ border: '1px dashed rgba(167,139,250,0.12)' }}
        animate={{ rotate: 360 }}
        transition={{ duration: 30, repeat: Infinity, ease: 'linear' }}
      />
      <motion.div
        className="absolute w-[500px] h-[500px] rounded-full"
        style={{ border: '1px dashed rgba(56,189,248,0.07)' }}
        animate={{ rotate: -360 }}
        transition={{ duration: 45, repeat: Infinity, ease: 'linear' }}
      />
    </div>
  )
}

// ── Tilt card (3-D hover effect) ──────────────────────────────────────────────
function TiltCard({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  const cardRef = useRef<HTMLDivElement>(null)
  const rotX = useMotionValue(0)
  const rotY = useMotionValue(0)

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const cx = (e.clientX - rect.left) / rect.width  - 0.5
    const cy = (e.clientY - rect.top)  / rect.height - 0.5
    rotX.set(-cy * 10)
    rotY.set(cx * 10)
  }
  const handleMouseLeave = () => { rotX.set(0); rotY.set(0) }

  return (
    <motion.div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ rotateX: rotX, rotateY: rotY, transformStyle: 'preserve-3d', perspective: 800 }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

// ── Animated count-up ─────────────────────────────────────────────────────────
function CountUp({ to, suffix = '' }: { to: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true })
  useEffect(() => {
    if (!inView || !ref.current) return
    let start: number | null = null
    const duration = 1200
    const animate = (ts: number) => {
      if (!start) start = ts
      const progress = Math.min((ts - start) / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      ref.current!.textContent = `${Math.round(eased * to)}${suffix}`
      if (progress < 1) requestAnimationFrame(animate)
    }
    requestAnimationFrame(animate)
  }, [inView, to, suffix])
  return <span ref={ref}>0{suffix}</span>
}

// ── Data ──────────────────────────────────────────────────────────────────────
const FEATURES = [
  { icon: Brain,   color: '#a78bfa', glow: 'rgba(139,92,246,0.18)',   label: 'Pattern Learning',   desc: 'Analyzes every memory to find recurring themes, motivations, and behavioral loops you\'d never notice yourself.',     tag: 'Free', pro: false },
  { icon: Zap,     color: '#22d3ee', glow: 'rgba(34,211,238,0.15)',   label: 'Future Self',         desc: 'Ask your future self anything. Get a response grounded in your real psychology, not generic advice.',                  tag: 'Pro',  pro: true  },
  { icon: Eye,     color: '#f87171', glow: 'rgba(248,113,113,0.15)',  label: 'Blind Spots',         desc: 'Surfaces self-contradictions, repeated mistakes, and ignored signals you cannot see from the inside.',                tag: 'Pro',  pro: true  },
  { icon: Network, color: '#fbbf24', glow: 'rgba(251,191,36,0.15)',   label: 'Knowledge Graph',     desc: 'Visualize how your projects, goals, memories, and personality traits interconnect in real time.',                     tag: 'Pro',  pro: true  },
  { icon: Clock,   color: '#2dd4bf', glow: 'rgba(45,212,191,0.15)',   label: 'Memory Timeline',     desc: 'A searchable, filterable timeline of everything you\'ve recorded — with importance weighting built in.',               tag: 'Free', pro: false },
  { icon: Layers,  color: '#fb923c', glow: 'rgba(251,146,60,0.15)',   label: 'Projects',            desc: 'Track long-running projects with goals, notes, and automatic twin-powered progress insights.',                        tag: 'Free', pro: false },
]

const STEPS = [
  { num: '01', title: 'Add memories',    desc: 'Log thoughts, decisions, goals — anything you\'d write in a journal. 30 seconds each.',          color: 'rgba(139,92,246,0.7)' },
  { num: '02', title: 'Twin builds',     desc: 'NVIDIA analyzes your entries for recurring themes, motivations, and behavioral signals — your memories never leave your device.',       color: 'rgba(56,189,248,0.7)' },
  { num: '03', title: 'Insights emerge', desc: 'Your twin surfaces blind spots, predicts decisions, and simulates future scenarios from your own evidence.', color: 'rgba(45,212,191,0.7)' },
]

const TESTIMONIALS = [
  { text: "It found a pattern I've had for years — I always start projects with a burst then abandon them before 60%. Seeing it written out finally made me fix it.", author: 'Early tester, product designer', stars: 5 },
  { text: "I asked my future self whether I should quit my job. The simulation pulled from 40 of my entries and nailed exactly how I'd rationalize it.", author: 'Early tester, indie developer', stars: 5 },
  { text: "The fact that my memories stay on my device — only inference calls go out — is the only reason I gave it a real try. Turns out the insights are actually useful.", author: 'Early tester, privacy researcher', stars: 5 },
]

const STATS = [
  { value: 100, suffix: '+', label: 'Early users' },
  { value: 30,  suffix: 's', label: 'Per memory' },
  { value: 100, suffix: '%', label: 'Data stays local' },
]

// ── Main ──────────────────────────────────────────────────────────────────────
export default function Landing() {
  const navigate      = useNavigate()
  const isPro         = useLicenseStore(s => s.isPro)
  const containerRef  = useRef<HTMLDivElement>(null)
  const { scrollY }   = useScroll({ container: containerRef })
  const heroY         = useTransform(scrollY, [0, 400], [0, -55])
  const heroOpacity   = useTransform(scrollY, [0, 280], [1, 0.25])

  // ── Pro users go straight to dashboard ────────────────────────────────────
  useEffect(() => {
    if (isPro) navigate('/dashboard', { replace: true })
  }, [isPro, navigate])

  // Don't render the landing at all for pro users (avoids flash)
  if (isPro) return null

  return (
    <div
      ref={containerRef}
      className="h-full overflow-y-auto bg-[#050505] text-white relative"
      style={{ minHeight: '100%' }}
    >
      <ScrollProgressBar containerRef={containerRef} />
      <ParticleField />

      {/* ── Ambient orbs ───────────────────────────────────────────────────── */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <motion.div
          className="absolute -top-80 -left-48 w-[800px] h-[800px] rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(139,92,246,0.09) 0%, transparent 60%)' }}
          animate={{ scale: [1, 1.12, 1], x: [0, 22, 0], y: [0, -16, 0] }}
          transition={{ duration: 28, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute top-1/3 -right-60 w-[650px] h-[650px] rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(56,189,248,0.06) 0%, transparent 60%)' }}
          animate={{ scale: [1, 1.15, 1], x: [0, -18, 0], y: [0, 28, 0] }}
          transition={{ duration: 34, repeat: Infinity, ease: 'easeInOut', delay: 9 }}
        />
        {/* Grid overlay */}
        <div
          className="absolute inset-0 opacity-[0.018]"
          style={{
            backgroundImage: 'linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)',
            backgroundSize: '72px 72px',
          }}
        />
      </div>

      {/* ── Top nav ────────────────────────────────────────────────────────── */}
      <motion.nav
        initial={{ opacity: 0, y: -14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-20 flex items-center justify-between px-8 py-4 sticky top-0"
        style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', background: 'rgba(5,5,5,0.86)', backdropFilter: 'blur(20px)' }}
      >
        {/* Logo */}
        <div className="flex items-center gap-3">
          <motion.div
            className="relative w-8 h-8 rounded-xl flex items-center justify-center overflow-hidden"
            style={{ background: 'linear-gradient(135deg, rgba(139,92,246,0.3) 0%, rgba(56,189,248,0.15) 100%)', border: '1px solid rgba(139,92,246,0.35)' }}
            whileHover={{ scale: 1.08 }}
          >
            <motion.div
              className="absolute inset-0 rounded-xl"
              style={{ background: 'radial-gradient(circle at 30% 30%, rgba(167,139,250,0.5) 0%, transparent 70%)' }}
              animate={{ opacity: [0.4, 1, 0.4] }}
              transition={{ duration: 3.5, repeat: Infinity }}
            />
            <span className="relative z-10 text-sm font-bold" style={{ background: 'linear-gradient(135deg, #c4b5fd 0%, #7dd3fc 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>T</span>
          </motion.div>
          <span className="text-[15px] font-semibold text-white/72 tracking-tight">TwinMind</span>
          <motion.span
            className="text-[9px] font-bold text-violet-300/60 bg-violet-500/10 border border-violet-500/18 px-2 py-0.5 rounded-full uppercase tracking-wider"
            animate={{ opacity: [0.6, 1, 0.6] }}
            transition={{ duration: 3, repeat: Infinity }}
          >
            Beta
          </motion.span>
        </div>

        {/* Nav actions */}
        <div className="flex items-center gap-3">
          <WindowControls variant="light" />
          <div className="w-px h-4 bg-white/[0.07]" />
          <motion.button
            onClick={() => navigate('/pricing')}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            className="text-[13px] text-white/35 hover:text-white/62 transition-colors px-3 py-1.5"
          >
            Pricing
          </motion.button>
          <motion.button
            onClick={() => navigate('/dashboard')}
            whileHover={{ scale: 1.03, y: -0.5 }}
            whileTap={{ scale: 0.97 }}
            className="relative flex items-center gap-1.5 px-4 py-2 rounded-xl text-[13px] font-medium text-white/82 overflow-hidden"
            style={{ background: 'linear-gradient(135deg, rgba(139,92,246,0.22) 0%, rgba(56,189,248,0.14) 100%)', border: '1px solid rgba(139,92,246,0.32)', boxShadow: '0 0 20px rgba(139,92,246,0.10)' }}
          >
            {CLERK_ENABLED ? 'Sign In' : 'Enter App'} <ChevronRight size={13} />
          </motion.button>
        </div>
      </motion.nav>

      {/* ── Hero ───────────────────────────────────────────────────────────── */}
      <div className="relative z-10 overflow-hidden">
        <HeroOrb />
        <motion.div
          style={{ y: heroY, opacity: heroOpacity }}
          className="relative flex flex-col items-center justify-center text-center px-6 pt-24 pb-20"
        >
          {/* Beta pill */}
          <motion.div
            initial={{ opacity: 0, scale: 0.82 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.45, delay: 0.08 }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full mb-10"
            style={{ background: 'rgba(139,92,246,0.09)', border: '1px solid rgba(139,92,246,0.24)' }}
          >
            <motion.div
              className="w-1.5 h-1.5 rounded-full bg-violet-400"
              animate={{ opacity: [1, 0.35, 1], scale: [1, 1.3, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
            />
            <span className="text-[11px] text-violet-300/80 font-medium tracking-wide">Now in Beta · NVIDIA · Private data</span>
          </motion.div>

          {/* Headline */}
          <h1 className="text-[64px] sm:text-[72px] font-extrabold leading-[1.02] tracking-[-0.035em] mb-7 max-w-[760px]">
            <span className="text-white/90">
              <AnimatedHeadline text="Your Intelligence." delay={0.15} />
            </span>
            <br />
            <AnimatedHeadline text="Reflected." delay={0.42} gradient />
          </h1>

          {/* Sub */}
          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="text-[18px] text-white/28 leading-relaxed max-w-[500px] mb-12"
          >
            TwinMind learns your patterns, surfaces your blind spots, and simulates your
            future self — powered by NVIDIA, with your memories staying private.
          </motion.p>

          {/* CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.75, ease: [0.16, 1, 0.3, 1] }}
            className="flex items-center gap-3 mb-14"
          >
            {/* Primary CTA — animated border */}
            <motion.button
              onClick={() => navigate('/dashboard')}
              whileHover={{ scale: 1.05, y: -1.5 }}
              whileTap={{ scale: 0.96 }}
              className="group relative px-8 py-3.5 rounded-xl text-[14px] font-bold text-white overflow-hidden"
              style={{
                background: 'linear-gradient(135deg, rgba(109,40,217,0.95) 0%, rgba(139,92,246,1) 50%, rgba(56,189,248,0.8) 100%)',
                boxShadow: '0 0 40px rgba(139,92,246,0.35), 0 4px 20px rgba(0,0,0,0.5)',
              }}
            >
              {/* Shimmer sweep */}
              <motion.div
                className="absolute inset-0 opacity-0 group-hover:opacity-100 pointer-events-none"
                style={{ background: 'linear-gradient(105deg, transparent 25%, rgba(255,255,255,0.18) 50%, transparent 75%)' }}
                initial={{ x: '-100%' }}
                whileHover={{ x: '100%' }}
                transition={{ duration: 0.45 }}
              />
              <span className="relative z-10 flex items-center gap-2">
                {CLERK_ENABLED ? 'Sign In Free' : 'Start Free'} <ArrowRight size={16} />
              </span>
            </motion.button>

            <motion.button
              onClick={() => navigate('/pricing')}
              whileHover={{ scale: 1.03, y: -0.5 }}
              whileTap={{ scale: 0.97 }}
              className="px-8 py-3.5 rounded-xl text-[14px] font-medium text-white/50 hover:text-white/78 transition-all duration-200"
              style={{ border: '1px solid rgba(255,255,255,0.09)', background: 'rgba(255,255,255,0.02)' }}
            >
              View Plans
            </motion.button>
          </motion.div>

          {/* Trust strip */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.95, duration: 0.45 }}
            className="flex items-center gap-7 text-[11px] text-white/20"
          >
            {[
              { icon: Lock,     text: 'Private data' },
              { icon: Shield,   text: 'No telemetry' },
              { icon: Sparkles, text: 'Intelligent insights' },
            ].map(({ icon: Icon, text }, i) => (
              <motion.span
                key={i}
                className="flex items-center gap-1.5"
                whileHover={{ color: 'rgba(255,255,255,0.45)' }}
              >
                <Icon size={11} className="opacity-55" />
                {text}
              </motion.span>
            ))}
          </motion.div>
        </motion.div>
      </div>

      {/* ── Stats strip ────────────────────────────────────────────────────── */}
      <section className="relative z-10 px-8 py-12 max-w-[900px] mx-auto">
        <div className="grid grid-cols-3 gap-5">
          {STATS.map(({ value, suffix, label }, i) => (
            <ScrollReveal key={label} delay={i * 0.1}>
              <div
                className="text-center rounded-2xl py-7 px-4 relative overflow-hidden"
                style={{ background: 'rgba(255,255,255,0.018)', border: '1px solid rgba(255,255,255,0.05)' }}
              >
                <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(circle at 50% -10%, rgba(139,92,246,0.08) 0%, transparent 60%)' }} />
                <div className="text-[38px] font-extrabold text-white/82 font-mono tabular-nums leading-none mb-1">
                  <CountUp to={value} suffix={suffix} />
                </div>
                <div className="text-[12px] text-white/28">{label}</div>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* ── How it works ───────────────────────────────────────────────────── */}
      <section className="relative z-10 px-8 py-20 max-w-[1000px] mx-auto w-full">
        <ScrollReveal>
          <div className="text-center mb-16">
            <p className="text-[10px] font-bold uppercase tracking-[0.20em] text-white/16 mb-3">How it works</p>
            <h2 className="text-[30px] font-bold text-white/78 tracking-tight">Three steps to know yourself.</h2>
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-3 gap-8 relative">
          <div className="absolute top-[28px] left-[17%] right-[17%] h-px bg-gradient-to-r from-violet-500/25 via-cyan-500/20 to-teal-500/25 hidden md:block" />
          {STEPS.map((step, i) => (
            <ScrollReveal key={step.num} delay={i * 0.13} direction="up">
              <div className="flex flex-col items-center text-center">
                <div
                  className="relative w-14 h-14 rounded-2xl flex items-center justify-center mb-5 z-10"
                  style={{ background: `radial-gradient(circle, ${step.color.replace('0.7', '0.13')} 0%, transparent 70%)`, border: `1px solid ${step.color.replace('0.7', '0.28')}` }}
                >
                  <motion.div
                    className="absolute inset-0 rounded-2xl"
                    animate={{ opacity: [0.4, 0.95, 0.4] }}
                    transition={{ duration: 3 + i * 0.5, repeat: Infinity, delay: i * 0.8 }}
                    style={{ background: `radial-gradient(circle, ${step.color.replace('0.7', '0.2')} 0%, transparent 70%)` }}
                  />
                  <span className="text-[13px] font-bold font-mono relative z-10" style={{ color: step.color }}>{step.num}</span>
                </div>
                <h3 className="text-[15px] font-semibold text-white/72 mb-2">{step.title}</h3>
                <p className="text-[12px] text-white/28 leading-relaxed">{step.desc}</p>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* ── Features ───────────────────────────────────────────────────────── */}
      <section className="relative z-10 px-8 pb-20 max-w-[1100px] mx-auto w-full">
        <ScrollReveal>
          <div className="text-center mb-12">
            <p className="text-[10px] font-bold uppercase tracking-[0.20em] text-white/16 mb-2">Everything included</p>
            <h2 className="text-[30px] font-bold text-white/75 tracking-tight">Built to help you grow.</h2>
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-3 gap-4">
          {FEATURES.map(({ icon: Icon, color, glow, label, desc, tag, pro }, i) => (
            <ScrollReveal key={label} delay={i * 0.07} direction="up">
              <TiltCard className="h-full">
                <motion.div
                  whileHover={{ y: -5 }}
                  transition={{ duration: 0.22 }}
                  className="relative group rounded-2xl p-5 overflow-hidden h-full"
                  style={{ background: 'rgba(255,255,255,0.022)', border: `1px solid ${pro ? 'rgba(139,92,246,0.12)' : 'rgba(255,255,255,0.055)'}` }}
                >
                  {/* Hover glow */}
                  <div
                    className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity duration-400"
                    style={{ background: `radial-gradient(circle at 30% 30%, ${glow} 0%, transparent 65%)` }}
                  />
                  <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/[0.07] to-transparent" />

                  {/* Icon */}
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center mb-4 relative z-10"
                    style={{ background: glow, border: `1px solid ${color}30` }}
                  >
                    <Icon size={18} style={{ color }} />
                  </div>

                  <div className="relative z-10">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-[14px] font-semibold text-white/75">{label}</h3>
                      <span
                        className="text-[9px] font-bold px-2 py-0.5 rounded-full"
                        style={pro
                          ? { background: 'rgba(139,92,246,0.15)', color: '#a78bfa', border: '1px solid rgba(139,92,246,0.2)' }
                          : { background: 'rgba(255,255,255,0.05)', color: 'rgba(255,255,255,0.35)' }
                        }
                      >
                        {tag}
                      </span>
                    </div>
                    <p className="text-[12px] text-white/28 leading-relaxed">{desc}</p>
                  </div>
                </motion.div>
              </TiltCard>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* ── Testimonials ───────────────────────────────────────────────────── */}
      <section className="relative z-10 px-8 py-16 max-w-[1000px] mx-auto w-full">
        <ScrollReveal>
          <div className="text-center mb-12">
            <p className="text-[10px] font-bold uppercase tracking-[0.20em] text-white/16 mb-2">Early feedback</p>
            <h2 className="text-[30px] font-bold text-white/75 tracking-tight">What testers say.</h2>
          </div>
        </ScrollReveal>
        <div className="grid grid-cols-3 gap-5">
          {TESTIMONIALS.map((t, i) => (
            <ScrollReveal key={i} delay={i * 0.1} direction="up">
              <motion.div
                whileHover={{ y: -4, borderColor: 'rgba(255,255,255,0.10)' }}
                className="relative rounded-2xl p-5 h-full flex flex-col transition-colors duration-200"
                style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)' }}
              >
                <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-violet-400/15 to-transparent" />
                <div className="flex gap-0.5 mb-3">
                  {Array.from({ length: t.stars }).map((_, s) => (
                    <motion.div key={s} initial={{ opacity: 0, scale: 0 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ delay: s * 0.06, duration: 0.3, type: 'spring' }}>
                      <Star size={10} className="text-amber-400/70 fill-amber-400/70" />
                    </motion.div>
                  ))}
                </div>
                <Quote size={13} className="text-violet-400/22 mb-3 flex-shrink-0" />
                <p className="text-[12px] text-white/40 leading-relaxed flex-1 mb-4 italic">"{t.text}"</p>
                <span className="text-[10px] text-white/20">{t.author}</span>
              </motion.div>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* ── Privacy banner ─────────────────────────────────────────────────── */}
      <section className="relative z-10 px-8 py-12 max-w-[1000px] mx-auto w-full">
        <ScrollReveal>
          <div
            className="relative rounded-2xl p-10 overflow-hidden text-center"
            style={{ background: 'linear-gradient(135deg, rgba(139,92,246,0.07) 0%, rgba(56,189,248,0.04) 100%)', border: '1px solid rgba(139,92,246,0.14)' }}
          >
            <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(ellipse at 50% -15%, rgba(139,92,246,0.15) 0%, transparent 55%)' }} />
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-violet-400/28 to-transparent" />
            <motion.div animate={{ rotate: [0, 5, -5, 0] }} transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}>
              <Lock size={22} className="text-violet-400/55 mx-auto mb-5" />
            </motion.div>
            <h2 className="text-[22px] font-bold text-white/82 mb-3 tracking-tight">Your memories stay on your device.</h2>
            <p className="text-[13px] text-white/28 max-w-[440px] mx-auto leading-relaxed">
              Memories stored locally in SQLite. Insights powered by NVIDIA — only anonymized inference requests are sent, never your raw data. Your twin belongs to you — forever.
            </p>
            <div className="flex items-center justify-center gap-10 mt-8">
              {[
                { label: 'Local SQLite',    sub: 'encrypted on disk'   },
                { label: 'Zero telemetry',  sub: 'no tracking ever'    },
                { label: 'Open format',     sub: 'export anytime'      },
              ].map(({ label, sub }, i) => (
                <ScrollReveal key={label} delay={i * 0.08}>
                  <div className="text-center">
                    <p className="text-[12px] font-semibold text-white/55">{label}</p>
                    <p className="text-[10px] text-white/22 mt-0.5">{sub}</p>
                  </div>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* ── Bottom CTA ─────────────────────────────────────────────────────── */}
      <section className="relative z-10 px-8 pb-20 max-w-[1100px] mx-auto w-full">
        <ScrollReveal>
          <div
            className="relative rounded-2xl p-12 overflow-hidden text-center"
            style={{ background: 'linear-gradient(135deg, rgba(109,40,217,0.14) 0%, rgba(56,189,248,0.07) 100%)', border: '1px solid rgba(139,92,246,0.22)' }}
          >
            <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(ellipse at 50% -10%, rgba(139,92,246,0.18) 0%, transparent 55%)' }} />
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-violet-400/35 to-transparent" />
            <motion.div animate={{ scale: [1, 1.15, 1], opacity: [0.6, 1, 0.6] }} transition={{ duration: 3, repeat: Infinity }}>
              <Sparkles size={24} className="text-violet-400/65 mx-auto mb-6" />
            </motion.div>
            <h2 className="text-[28px] font-bold text-white/85 mb-3 tracking-tight">Ready to meet your twin?</h2>
            <p className="text-[14px] text-white/30 mb-9 max-w-[360px] mx-auto">
              {CLERK_ENABLED
                ? 'Sign in with Google, GitHub or email. Your data stays private and syncs across devices.'
                : 'Start with 30 free memories. No account needed. Your data stays private.'}
            </p>
            <div className="flex items-center justify-center gap-3">
              <motion.button
                onClick={() => navigate('/dashboard')}
                whileHover={{ scale: 1.05, y: -1.5 }}
                whileTap={{ scale: 0.96 }}
                className="group relative px-9 py-3.5 rounded-xl text-[15px] font-bold text-white overflow-hidden"
                style={{ background: 'linear-gradient(135deg, rgba(109,40,217,0.95) 0%, rgba(139,92,246,1) 100%)', boxShadow: '0 0 32px rgba(139,92,246,0.3)' }}
              >
                <motion.div
                  className="absolute inset-0 opacity-0 group-hover:opacity-100 pointer-events-none"
                  style={{ background: 'linear-gradient(105deg, transparent 25%, rgba(255,255,255,0.16) 50%, transparent 75%)' }}
                />
                <span className="relative z-10">{CLERK_ENABLED ? 'Get Started — Sign In' : 'Get Started Free'}</span>
              </motion.button>
              <motion.button
                onClick={() => navigate('/pricing')}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                className="px-9 py-3.5 rounded-xl text-[14px] font-medium text-white/40 hover:text-white/68 transition-colors"
                style={{ border: '1px solid rgba(255,255,255,0.08)' }}
              >
                See Pro plans →
              </motion.button>
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* ── Footer ─────────────────────────────────────────────────────────── */}
      <motion.footer
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true }}
        className="relative z-10 border-t border-white/[0.04] px-8 py-6 flex items-center justify-between text-[11px] text-white/16"
      >
        <span>TwinMind v1.0.0 · Personal intelligence engine</span>
        <span>Your memories stay local. Powered by NVIDIA.</span>
      </motion.footer>
    </div>
  )
}
