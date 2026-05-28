import { useRef, ReactNode } from 'react'
import { motion, useInView } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import {
  BookOpen, Brain, Zap, Eye, Network, Clock, FolderOpen,
  ArrowRight, CheckCircle2, Lightbulb, Sparkles, Shield,
  Lock
} from 'lucide-react'

// ─── Data ────────────────────────────────────────────────────────────────────

const HOW_IT_WORKS = [
  {
    step: 'You write',
    detail: 'Journals, goals, decisions, habits, reflections — any memory type feeds the engine.',
    icon: BookOpen,
    step_n: '01'
  },
  {
    step: 'Engine learns',
    detail: 'TF-IDF embeddings, semantic clustering, pattern detection — all inference runs privately, your raw data stays on your device.',
    icon: Brain,
    step_n: '02'
  },
  {
    step: 'Model thinks',
    detail: 'Evidence-weighted personality, blind spots, growth trajectory, mind map.',
    icon: Sparkles,
    step_n: '03'
  }
]

const FEATURES = [
  {
    icon: Brain,
    color: 'text-amber-400',
    bg: 'bg-amber-950/40',
    glow: '217, 119, 6',
    title: 'Self Model',
    description:
      'Builds your personality across 8 dimensions — discipline, curiosity, risk tolerance, creativity, and more. Each score is calculated from real patterns in your actual writing.',
    path: '/twin',
    badge: '5 reflections'
  },
  {
    icon: Eye,
    color: 'text-red-400',
    bg: 'bg-red-950/40',
    glow: '248, 113, 113',
    title: 'Blind Spot Detection',
    description:
      'Detects repeated mistakes, ignored warnings, novelty bias, and abandonment cycles. Every blind spot is backed by exact quoted sentences from your reflections.',
    path: '/blindspots',
    badge: '10 reflections'
  },
  {
    icon: Zap,
    color: 'text-cyan-400',
    bg: 'bg-cyan-950/40',
    glow: '34, 211, 238',
    title: 'Future Simulator',
    description:
      'Uses your goals, current trajectory, and historical behavior to model possible futures. Not predictions — probability-weighted scenarios grounded in your actual patterns.',
    path: '/future',
    badge: '15 reflections'
  },
  {
    icon: Clock,
    color: 'text-emerald-400',
    bg: 'bg-emerald-950/40',
    glow: '52, 211, 153',
    title: 'Reflections',
    description:
      'Auto-detects project milestones, habit shifts, growth accelerations, and decision clusters. Your personal history as an explorable, evidence-linked timeline.',
    path: '/memories',
    badge: '8 reflections'
  },
  {
    icon: Network,
    color: 'text-amber-400',
    bg: 'bg-amber-950/40',
    glow: '251, 191, 36',
    title: 'Mind Map',
    description:
      'Maps relationships between your goals, projects, habits, and beliefs as a living neural graph. See how different areas of your life connect and influence each other.',
    path: '/graph',
    badge: '10 reflections'
  },
  {
    icon: FolderOpen,
    color: 'text-teal-400',
    bg: 'bg-teal-950/40',
    glow: '45, 212, 191',
    title: 'Projects',
    description:
      'Track active projects alongside your memories. The engine detects health, completion patterns, and whether your focus matches your stated goals.',
    path: '/projects',
    badge: 'Anytime'
  }
]

const STEPS = [
  {
    number: '01',
    title: 'Write your first reflection',
    description:
      'A journal entry, recent thought, or observation about yourself. It can be short. Every word teaches the engine something.',
    action: 'Open Reflections',
    path: '/memories'
  },
  {
    number: '02',
    title: 'Add goals you\'re working toward',
    description:
      'What are you trying to achieve right now? Goals give the engine context to measure progress, detect gaps, and calculate completion rates.',
    action: 'Add a goal',
    path: '/goals'
  },
  {
    number: '03',
    title: 'Log a recent decision',
    description:
      'A choice you made recently and your reasoning behind it. Decision patterns reveal how you think under uncertainty and pressure.',
    action: 'Log decision',
    path: '/memories'
  },
  {
    number: '04',
    title: 'Watch your model emerge',
    description:
      'After 5 reflections, personality traits appear. After 10, blind spots surface. After 15, your future simulator activates. The model earns its understanding.',
    action: 'View Self Model',
    path: '/twin'
  }
]

