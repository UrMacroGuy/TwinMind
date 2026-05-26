import { useRef, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

const env = (import.meta as unknown as { env: Record<string, string> }).env
const CLERK_ENABLED = Boolean(env?.VITE_CLERK_PUBLISHABLE_KEY)

import {
  motion,
  useScroll,
  useTransform,
  useSpring,
  useInView,
  useMotionValue,
  AnimatePresence,
} from 'framer-motion'
import {
  Brain, Zap, Eye, Shield, ArrowRight, Sparkles,
  ChevronRight, Lock, Layers, Network, Clock,
  AlertTriangle, TrendingUp, Database, Monitor,
  Mail, CheckCircle2, Star, Quote,
  type LucideIcon,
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
    'rgba(139,92,246,',
    'rgba(56,189,248,',
    'rgba(167,139,250,',
    'rgba(99,102,241,',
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

    particles.current = Array.from({ length: 60 }, () => ({
      x:       Math.random() * window.innerWidth,
      y:       Math.random() * window.innerHeight,
      vx:      (Math.random() - 0.5) * 0.2,
      vy:      (Math.random() - 0.5) * 0.2,
      size:    Math.random() * 1.4 + 0.3,
      opacity: Math.random() * 0.3 + 0.05,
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
      style={{ opacity: 0.6 }}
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

// ── Animated headline ─────────────────────────────────────────────────────────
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

// ── Hero orb ─────────────────────────────────────────────────────────────────
function HeroOrb() {
  return (
    <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden">
      <motion.div
        className="absolute w-[700px] h-[700px] rounded-full"
        style={{ background: 'radial-gradient(circle, rgba(139,92,246,0.10) 0%, rgba(56,189,248,0.05) 45%, transparent 70%)' }}
        animate={{ scale: [1, 1.07, 1], opacity: [0.7, 1, 0.7] }}
        transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="absolute w-[340px] h-[340px] rounded-full"
        style={{ border: '1px solid rgba(139,92,246,0.14)', background: 'radial-gradient(circle, rgba(139,92,246,0.06) 0%, transparent 60%)' }}
        animate={{ scale: [1, 1.10, 1], opacity: [0.5, 0.9, 0.5] }}
        transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
      />
      <motion.div
        className="absolute w-[520px] h-[520px] rounded-full"
        style={{ border: '1px dashed rgba(167,139,250,0.09)' }}
        animate={{ rotate: 360 }}
        transition={{ duration: 40, repeat: Infinity, ease: 'linear' }}
      />
      <motion.div
        className="absolute w-[620px] h-[620px] rounded-full"
        style={{ border: '1px dashed rgba(56,189,248,0.05)' }}
        animate={{ rotate: -360 }}
        transition={{ duration: 60, repeat: Infinity, ease: 'linear' }}
      />
    </div>
  )
}

// ── 3-D tilt card ─────────────────────────────────────────────────────────────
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
    rotX.set(-cy * 8)
    rotY.set(cx * 8)
  }
  const handleMouseLeave = () => { rotX.set(0); rotY.set(0) }

  return (
    <motion.div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ rotateX: rotX, rotateY: rotY, transformStyle: 'preserve-3d', perspective: 900 }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

// ── Count-up ──────────────────────────────────────────────────────────────────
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

// ── Blind Spot Card ───────────────────────────────────────────────────────────
interface BlindSpotDatum {
  Icon: LucideIcon
  category: string
  insight: string
  evidence: string
  confidence: number
  color: string
  glow: string
}

function BlindSpotCard({ data, delay }: { data: BlindSpotDatum; delay: number }) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: '-40px 0px' })

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 50, filter: 'blur(12px)' }}
      animate={inView ? { opacity: 1, y: 0, filter: 'blur(0px)' } : {}}
      transition={{ duration: 0.75, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      <TiltCard>
        <motion.div
          className="relative rounded-2xl p-6 overflow-hidden h-full"
          style={{
            background: 'rgba(8,8,12,0.82)',
            border: `1px solid ${data.color}22`,
            backdropFilter: 'blur(24px)',
          }}
          whileHover={{ y: -5, borderColor: `${data.color}45` }}
          transition={{ duration: 0.22 }}
        >
          {/* Top edge glow */}
          <div
            className="absolute top-0 left-0 right-0 h-px pointer-events-none"
            style={{ background: `linear-gradient(90deg, transparent 0%, ${data.color}55 50%, transparent 100%)` }}
          />
          {/* Radial corner glow */}
          <div
            className="absolute top-0 left-0 w-40 h-40 pointer-events-none"
            style={{ background: `radial-gradient(circle at 0% 0%, ${data.glow} 0%, transparent 65%)` }}
          />

          {/* Header */}
          <div className="flex items-center justify-between mb-5 relative z-10">
            <div className="flex items-center gap-2">
              <div
                className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
                style={{ background: `${data.color}16`, border: `1px solid ${data.color}28` }}
              >
                <data.Icon size={13} style={{ color: data.color }} />
              </div>
              <span
                className="text-[9px] font-bold tracking-[0.18em] uppercase"
                style={{ color: `${data.color}80` }}
              >
                {data.category}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <motion.div
                className="w-1.5 h-1.5 rounded-full"
                style={{ background: data.color }}
                animate={{ opacity: [1, 0.3, 1], scale: [1, 1.4, 1] }}
                transition={{ duration: 2.2, repeat: Infinity }}
              />
              <span className="text-[9px] font-mono" style={{ color: `${data.color}60` }}>
                {data.confidence}% confidence
              </span>
            </div>
          </div>

          {/* Insight */}
          <p className="text-[15px] font-semibold text-white/80 leading-[1.55] mb-5 relative z-10">
            &ldquo;{data.insight}&rdquo;
          </p>

          {/* Evidence + bar */}
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] text-white/22">{data.evidence}</span>
              <span className="text-[10px] font-mono text-white/22">{data.confidence}%</span>
            </div>
            <div className="h-[2px] rounded-full bg-white/[0.04] overflow-hidden">
              <motion.div
                className="h-full rounded-full"
                initial={{ width: 0 }}
                animate={inView ? { width: `${data.confidence}%` } : { width: 0 }}
                transition={{ duration: 1.3, delay: delay + 0.45, ease: [0.16, 1, 0.3, 1] }}
                style={{ background: `linear-gradient(90deg, ${data.color}70 0%, ${data.color} 100%)` }}
              />
            </div>
          </div>
        </motion.div>
      </TiltCard>
    </motion.div>
  )
}