const MEMORY_TYPES: [string, string][] = [
  ['Journal',        'Free-form thoughts, daily observations, feelings'],
  ['Goal',           'Something you are actively working toward'],
  ['Decision',       'A choice you made and the reasoning behind it'],
  ['Reflection',     'Looking back on an experience or time period'],
  ['Habit',          'A recurring behavior you want to track'],
  ['Note',           'A captured idea or reference for later'],
  ['Project update', 'Progress note on something you are building'],
  ['Conversation',   'A key insight from talking with someone'],
  ['Upload',         'Imported document, note, or transcript'],
  ['Chat',           'Saved reflection conversation thread']
]

// ─── Section wrapper with scroll-trigger ──────────────────────────────────────

function ScrollReveal({
  children,
  delay = 0
}: {
  children: ReactNode
  delay?: number
}) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: '-60px' })
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 18 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.52, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  )
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function SectionLabel({ children }: { children: string }) {
  return (
    <div className="flex items-center gap-3 mb-3">
      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/18 whitespace-nowrap">{children}</p>
      <div className="flex-1 h-px bg-gradient-to-r from-white/[0.06] to-transparent" />
    </div>
  )
}

function SectionTitle({ children }: { children: string }) {
  return (
    <h2 className="text-[21px] font-semibold text-white/80 leading-tight mb-3">{children}</h2>
  )
}