// ── Knowledge Graph Preview ───────────────────────────────────────────────────
function KnowledgeGraphPreview() {
  const NODES = [
    { id: 'creative', label: 'Creative Projects', x: 22, y: 28, color: '#a78bfa' },
    { id: 'routine',  label: 'Morning Routine',   x: 68, y: 18, color: '#22d3ee' },
    { id: 'risk',     label: 'Risk Aversion',     x: 82, y: 62, color: '#fbbf24' },
    { id: 'goals',    label: 'Stated Goals',      x: 48, y: 72, color: '#a78bfa' },
    { id: 'stress',   label: 'Work Stress',       x: 14, y: 68, color: '#f87171' },
    { id: 'social',   label: 'Relationships',     x: 52, y: 42, color: '#34d399' },
    { id: 'focus',    label: 'Deep Work',         x: 36, y: 52, color: '#38bdf8' },
  ]
  const EDGES = [
    ['creative', 'stress'], ['creative', 'goals'], ['routine', 'social'],
    ['risk', 'goals'], ['stress', 'social'], ['goals', 'routine'],
    ['focus', 'creative'], ['focus', 'routine'],
  ]

  const inViewRef = useRef(null)
  const inView = useInView(inViewRef, { once: true })

  return (
    <div
      ref={inViewRef}
      className="relative w-full rounded-2xl overflow-hidden"
      style={{
        height: 320,
        background: 'rgba(255,255,255,0.012)',
        border: '1px solid rgba(255,255,255,0.05)',
      }}
    >
      {/* Grid */}
      <div
        className="absolute inset-0 opacity-[0.025]"
        style={{
          backgroundImage: 'linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />

      {/* SVG edges */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none" preserveAspectRatio="none">
        {EDGES.map(([fromId, toId], i) => {
          const from = NODES.find(n => n.id === fromId)!
          const to   = NODES.find(n => n.id === toId)!
          return (
            <motion.line
              key={i}
              x1={`${from.x}%`} y1={`${from.y}%`}
              x2={`${to.x}%`}   y2={`${to.y}%`}
              stroke="rgba(255,255,255,0.055)"
              strokeWidth="1"
              strokeDasharray="4 7"
              initial={{ opacity: 0 }}
              animate={inView ? { opacity: 1 } : { opacity: 0 }}
              transition={{ duration: 0.8, delay: 0.4 + i * 0.1 }}
            />
          )
        })}
      </svg>

      {/* Nodes */}
      {NODES.map((node, i) => (
        <motion.div
          key={node.id}
          className="absolute flex flex-col items-center"
          style={{ left: `${node.x}%`, top: `${node.y}%`, transform: 'translate(-50%, -50%)' }}
          initial={{ opacity: 0, scale: 0 }}
          animate={inView ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0 }}
          transition={{ delay: 0.2 + i * 0.12, type: 'spring', stiffness: 220, damping: 18 }}
        >
          <motion.div
            className="w-3 h-3 rounded-full mb-1.5"
            style={{ background: node.color, boxShadow: `0 0 14px ${node.color}55` }}
            animate={{ scale: [1, 1.25, 1], opacity: [0.75, 1, 0.75] }}
            transition={{ duration: 3 + i * 0.5, repeat: Infinity, ease: 'easeInOut', delay: i * 0.35 }}
          />
          <span className="text-[9px] text-white/30 whitespace-nowrap tracking-wide">{node.label}</span>
        </motion.div>
      ))}

      {/* Center label */}
      <div className="absolute bottom-4 right-5 text-[9px] text-white/15 tracking-wide">
        Knowledge Graph · Live
      </div>
    </div>
  )
}

// ── Waitlist form ─────────────────────────────────────────────────────────────
type WaitlistState = 'idle' | 'submitting' | 'success'

function WaitlistForm() {
  const [email, setEmail] = useState('')
  const [state, setState] = useState<WaitlistState>('idle')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = email.trim()
    if (!trimmed || state !== 'idle') return
    setState('submitting')

    const existing: Array<{ email: string; date: string }> = JSON.parse(
      localStorage.getItem('orivane_waitlist') ?? '[]'
    )
    localStorage.setItem(
      'orivane_waitlist',
      JSON.stringify([...existing, { email: trimmed, date: new Date().toISOString() }])
    )

    await new Promise(r => setTimeout(r, 1100))
    setState('success')
  }

  return (
    <AnimatePresence mode="wait">
      {state === 'success' ? (
        <motion.div
          key="success"
          initial={{ opacity: 0, scale: 0.92, filter: 'blur(6px)' }}
          animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
          className="flex flex-col items-center gap-3"
        >
          <motion.div
            className="w-12 h-12 rounded-full flex items-center justify-center"
            style={{ background: 'rgba(52,211,153,0.12)', border: '1px solid rgba(52,211,153,0.25)' }}
            animate={{ scale: [1, 1.12, 1] }}
            transition={{ duration: 2.5, repeat: Infinity }}
          >
            <CheckCircle2 size={22} className="text-emerald-400" />
          </motion.div>
          <p className="text-[15px] font-semibold text-white/80 tracking-tight">You&apos;re on the list.</p>
          <p className="text-[12px] text-white/30 text-center max-w-[260px]">
            We&apos;ll reach out when Orivane Pro opens. Something worth waiting for.
          </p>
        </motion.div>
      ) : (
        <motion.form
          key="form"
          onSubmit={handleSubmit}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-col sm:flex-row items-center gap-3 w-full max-w-md mx-auto"
        >
          <div
            className="relative flex-1 w-full"
          >
            <Mail size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/25 pointer-events-none" />
            <input
              type="email"
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="your@email.com"
              className="w-full pl-10 pr-4 py-3 rounded-xl text-[13px] text-white/75 placeholder-white/20 outline-none transition-all"
              style={{
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.09)',
              }}
              onFocus={e => (e.currentTarget.style.borderColor = 'rgba(139,92,246,0.4)')}
              onBlur={e => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.09)')}
            />
          </div>
          <motion.button
            type="submit"
            disabled={state === 'submitting'}
            whileHover={{ scale: 1.04, y: -1 }}
            whileTap={{ scale: 0.96 }}
            className="flex-shrink-0 px-6 py-3 rounded-xl text-[13px] font-semibold text-white disabled:opacity-60"
            style={{
              background: 'linear-gradient(135deg, rgba(109,40,217,0.95) 0%, rgba(139,92,246,1) 100%)',
              boxShadow: '0 0 28px rgba(139,92,246,0.3)',
              minWidth: 140,
            }}
          >
            {state === 'submitting' ? (
              <motion.span
                animate={{ opacity: [1, 0.5, 1] }}
                transition={{ duration: 0.9, repeat: Infinity }}
              >
                Joining…
              </motion.span>
            ) : (
              'Join Waitlist'
            )}
          </motion.button>
        </motion.form>
      )}
    </AnimatePresence>
  )
}