function SectionDescription({ children }: { children: string }) {
  return (
    <p className="text-[13px] text-white/32 leading-relaxed max-w-[520px]">{children}</p>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function HowItWorks() {
  const navigate = useNavigate()

  return (
    <div className="h-full overflow-y-auto scrollbar-none">
      <div className="max-w-[780px] mx-auto px-8 py-12 space-y-24">

        {/* ── Hero ─────────────────────────────────────────────────────────── */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4 }}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-white/[0.07] bg-white/[0.02] mb-8"
          >
            <motion.div
              animate={{ opacity: [0.4, 1, 0.4] }}
              transition={{ duration: 2.5, repeat: Infinity }}
            >
              <BookOpen size={10} className="text-white/30" />
            </motion.div>
            <span className="text-[10px] text-white/28 tracking-wide">How Orivane works</span>
          </motion.div>

          <h1 className="text-[38px] font-bold leading-[1.12] mb-5">
            <motion.span
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.08 }}
              className="block text-white/80"
            >
              Your mind,
            </motion.span>
            <motion.span
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.16 }}
              className="block text-white/28"
            >
              modeled from evidence.
            </motion.span>
          </h1>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.22 }}
            className="text-[14px] text-white/35 leading-relaxed max-w-[500px] mb-8"
          >
            Orivane reads your reflections — journals, goals, decisions, habits — and builds a living psychological model of how you think, what drives you, and where your patterns are taking you.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
            className="pl-4 border-l border-white/[0.07]"
          >
            <p className="text-[12px] text-white/20 leading-relaxed max-w-[460px]">
              Nothing is invented. Every insight has a source. Every score is calculated from real patterns in your actual writing. Orivane earns its understanding — it doesn't guess.
            </p>
          </motion.div>
        </motion.section>

        {/* ── Engine ───────────────────────────────────────────────────────── */}
        <ScrollReveal>
          <SectionLabel>The engine</SectionLabel>
          <SectionTitle>Three steps, one model</SectionTitle>
          <div className="mt-7 flex items-stretch gap-0">
            {HOW_IT_WORKS.map((item, i) => {
              const Icon = item.icon
              return (
                <div key={item.step} className="flex items-stretch flex-1 min-w-0">
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.1, ease: [0.16, 1, 0.3, 1] }}
                    className="flex-1 rounded-xl border border-white/[0.055] bg-white/[0.02] p-5 min-w-0 relative overflow-hidden group hover:bg-white/[0.03] transition-colors duration-200"
                  >
                    {/* Step number watermark */}
                    <span className="absolute bottom-3 right-3 text-[32px] font-bold font-mono text-white/[0.04] leading-none select-none">
                      {item.step_n}
                    </span>
                    <div className="pointer-events-none absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/[0.05] to-transparent" />
                    <Icon size={15} className="text-white/28 mb-3.5" />
                    <p className="text-[13px] font-medium text-white/60 mb-1.5">{item.step}</p>
                    <p className="text-[11px] text-white/26 leading-relaxed">{item.detail}</p>
                  </motion.div>
                  {i < HOW_IT_WORKS.length - 1 && (
                    <div className="flex items-center px-3 flex-shrink-0">
                      <ArrowRight size={12} className="text-white/10" />
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </ScrollReveal>

        {/* ── Features ─────────────────────────────────────────────────────── */}
        <ScrollReveal>
          <SectionLabel>Features</SectionLabel>
          <SectionTitle>What your model can do</SectionTitle>
          <SectionDescription>
            Each capability unlocks progressively as you add more reflections. The more context, the sharper the model.
          </SectionDescription>

          <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {FEATURES.map((feat, i) => {
              const Icon = feat.icon
              return (
                <motion.div
                  key={feat.title}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.07, ease: [0.16, 1, 0.3, 1] }}
                  whileHover={{ y: -2, scale: 1.005 }}
                  onClick={() => navigate(feat.path)}
                  className="group relative rounded-xl border border-white/[0.055] bg-white/[0.015] p-5 cursor-pointer hover:bg-white/[0.03] hover:border-white/[0.09] transition-all duration-200 overflow-hidden"
                >
                  {/* Colored corner glow on hover */}
                  <div
                    className="absolute -top-8 -right-8 w-28 h-28 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
                    style={{ background: `radial-gradient(circle, rgba(${feat.glow},0.10) 0%, transparent 70%)` }}
                  />
                  <div className="pointer-events-none absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/[0.05] to-transparent" />

                  <div className="flex items-start justify-between gap-3 mb-3.5">
                    <div className={`p-2 rounded-lg ${feat.bg} flex-shrink-0`}>
                      <Icon size={13} className={feat.color} />
                    </div>
                    <span className="text-[9px] text-white/18 bg-white/[0.04] px-2 py-0.5 rounded-full border border-white/[0.05] flex-shrink-0 flex items-center gap-1">
                      <Lock size={7} className="opacity-60" />
                      {feat.badge}
                    </span>
                  </div>
                  <h3 className="text-[13px] font-medium text-white/65 mb-1.5">{feat.title}</h3>
                  <p className="text-[11px] text-white/28 leading-relaxed">{feat.description}</p>
                  <div className="flex items-center gap-1 mt-3.5 text-[10px] text-white/18 group-hover:text-white/45 transition-colors duration-200">
                    <span>Open</span>
                    <motion.div
                      className="inline-flex"
                      animate={{ x: 0 }}
                      whileHover={{ x: 2 }}
                    >
                      <ArrowRight size={9} />
                    </motion.div>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </ScrollReveal>

        {/* ── Getting started ───────────────────────────────────────────────── */}
        <ScrollReveal>
          <SectionLabel>Getting started</SectionLabel>
          <SectionTitle>Four steps to your first insight</SectionTitle>
          <SectionDescription>
            Most users see personality traits emerge within 20 minutes of their first session.
          </SectionDescription>

          <div className="mt-7 space-y-2.5">
            {STEPS.map((step, i) => (
              <motion.div
                key={step.number}
                initial={{ opacity: 0, x: -16 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.09, ease: [0.16, 1, 0.3, 1] }}
                whileHover={{ x: 3 }}
                onClick={() => navigate(step.path)}
                className="group flex items-start gap-5 p-5 rounded-xl border border-white/[0.055] bg-white/[0.015] hover:bg-white/[0.025] hover:border-white/[0.09] transition-all duration-200 cursor-pointer relative overflow-hidden"
              >
                <div className="pointer-events-none absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/[0.04] to-transparent" />
                <span className="text-[28px] font-bold text-white/[0.06] leading-none flex-shrink-0 mt-0.5 font-mono tabular-nums group-hover:text-white/[0.10] transition-colors duration-300">
                  {step.number}
                </span>
                <div className="flex-1 min-w-0">
                  <h3 className="text-[13px] font-medium text-white/65 mb-1 group-hover:text-white/80 transition-colors">{step.title}</h3>
                  <p className="text-[12px] text-white/28 leading-relaxed">{step.description}</p>
                </div>
                <div className="flex items-center gap-1 text-[10px] text-white/18 group-hover:text-white/48 transition-colors flex-shrink-0 mt-1">
                  <span>{step.action}</span>
                  <ArrowRight size={9} />
                </div>
              </motion.div>
            ))}
          </div>
        </ScrollReveal>

        {/* ── Memory types ─────────────────────────────────────────────────── */}
        <ScrollReveal>
          <SectionLabel>Memory types</SectionLabel>
          <SectionTitle>What to write</SectionTitle>
          <SectionDescription>
            Orivane supports 10 memory types. Each teaches the engine something different about how you think and what drives you.
          </SectionDescription>

          <div className="mt-7 rounded-xl border border-white/[0.055] bg-white/[0.015] overflow-hidden relative">
            <div className="pointer-events-none absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/[0.06] to-transparent" />
            {MEMORY_TYPES.map(([type, desc], i) => (
              <motion.div
                key={type}
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.04 }}
                className="flex items-start gap-4 px-5 py-3.5 border-b border-white/[0.04] last:border-0 hover:bg-white/[0.02] transition-colors"
              >
                <CheckCircle2 size={11} className="text-white/16 mt-0.5 flex-shrink-0" />
                <div className="flex items-baseline gap-3 flex-wrap">
                  <span className="text-[12px] font-medium text-white/52">{type}</span>
                  <span className="text-[11px] text-white/23 leading-relaxed">{desc}</span>
                </div>
              </motion.div>
            ))}
          </div>
        </ScrollReveal>

        {/* ── Evidence pledge ───────────────────────────────────────────────── */}
        <ScrollReveal>
          <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-8 relative overflow-hidden">
            <div className="pointer-events-none absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/[0.07] to-transparent" />
            {/* Ambient glow */}
            <div className="pointer-events-none absolute -bottom-10 -right-10 w-48 h-48 rounded-full opacity-20"
              style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.04) 0%, transparent 70%)' }}
            />

            <div className="flex items-start gap-5">
              <div className="p-2.5 rounded-xl border border-white/[0.07] bg-white/[0.03] flex-shrink-0">
                <motion.div
                  animate={{ opacity: [0.5, 1, 0.5] }}
                  transition={{ duration: 3, repeat: Infinity }}
                >
                  <Shield size={16} className="text-white/30" />
                </motion.div>
              </div>
              <div>
                <h3 className="text-[14px] font-semibold text-white/55 mb-2">Evidence-first, always</h3>
                <p className="text-[12px] text-white/26 leading-relaxed max-w-[480px]">
                  Orivane never invents insights. Every confidence score is calculated from real evidence. Every pattern is detected from real memories. Every blind spot has quoted sentences backing it up. If there isn't enough data, the system says so — it doesn't guess.
                </p>
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-white/[0.05] grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { icon: Brain,     text: 'Personality from 8 measured dimensions' },
                { icon: Eye,       text: 'Blind spots backed by exact quotes' },
                { icon: Lightbulb, text: 'Insights cite source memory count' }
              ].map(({ icon: Icon, text }) => (
                <div key={text} className="flex items-start gap-2.5">
                  <Icon size={11} className="text-white/20 mt-0.5 flex-shrink-0" />
                  <span className="text-[11px] text-white/22 leading-relaxed">{text}</span>
                </div>
              ))}
            </div>
          </div>
        </ScrollReveal>

        {/* ── CTA ───────────────────────────────────────────────────────────── */}
        <ScrollReveal>
          <div className="pb-8 flex items-center justify-center gap-3">
            <motion.button
              onClick={() => navigate('/memories')}
              whileHover={{ scale: 1.02, y: -0.5 }}
              whileTap={{ scale: 0.98 }}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white/[0.07] border border-white/[0.12] text-[13px] text-white/58 hover:bg-white/[0.10] hover:text-white/80 hover:border-white/[0.18] transition-all duration-200 relative overflow-hidden group"
            >
              <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
                style={{ background: 'linear-gradient(105deg, transparent 35%, rgba(255,255,255,0.05) 50%, transparent 65%)' }}
              />
              <span className="relative z-10">Start adding memories</span>
              <ArrowRight size={13} className="relative z-10" />
            </motion.button>
            <motion.button
              onClick={() => navigate('/dashboard')}
              whileHover={{ scale: 1.01 }}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-[12px] text-white/28 hover:text-white/52 transition-colors"
            >
              View Dashboard
            </motion.button>
          </div>
        </ScrollReveal>

      </div>
    </div>
  )
}