// ── Data ──────────────────────────────────────────────────────────────────────
const BLIND_SPOTS: BlindSpotDatum[] = [
  {
    Icon:       Eye,
    category:   'Creative Pattern',
    insight:    'You consistently abandon creative projects after criticism.',
    evidence:   '14 memories · 8-month span',
    confidence: 94,
    color:      '#a78bfa',
    glow:       'rgba(139,92,246,0.16)',
  },
  {
    Icon:       TrendingUp,
    category:   'Wellbeing Correlation',
    insight:    'Your happiest periods correlate with stable morning routines.',
    evidence:   '31 memories · 14-month span',
    confidence: 88,
    color:      '#22d3ee',
    glow:       'rgba(34,211,238,0.14)',
  },
  {
    Icon:       AlertTriangle,
    category:   'Behavioral Conflict',
    insight:    'Your actions repeatedly conflict with your stated priorities.',
    evidence:   '22 memories · 11-month span',
    confidence: 91,
    color:      '#fbbf24',
    glow:       'rgba(251,191,36,0.14)',
  },
]

const STEPS = [
  {
    num:   '01',
    title: 'Reflect',
    desc:  'Log thoughts, decisions, goals — anything you\'d write in a journal. Each entry takes 30 seconds.',
    color: 'rgba(139,92,246,0.8)',
  },
  {
    num:   '02',
    title: 'Orivane learns',
    desc:  'NVIDIA analyzes your entries for recurring themes, motivations, and behavioral signals — all on your device.',
    color: 'rgba(56,189,248,0.8)',
  },
  {
    num:   '03',
    title: 'Patterns emerge',
    desc:  'Your model surfaces blind spots, predicts decisions, and maps the invisible forces shaping your behavior.',
    color: 'rgba(45,212,191,0.8)',
  },
]

const FEATURES = [
  { icon: Brain,    color: '#a78bfa', glow: 'rgba(139,92,246,0.16)', label: 'Pattern Learning',    desc: 'Discovers recurring themes, motivations, and behavioral loops across your entire memory history.',       pro: false },
  { icon: Zap,      color: '#22d3ee', glow: 'rgba(34,211,238,0.14)', label: 'Future Self',          desc: 'Ask your future self anything. Responses grounded in your real psychology, not generic advice.',          pro: true  },
  { icon: Eye,      color: '#f87171', glow: 'rgba(248,113,113,0.14)', label: 'Blind Spot Detection', desc: 'Surfaces self-contradictions, repeated mistakes, and ignored signals from inside your own writing.',       pro: true  },
  { icon: Network,  color: '#fbbf24', glow: 'rgba(251,191,36,0.14)',  label: 'Mind Map',            desc: 'Visualize how projects, goals, reflections, and personality traits interconnect and influence each other.', pro: true  },
  { icon: Clock,    color: '#2dd4bf', glow: 'rgba(45,212,191,0.14)', label: 'Reflections',         desc: 'A searchable, filterable timeline of everything you\'ve recorded — with importance weighting built in.',   pro: false },
  { icon: Layers,   color: '#fb923c', glow: 'rgba(251,146,60,0.14)', label: 'Projects',            desc: 'Track long-running projects with goals, notes, and automatic intelligence-powered progress insights.',    pro: false },
]

const TESTIMONIALS = [
  { text: 'It found a pattern I\'d had for years — I always start projects with a burst then abandon them before 60%. Seeing it written out finally made me fix it.', author: 'Early tester, product designer', stars: 5 },
  { text: 'I asked my future self whether I should quit my job. The simulation pulled from 40 of my entries and nailed exactly how I\'d rationalize it.', author: 'Early tester, indie developer', stars: 5 },
  { text: 'The fact that my memories stay on my device is the only reason I gave it a real try. Turns out the insights are genuinely useful.', author: 'Early tester, privacy researcher', stars: 5 },
]

const STATS = [
  { value: 100, suffix: '+', label: 'Early users'       },
  { value: 30,  suffix: 's', label: 'Per memory'        },
  { value: 100, suffix: '%', label: 'Data stays local'  },
]

// ── Main ──────────────────────────────────────────────────────────────────────
export default function Landing() {
  const navigate     = useNavigate()
  const isPro        = useLicenseStore(s => s.isPro)
  const containerRef = useRef<HTMLDivElement>(null)
  const waitlistRef  = useRef<HTMLDivElement>(null)
  const { scrollY }  = useScroll({ container: containerRef })
  const heroY        = useTransform(scrollY, [0, 400], [0, -55])
  const heroOpacity  = useTransform(scrollY, [0, 280], [1, 0.25])

  useEffect(() => {
    if (isPro) navigate('/dashboard', { replace: true })
  }, [isPro, navigate])

  if (isPro) return null

  const scrollToWaitlist = () => {
    if (containerRef.current && waitlistRef.current) {
      containerRef.current.scrollTo({
        top: waitlistRef.current.offsetTop - 80,
        behavior: 'smooth',
      })
    }
  }

  return (
    <div
      ref={containerRef}
      className="h-full overflow-y-auto bg-[#050508] text-white relative"
      style={{ minHeight: '100%' }}
    >
      <ScrollProgressBar containerRef={containerRef} />
      <ParticleField />

      {/* Ambient orbs */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <motion.div
          className="absolute -top-96 -left-64 w-[900px] h-[900px] rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(139,92,246,0.07) 0%, transparent 60%)' }}
          animate={{ scale: [1, 1.1, 1], x: [0, 20, 0], y: [0, -14, 0] }}
          transition={{ duration: 32, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute top-1/2 -right-72 w-[700px] h-[700px] rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(56,189,248,0.05) 0%, transparent 60%)' }}
          animate={{ scale: [1, 1.14, 1], x: [0, -16, 0], y: [0, 24, 0] }}
          transition={{ duration: 38, repeat: Infinity, ease: 'easeInOut', delay: 10 }}
        />
        {/* Grid */}
        <div
          className="absolute inset-0 opacity-[0.016]"
          style={{
            backgroundImage: 'linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)',
            backgroundSize: '80px 80px',
          }}
        />
      </div>

      {/* ── Nav ────────────────────────────────────────────────────────────── */}
      <motion.nav
        initial={{ opacity: 0, y: -14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-20 flex items-center justify-between px-8 py-4 sticky top-0"
        style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', background: 'rgba(5,5,8,0.88)', backdropFilter: 'blur(24px)' }}
      >
        {/* Logo */}
        <div className="flex items-center gap-3">
          <motion.div
            className="relative w-8 h-8 rounded-xl flex items-center justify-center overflow-hidden"
            style={{ background: 'linear-gradient(135deg, rgba(139,92,246,0.28) 0%, rgba(56,189,248,0.12) 100%)', border: '1px solid rgba(139,92,246,0.32)' }}
            whileHover={{ scale: 1.08 }}
          >
            <motion.div
              className="absolute inset-0 rounded-xl"
              style={{ background: 'radial-gradient(circle at 30% 30%, rgba(167,139,250,0.55) 0%, transparent 70%)' }}
              animate={{ opacity: [0.4, 1, 0.4] }}
              transition={{ duration: 3.5, repeat: Infinity }}
            />
            <span
              className="relative z-10 text-sm font-bold"
              style={{ background: 'linear-gradient(135deg, #c4b5fd 0%, #7dd3fc 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}
            >
              O
            </span>
          </motion.div>
          <span className="text-[15px] font-semibold tracking-tight" style={{ color: 'rgba(255,255,255,0.72)' }}>
            Orivane
          </span>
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
            onClick={scrollToWaitlist}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            className="text-[13px] text-white/35 hover:text-white/62 transition-colors px-3 py-1.5"
          >
            Pro Waitlist
          </motion.button>
          <motion.button
            onClick={() => navigate('/dashboard')}
            whileHover={{ scale: 1.03, y: -0.5 }}
            whileTap={{ scale: 0.97 }}
            className="relative flex items-center gap-1.5 px-4 py-2 rounded-xl text-[13px] font-medium overflow-hidden"
            style={{
              color: 'rgba(255,255,255,0.82)',
              background: 'linear-gradient(135deg, rgba(139,92,246,0.22) 0%, rgba(56,189,248,0.14) 100%)',
              border: '1px solid rgba(139,92,246,0.32)',
              boxShadow: '0 0 20px rgba(139,92,246,0.10)',
            }}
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
          className="relative flex flex-col items-center justify-center text-center px-6 pt-28 pb-24"
        >
          {/* Eyebrow pill */}
          <motion.div
            initial={{ opacity: 0, scale: 0.84 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.45, delay: 0.08 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full mb-10"
            style={{ background: 'rgba(139,92,246,0.09)', border: '1px solid rgba(139,92,246,0.24)' }}
          >
            <motion.div
              className="w-1.5 h-1.5 rounded-full bg-violet-400"
              animate={{ opacity: [1, 0.35, 1], scale: [1, 1.3, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
            />
            <span className="text-[11px] text-violet-300/80 font-medium tracking-wide">
              Private · NVIDIA-powered · Local-first intelligence
            </span>
          </motion.div>

          {/* Headline */}
          <h1 className="text-[62px] sm:text-[74px] font-extrabold leading-[1.02] tracking-[-0.038em] mb-7 max-w-[820px]">
            <span className="text-white/88">
              <AnimatedHeadline text="Understand the patterns" delay={0.15} />
            </span>
            <br />
            <AnimatedHeadline text="shaping your life." delay={0.52} gradient />
          </h1>

          {/* Subheadline */}
          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.72, ease: [0.16, 1, 0.3, 1] }}
            className="text-[17px] text-white/30 leading-relaxed max-w-[520px] mb-12"
          >
            Orivane builds a living model of your psychology from your reflections,
            goals, decisions, and memories.
          </motion.p>

          {/* CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.88, ease: [0.16, 1, 0.3, 1] }}
            className="flex items-center gap-3 mb-14"
          >
            <motion.button
              onClick={() => navigate('/dashboard')}
              whileHover={{ scale: 1.05, y: -1.5 }}
              whileTap={{ scale: 0.96 }}
              className="group relative px-8 py-3.5 rounded-xl text-[14px] font-bold text-white overflow-hidden"
              style={{
                background: 'linear-gradient(135deg, rgba(109,40,217,0.95) 0%, rgba(139,92,246,1) 50%, rgba(56,189,248,0.8) 100%)',
                boxShadow: '0 0 44px rgba(139,92,246,0.35), 0 4px 24px rgba(0,0,0,0.5)',
              }}
            >
              <motion.div
                className="absolute inset-0 opacity-0 group-hover:opacity-100 pointer-events-none"
                style={{ background: 'linear-gradient(105deg, transparent 25%, rgba(255,255,255,0.18) 50%, transparent 75%)' }}
                initial={{ x: '-100%' }}
                whileHover={{ x: '100%' }}
                transition={{ duration: 0.45 }}
              />
              <span className="relative z-10 flex items-center gap-2">
                {CLERK_ENABLED ? 'Sign In Free' : 'Start Free'} <ArrowRight size={15} />
              </span>
            </motion.button>

            <motion.button
              onClick={scrollToWaitlist}
              whileHover={{ scale: 1.03, y: -0.5 }}
              whileTap={{ scale: 0.97 }}
              className="px-8 py-3.5 rounded-xl text-[14px] font-medium transition-all duration-200"
              style={{
                color: 'rgba(255,255,255,0.50)',
                border: '1px solid rgba(255,255,255,0.09)',
                background: 'rgba(255,255,255,0.02)',
              }}
            >
              Join Orivane Pro Waitlist
            </motion.button>
          </motion.div>

          {/* Trust strip */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.05, duration: 0.45 }}
            className="flex items-center gap-7 text-[11px] text-white/20"
          >
            {[
              { icon: Lock,     text: 'Local-first data'       },
              { icon: Shield,   text: 'Zero telemetry'         },
              { icon: Sparkles, text: 'NVIDIA intelligence'    },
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

      {/* ── Blind Spot Insights (hero feature) ─────────────────────────────── */}
      <section className="relative z-10 px-6 py-24 max-w-[1100px] mx-auto w-full">
        <ScrollReveal>
          <div className="text-center mb-4">
            <motion.div
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full mb-5"
              style={{ background: 'rgba(248,113,113,0.08)', border: '1px solid rgba(248,113,113,0.18)' }}
            >
              <Eye size={10} className="text-red-400/70" />
              <span className="text-[9px] font-bold tracking-[0.18em] uppercase text-red-400/60">Blind Spot Detection</span>
            </motion.div>
            <h2 className="text-[36px] font-bold text-white/85 tracking-tight mb-3">
              See what you&apos;ve been missing.
            </h2>
            <p className="text-[14px] text-white/28 max-w-[480px] mx-auto leading-relaxed">
              Orivane reads the invisible patterns in your writing that you can&apos;t see from the inside — because you&apos;re living them.
            </p>
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-12">
          {BLIND_SPOTS.map((data, i) => (
            <BlindSpotCard key={i} data={data} delay={0.1 + i * 0.15} />
          ))}
        </div>

        <ScrollReveal delay={0.5}>
          <p className="text-center text-[11px] text-white/18 mt-8">
            These insights emerge from your actual memories and writing patterns — not templates or guesses.
          </p>
        </ScrollReveal>
      </section>

      {/* ── Stats strip ────────────────────────────────────────────────────── */}
      <section className="relative z-10 px-8 py-10 max-w-[900px] mx-auto">
        <div className="grid grid-cols-3 gap-5">
          {STATS.map(({ value, suffix, label }, i) => (
            <ScrollReveal key={label} delay={i * 0.1}>
              <div
                className="text-center rounded-2xl py-7 px-4 relative overflow-hidden"
                style={{ background: 'rgba(255,255,255,0.016)', border: '1px solid rgba(255,255,255,0.045)' }}
              >
                <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(circle at 50% -10%, rgba(139,92,246,0.07) 0%, transparent 60%)' }} />
                <div className="text-[38px] font-extrabold text-white/82 font-mono tabular-nums leading-none mb-1">
                  <CountUp to={value} suffix={suffix} />
                </div>
                <div className="text-[12px] text-white/28">{label}</div>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* ── How Orivane understands you ─────────────────────────────────────── */}
      <section className="relative z-10 px-8 py-20 max-w-[1000px] mx-auto w-full">
        <ScrollReveal>
          <div className="text-center mb-16">
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-white/16 mb-3">How it works</p>
            <h2 className="text-[30px] font-bold text-white/78 tracking-tight">From memories to intelligence.</h2>
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-3 gap-8 relative">
          <div className="absolute top-[28px] left-[17%] right-[17%] h-px bg-gradient-to-r from-violet-500/25 via-cyan-500/20 to-teal-500/25 hidden md:block" />
          {STEPS.map((step, i) => (
            <ScrollReveal key={step.num} delay={i * 0.13} direction="up">
              <div className="flex flex-col items-center text-center">
                <div
                  className="relative w-14 h-14 rounded-2xl flex items-center justify-center mb-5 z-10"
                  style={{
                    background: `radial-gradient(circle, ${step.color.replace('0.8', '0.10')} 0%, transparent 70%)`,
                    border: `1px solid ${step.color.replace('0.8', '0.25')}`,
                  }}
                >
                  <motion.div
                    className="absolute inset-0 rounded-2xl"
                    animate={{ opacity: [0.4, 0.9, 0.4] }}
                    transition={{ duration: 3 + i * 0.5, repeat: Infinity, delay: i * 0.8 }}
                    style={{ background: `radial-gradient(circle, ${step.color.replace('0.8', '0.18')} 0%, transparent 70%)` }}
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

      {/* ── Knowledge Graph Preview ─────────────────────────────────────────── */}
      <section className="relative z-10 px-8 py-20 max-w-[1000px] mx-auto w-full">
        <ScrollReveal>
          <div className="text-center mb-10">
            <div
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full mb-5"
              style={{ background: 'rgba(251,191,36,0.08)', border: '1px solid rgba(251,191,36,0.18)' }}
            >
              <Network size={10} className="text-amber-400/70" />
              <span className="text-[9px] font-bold tracking-[0.18em] uppercase text-amber-400/60">Knowledge Graph</span>
            </div>
            <h2 className="text-[30px] font-bold text-white/80 tracking-tight mb-3">
              Your mind, mapped in real time.
            </h2>
            <p className="text-[13px] text-white/28 max-w-[460px] mx-auto leading-relaxed">
              Watch your projects, goals, memories, and behavioral patterns interconnect — revealing the hidden architecture of how you think.
            </p>
          </div>
        </ScrollReveal>

        <ScrollReveal delay={0.2}>
          <KnowledgeGraphPreview />
        </ScrollReveal>

        <ScrollReveal delay={0.35}>
          <div className="flex items-center justify-center gap-8 mt-7">
            {[
              { color: '#a78bfa', label: 'Patterns'  },
              { color: '#22d3ee', label: 'Memories'  },
              { color: '#fbbf24', label: 'Traits'    },
              { color: '#34d399', label: 'Goals'     },
            ].map(({ color, label }) => (
              <div key={label} className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full" style={{ background: color, boxShadow: `0 0 6px ${color}55` }} />
                <span className="text-[10px] text-white/28">{label}</span>
              </div>
            ))}
          </div>
        </ScrollReveal>
      </section>

      {/* ── Features ───────────────────────────────────────────────────────── */}
      <section className="relative z-10 px-8 pb-16 max-w-[1100px] mx-auto w-full">
        <ScrollReveal>
          <div className="text-center mb-12">
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-white/16 mb-2">Everything included</p>
            <h2 className="text-[30px] font-bold text-white/75 tracking-tight">Built to understand you completely.</h2>
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {FEATURES.map(({ icon: Icon, color, glow, label, desc, pro }, i) => (
            <ScrollReveal key={label} delay={i * 0.07} direction="up">
              <TiltCard className="h-full">
                <motion.div
                  whileHover={{ y: -5 }}
                  transition={{ duration: 0.22 }}
                  className="relative group rounded-2xl p-5 overflow-hidden h-full"
                  style={{ background: 'rgba(255,255,255,0.020)', border: `1px solid ${pro ? 'rgba(139,92,246,0.10)' : 'rgba(255,255,255,0.050)'}` }}
                >
                  <div
                    className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity duration-300"
                    style={{ background: `radial-gradient(circle at 30% 30%, ${glow} 0%, transparent 65%)` }}
                  />
                  <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/[0.06] to-transparent" />

                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center mb-4 relative z-10"
                    style={{ background: glow, border: `1px solid ${color}28` }}
                  >
                    <Icon size={18} style={{ color }} />
                  </div>

                  <div className="relative z-10">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-[14px] font-semibold text-white/75">{label}</h3>
                      <span
                        className="text-[9px] font-bold px-2 py-0.5 rounded-full"
                        style={pro
                          ? { background: 'rgba(139,92,246,0.14)', color: '#a78bfa', border: '1px solid rgba(139,92,246,0.20)' }
                          : { background: 'rgba(255,255,255,0.05)', color: 'rgba(255,255,255,0.30)' }
                        }
                      >
                        {pro ? 'Pro' : 'Free'}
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

      {/* ── Privacy & Local-First ───────────────────────────────────────────── */}
      <section className="relative z-10 px-8 py-16 max-w-[1000px] mx-auto w-full">
        <ScrollReveal>
          <div
            className="relative rounded-2xl p-12 overflow-hidden text-center"
            style={{ background: 'linear-gradient(135deg, rgba(139,92,246,0.06) 0%, rgba(56,189,248,0.03) 100%)', border: '1px solid rgba(139,92,246,0.12)' }}
          >
            <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(ellipse at 50% -15%, rgba(139,92,246,0.14) 0%, transparent 55%)' }} />
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-violet-400/26 to-transparent" />

            <motion.div animate={{ rotate: [0, 4, -4, 0] }} transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}>
              <Lock size={22} className="text-violet-400/55 mx-auto mb-5" />
            </motion.div>

            <h2 className="text-[26px] font-bold text-white/85 mb-3 tracking-tight">
              Your mind should belong to you.
            </h2>
            <p className="text-[13px] text-white/28 max-w-[460px] mx-auto leading-relaxed mb-10">
              Memories stored locally in SQLite — never uploaded, never sold. Insights powered by NVIDIA with only anonymous inference calls. Export your data anytime in open formats.
            </p>

            <div className="flex items-center justify-center gap-10">
              {[
                { icon: Database, label: 'Local SQLite',   sub: 'encrypted on device'  },
                { icon: Shield,   label: 'Zero telemetry', sub: 'no tracking ever'      },
                { icon: Layers,   label: 'Open format',    sub: 'export anytime, forever' },
              ].map(({ icon: Icon, label, sub }, i) => (
                <ScrollReveal key={label} delay={i * 0.08}>
                  <div className="text-center flex flex-col items-center gap-1.5">
                    <Icon size={14} className="text-white/20 mb-1" />
                    <p className="text-[12px] font-semibold text-white/50">{label}</p>
                    <p className="text-[10px] text-white/20">{sub}</p>
                  </div>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* ── Longitudinal Intelligence ───────────────────────────────────────── */}
      <section className="relative z-10 px-8 py-20 max-w-[1000px] mx-auto w-full">
        <ScrollReveal>
          <div className="text-center mb-12">
            <div
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full mb-5"
              style={{ background: 'rgba(56,189,248,0.08)', border: '1px solid rgba(56,189,248,0.18)' }}
            >
              <Clock size={10} className="text-cyan-400/70" />
              <span className="text-[9px] font-bold tracking-[0.18em] uppercase text-cyan-400/60">Long-term intelligence</span>
            </div>
            <h2 className="text-[30px] font-bold text-white/80 tracking-tight mb-3">
              Intelligence that grows with you.
            </h2>
            <p className="text-[13px] text-white/28 max-w-[460px] mx-auto leading-relaxed">
              Unlike other AI tools that forget you with every session, Orivane builds a permanent model of your psychology — one that deepens every time you reflect.
            </p>
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-3 gap-5 mt-10">
          {[
            {
              period:   'Week 1',
              desc:     'Surface-level patterns. Early themes. First glimpse of recurring decisions.',
              opacity:  0.45,
              nodes:    3,
              color:    'rgba(139,92,246,0.6)',
            },
            {
              period:   'Month 1',
              desc:     'Behavioral loops confirmed. Blind spots emerge. Correlations between mood and habit.',
              opacity:  0.68,
              nodes:    7,
              color:    'rgba(56,189,248,0.7)',
            },
            {
              period:   'Month 6+',
              desc:     'Deep psychological model. Predictive accuracy. Longitudinal insight across life chapters.',
              opacity:  0.95,
              nodes:    14,
              color:    'rgba(45,212,191,0.8)',
            },
          ].map(({ period, desc, opacity, nodes, color }, i) => (
            <ScrollReveal key={period} delay={i * 0.12} direction="up">
              <div
                className="relative rounded-2xl p-5 overflow-hidden"
                style={{ background: 'rgba(255,255,255,0.015)', border: '1px solid rgba(255,255,255,0.042)', opacity }}
              >
                <div className="absolute top-0 left-0 right-0 h-px" style={{ background: `linear-gradient(90deg, transparent, ${color}, transparent)` }} />

                {/* Mini node constellation */}
                <div className="flex gap-1 flex-wrap mb-4">
                  {Array.from({ length: nodes }).map((_, ni) => (
                    <motion.div
                      key={ni}
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ background: color }}
                      animate={{ opacity: [0.4, 1, 0.4] }}
                      transition={{ duration: 2 + ni * 0.3, repeat: Infinity, delay: ni * 0.2 }}
                    />
                  ))}
                </div>

                <p className="text-[12px] font-bold text-white/60 mb-2">{period}</p>
                <p className="text-[11px] text-white/28 leading-relaxed">{desc}</p>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* ── Future Desktop Experience ───────────────────────────────────────── */}
      <section className="relative z-10 px-8 py-20 max-w-[1000px] mx-auto w-full">
        <ScrollReveal>
          <div className="text-center mb-10">
            <div
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full mb-5"
              style={{ background: 'rgba(167,139,250,0.08)', border: '1px solid rgba(167,139,250,0.18)' }}
            >
              <Monitor size={10} className="text-violet-300/70" />
              <span className="text-[9px] font-bold tracking-[0.18em] uppercase text-violet-300/60">Orivane Pro · Desktop</span>
            </div>
            <h2 className="text-[30px] font-bold text-white/80 tracking-tight mb-3">
              A cognitive operating system.
            </h2>
            <p className="text-[13px] text-white/28 max-w-[460px] mx-auto leading-relaxed">
              The full Orivane experience: a dedicated desktop layer that works alongside your tools — including Obsidian, journaling apps, and your existing workflow.
            </p>
          </div>
        </ScrollReveal>

        <ScrollReveal delay={0.2}>
          {/* Desktop app mockup */}
          <div
            className="relative rounded-2xl overflow-hidden"
            style={{ background: 'rgba(8,8,14,0.9)', border: '1px solid rgba(255,255,255,0.06)' }}
          >
            {/* Window chrome */}
            <div
              className="flex items-center gap-2 px-4 py-3 border-b border-white/[0.05]"
              style={{ background: 'rgba(255,255,255,0.018)' }}
            >
              <div className="flex gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full bg-red-500/40" />
                <div className="w-2.5 h-2.5 rounded-full bg-amber-500/40" />
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/40" />
              </div>
              <div className="flex-1 flex justify-center">
                <div className="text-[11px] text-white/25 tracking-wide">Orivane — Intelligence Layer</div>
              </div>
            </div>

            {/* App layout mock */}
            <div className="flex" style={{ height: 240 }}>
              {/* Sidebar mock */}
              <div className="w-44 border-r border-white/[0.04] p-3 flex flex-col gap-1.5 flex-shrink-0">
                {[
                  { label: 'Dashboard',   active: false },
                  { label: 'Memories',    active: false },
                  { label: 'Blind Spots', active: true  },
                  { label: 'Self Model',  active: false },
                  { label: 'Projects',    active: false },
                  { label: 'Mind Map',    active: false },
                ].map(({ label, active }) => (
                  <div
                    key={label}
                    className="px-2.5 py-1.5 rounded-lg text-[10px]"
                    style={{
                      background:  active ? 'rgba(139,92,246,0.14)' : 'transparent',
                      color:       active ? 'rgba(167,139,250,0.9)' : 'rgba(255,255,255,0.25)',
                      border:      active ? '1px solid rgba(139,92,246,0.22)' : '1px solid transparent',
                    }}
                  >
                    {label}
                  </div>
                ))}
              </div>

              {/* Content mock */}
              <div className="flex-1 p-5 overflow-hidden">
                <div className="text-[11px] font-semibold text-white/45 mb-4">3 active blind spots detected</div>
                <div className="space-y-2.5">
                  {[
                    { text: 'Creative abandonment after external criticism',       conf: 94, color: '#a78bfa' },
                    { text: 'Happiness correlates strongly with routine stability', conf: 88, color: '#22d3ee' },
                    { text: 'Priority-action gap widening over 11 months',         conf: 91, color: '#fbbf24' },
                  ].map(({ text, conf, color }, i) => (
                    <motion.div
                      key={i}
                      className="rounded-lg px-3.5 py-2.5 relative overflow-hidden"
                      style={{ background: `${color}09`, border: `1px solid ${color}20` }}
                      initial={{ opacity: 0, x: 20 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: 0.3 + i * 0.12 }}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-white/45">{text}</span>
                        <span className="text-[9px] font-mono ml-3 flex-shrink-0" style={{ color }}>{conf}%</span>
                      </div>
                    </motion.div>
                  ))}
                </div>

                <div className="mt-4 pt-4 border-t border-white/[0.04] flex items-center gap-3">
                  <div
                    className="px-3 py-1.5 rounded-lg text-[9px] font-semibold"
                    style={{ background: 'rgba(139,92,246,0.14)', color: '#a78bfa', border: '1px solid rgba(139,92,246,0.22)' }}
                  >
                    Obsidian Sync · Active
                  </div>
                  <div
                    className="px-3 py-1.5 rounded-lg text-[9px]"
                    style={{ background: 'rgba(255,255,255,0.04)', color: 'rgba(255,255,255,0.30)', border: '1px solid rgba(255,255,255,0.07)' }}
                  >
                    Advanced Graph
                  </div>
                  <div
                    className="px-3 py-1.5 rounded-lg text-[9px]"
                    style={{ background: 'rgba(255,255,255,0.04)', color: 'rgba(255,255,255,0.30)', border: '1px solid rgba(255,255,255,0.07)' }}
                  >
                    Voice Journals
                  </div>
                </div>
              </div>
            </div>

            {/* Pro badge */}
            <div
              className="absolute top-12 right-4 px-2.5 py-1 rounded-full text-[9px] font-bold"
              style={{ background: 'rgba(139,92,246,0.18)', color: '#c4b5fd', border: '1px solid rgba(139,92,246,0.28)' }}
            >
              Coming in Pro
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* ── Testimonials ───────────────────────────────────────────────────── */}
      <section className="relative z-10 px-8 py-16 max-w-[1000px] mx-auto w-full">
        <ScrollReveal>
          <div className="text-center mb-12">
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-white/16 mb-2">Early feedback</p>
            <h2 className="text-[28px] font-bold text-white/75 tracking-tight">What testers say.</h2>
          </div>
        </ScrollReveal>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {TESTIMONIALS.map((t, i) => (
            <ScrollReveal key={i} delay={i * 0.1} direction="up">
              <motion.div
                whileHover={{ y: -4, borderColor: 'rgba(255,255,255,0.09)' }}
                className="relative rounded-2xl p-5 h-full flex flex-col transition-colors duration-200"
                style={{ background: 'rgba(255,255,255,0.018)', border: '1px solid rgba(255,255,255,0.046)' }}
              >
                <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-violet-400/14 to-transparent" />
                <div className="flex gap-0.5 mb-3">
                  {Array.from({ length: t.stars }).map((_, s) => (
                    <motion.div
                      key={s}
                      initial={{ opacity: 0, scale: 0 }}
                      whileInView={{ opacity: 1, scale: 1 }}
                      viewport={{ once: true }}
                      transition={{ delay: s * 0.06, duration: 0.3, type: 'spring' }}
                    >
                      <Star size={10} className="text-amber-400/65 fill-amber-400/65" />
                    </motion.div>
                  ))}
                </div>
                <Quote size={13} className="text-violet-400/20 mb-3 flex-shrink-0" />
                <p className="text-[12px] text-white/38 leading-relaxed flex-1 mb-4 italic">&ldquo;{t.text}&rdquo;</p>
                <span className="text-[10px] text-white/20">{t.author}</span>
              </motion.div>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* ── Orivane Pro Waitlist ────────────────────────────────────────────── */}
      <section ref={waitlistRef} className="relative z-10 px-8 py-20 max-w-[900px] mx-auto w-full">
        <ScrollReveal>
          <div
            className="relative rounded-2xl p-12 overflow-hidden text-center"
            style={{ background: 'linear-gradient(135deg, rgba(109,40,217,0.10) 0%, rgba(56,189,248,0.05) 100%)', border: '1px solid rgba(139,92,246,0.20)' }}
          >
            <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(ellipse at 50% -10%, rgba(139,92,246,0.16) 0%, transparent 55%)' }} />
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-violet-400/32 to-transparent" />

            {/* Pro badge */}
            <motion.div
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full mb-6"
              style={{ background: 'rgba(139,92,246,0.12)', border: '1px solid rgba(139,92,246,0.28)' }}
              animate={{ boxShadow: ['0 0 0px rgba(139,92,246,0)', '0 0 20px rgba(139,92,246,0.18)', '0 0 0px rgba(139,92,246,0)'] }}
              transition={{ duration: 3.5, repeat: Infinity }}
            >
              <Sparkles size={12} className="text-violet-300/80" />
              <span className="text-[11px] font-semibold text-violet-300/80 tracking-wide">Orivane Pro</span>
            </motion.div>

            <h2 className="text-[30px] font-bold text-white/88 mb-3 tracking-tight">
              Join the Pro waitlist.
            </h2>
            <p className="text-[14px] text-white/30 mb-4 max-w-[460px] mx-auto leading-relaxed">
              Advanced blind spot detection, full knowledge graph, Obsidian integration, voice journals, and a desktop intelligence layer.
            </p>
            <p className="text-[12px] text-white/20 mb-10">
              Early access · No payment now · First to know when it ships.
            </p>

            {/* Feature teasers */}
            <div className="flex items-center justify-center gap-6 mb-10 flex-wrap">
              {[
                'Deep Knowledge Graph',
                'Obsidian Sync',
                'Voice Journals',
                'Predictive Modelling',
                'Advanced Insights',
              ].map((feat) => (
                <div
                  key={feat}
                  className="text-[10px] text-white/35 px-3 py-1.5 rounded-full"
                  style={{ border: '1px solid rgba(255,255,255,0.07)' }}
                >
                  {feat}
                </div>
              ))}
            </div>

            <WaitlistForm />

            <p className="text-[10px] text-white/16 mt-6">
              Email only. No spam. Unsubscribe anytime.
            </p>
          </div>
        </ScrollReveal>
      </section>

      {/* ── Final CTA ──────────────────────────────────────────────────────── */}
      <section className="relative z-10 px-8 pb-20 max-w-[1000px] mx-auto w-full">
        <ScrollReveal>
          <div
            className="relative rounded-2xl p-12 overflow-hidden text-center"
            style={{ background: 'linear-gradient(135deg, rgba(109,40,217,0.12) 0%, rgba(56,189,248,0.06) 100%)', border: '1px solid rgba(139,92,246,0.20)' }}
          >
            <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(ellipse at 50% -10%, rgba(139,92,246,0.16) 0%, transparent 55%)' }} />
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-violet-400/32 to-transparent" />

            <motion.div animate={{ scale: [1, 1.15, 1], opacity: [0.6, 1, 0.6] }} transition={{ duration: 3, repeat: Infinity }}>
              <Sparkles size={24} className="text-violet-400/65 mx-auto mb-6" />
            </motion.div>

            <h2 className="text-[30px] font-bold text-white/88 mb-3 tracking-tight">
              Begin understanding yourself.
            </h2>
            <p className="text-[14px] text-white/28 mb-10 max-w-[380px] mx-auto leading-relaxed">
              {CLERK_ENABLED
                ? 'Sign in to start. Your memories stay private and local.'
                : 'Start with 30 free memories. No account required. Your data never leaves your device.'}
            </p>

            <div className="flex items-center justify-center gap-3">
              <motion.button
                onClick={() => navigate('/dashboard')}
                whileHover={{ scale: 1.05, y: -1.5 }}
                whileTap={{ scale: 0.96 }}
                className="group relative px-9 py-3.5 rounded-xl text-[15px] font-bold text-white overflow-hidden"
                style={{ background: 'linear-gradient(135deg, rgba(109,40,217,0.95) 0%, rgba(139,92,246,1) 100%)', boxShadow: '0 0 32px rgba(139,92,246,0.28)' }}
              >
                <motion.div
                  className="absolute inset-0 opacity-0 group-hover:opacity-100 pointer-events-none"
                  style={{ background: 'linear-gradient(105deg, transparent 25%, rgba(255,255,255,0.16) 50%, transparent 75%)' }}
                />
                <span className="relative z-10 flex items-center gap-2">
                  {CLERK_ENABLED ? 'Get Started — Sign In' : 'Start Free'} <ArrowRight size={15} />
                </span>
              </motion.button>
              <motion.button
                onClick={scrollToWaitlist}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                className="px-9 py-3.5 rounded-xl text-[14px] font-medium transition-colors"
                style={{ color: 'rgba(255,255,255,0.38)', border: '1px solid rgba(255,255,255,0.07)' }}
              >
                Join Pro Waitlist →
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
        className="relative z-10 border-t border-white/[0.04] px-8 py-6 flex items-center justify-between text-[11px] text-white/15"
      >
        <span className="flex items-center gap-2">
          <span
            className="w-4 h-4 rounded-md inline-flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, rgba(139,92,246,0.3), rgba(56,189,248,0.15))', border: '1px solid rgba(139,92,246,0.25)' }}
          >
            <span style={{ fontSize: 9, background: 'linear-gradient(135deg, #c4b5fd, #7dd3fc)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>O</span>
          </span>
          Orivane v1.0.0 · Personal intelligence engine
        </span>
        <span>Your memories stay local · Powered by NVIDIA</span>
      </motion.footer>
    </div>
  )
}
