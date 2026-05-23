import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Check, X, ArrowLeft, Sparkles, Shield, Zap,
  Brain, Eye, Network, Clock, Layers, Key, Target,
  ChevronRight, RefreshCw, Lock, Mail, Copy, CheckCheck
} from 'lucide-react'
import { useLicenseStore, PRICES, type BillingPeriod } from '@store/licenseStore'
import { useToast } from '@store/toastStore'
import WindowControls from '@components/ui/WindowControls'

// ── Feature list data ─────────────────────────────────────────────────────────
const FEATURE_ROWS = [
  { label: 'Memories',          free: '30 total',        pro: 'Unlimited',        icon: Clock },
  { label: 'Projects',          free: '3 projects',      pro: 'Unlimited',        icon: Layers },
  { label: 'Twin Profile',      free: true,              pro: true,               icon: Brain },
  { label: 'Memory Timeline',   free: true,              pro: true,               icon: Clock },
  { label: 'Dashboard',         free: true,              pro: true,               icon: Sparkles },
  { label: 'Basic Insights',    free: '2 insights',      pro: 'Unlimited',        icon: Brain },
  { label: 'Advanced Insights', free: false,             pro: true,               icon: Brain },
  { label: 'Future Self Sim',   free: false,             pro: true,               icon: Zap },
  { label: 'Past Self Sim',     free: false,             pro: true,               icon: RefreshCw },
  { label: 'Knowledge Graph',   free: false,             pro: true,               icon: Network },
  { label: 'Full Blind Spots',  free: false,             pro: true,               icon: Eye },
  { label: 'Goal Tracker',      free: false,             pro: true,               icon: Target },
  { label: 'Data Export',       free: true,              pro: true,               icon: Shield },
  { label: 'Private data & NVIDIA AI', free: true,        pro: true,               icon: Lock },
]

const CONTACT_EMAIL = 'pratyushdave80@gmail.com'

function FeatureValue({ val }: { val: boolean | string }) {
  if (val === true)  return <Check size={14} className="text-emerald-400 mx-auto" />
  if (val === false) return <X    size={13} className="text-white/14 mx-auto" />
  return <span className="text-[11px] text-white/55">{val}</span>
}

// ── Billing toggle ────────────────────────────────────────────────────────────
function BillingToggle({ value, onChange }: { value: BillingPeriod; onChange: (v: BillingPeriod) => void }) {
  return (
    <div className="relative inline-flex items-center rounded-xl border border-white/[0.07] bg-white/[0.02] p-0.5 gap-0.5">
      {(['monthly', 'yearly'] as BillingPeriod[]).map(period => (
        <button
          key={period}
          onClick={() => onChange(period)}
          className={`relative px-5 py-2 rounded-[9px] text-[12px] font-medium transition-colors duration-150 z-10
            ${value === period ? 'text-white/88' : 'text-white/28 hover:text-white/52'}`}
        >
          {value === period && (
            <motion.div
              layoutId="billing-pill"
              className="absolute inset-0 rounded-[9px] border border-white/[0.08]"
              style={{ background: 'rgba(255,255,255,0.08)' }}
              transition={{ type: 'spring', stiffness: 420, damping: 30 }}
            />
          )}
          <span className="relative z-10 capitalize">{period}</span>
        </button>
      ))}
      {/* Save badge */}
      <AnimatePresence>
        {value === 'yearly' && (
          <motion.span
            initial={{ opacity: 0, scale: 0.8, x: 6 }}
            animate={{ opacity: 1, scale: 1,   x: 0 }}
            exit={{    opacity: 0, scale: 0.8, x: 6 }}
            className="absolute -right-24 text-[10px] font-semibold text-emerald-400 bg-emerald-400/10 border border-emerald-400/20 px-2.5 py-1 rounded-full whitespace-nowrap"
          >
            Save 43%
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  )
}

// ── Plan card ─────────────────────────────────────────────────────────────────
function PlanCard({
  tier,
  billing,
  isPro,
  isCurrentPlan,
  onSelect,
}: {
  tier:          'free' | 'pro'
  billing:       BillingPeriod
  isPro:         boolean
  isCurrentPlan: boolean
  onSelect:      () => void
}) {
  const isFree = tier === 'free'
  const price  = isFree ? 0 : billing === 'monthly' ? PRICES.monthly : PRICES.yearly

  const freeFeatures = [
    '30 memories',
    '3 projects',
    'Twin profile & insights',
    'Memory timeline',
    'Data export',
    'AI-powered & private',
  ]
  const proFeatures = [
    'Everything in Free',
    'Unlimited memories',
    'Unlimited projects',
    'Future Self simulator',
    'Past Self simulator',
    'Knowledge graph',
    'Full blind spot detection',
    'Goal tracker',
    'Advanced AI insights',
  ]
  const features = isFree ? freeFeatures : proFeatures

  return (
    <motion.div
      layout
      className="relative rounded-2xl p-6 overflow-hidden flex flex-col"
      style={isFree
        ? { background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)' }
        : {
            background: 'linear-gradient(135deg, rgba(139,92,246,0.12) 0%, rgba(56,189,248,0.06) 100%)',
            border: '1px solid rgba(139,92,246,0.3)',
            boxShadow: '0 0 40px rgba(139,92,246,0.1), inset 0 1px 0 rgba(255,255,255,0.06)',
          }
      }
    >
      {/* Pro glow */}
      {!isFree && (
        <div
          className="absolute -top-20 left-1/2 -translate-x-1/2 w-64 h-40 pointer-events-none"
          style={{ background: 'radial-gradient(ellipse, rgba(139,92,246,0.18) 0%, transparent 70%)' }}
        />
      )}
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/[0.08] to-transparent" />
      {!isFree && (
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-violet-400/40 to-transparent" />
      )}

      {/* Popular badge */}
      {!isFree && (
        <div className="absolute top-4 right-4">
          <motion.div
            animate={{ opacity: [0.7, 1, 0.7] }}
            transition={{ duration: 2.5, repeat: Infinity }}
            className="flex items-center gap-1 px-2.5 py-1 rounded-full text-[9px] font-bold uppercase tracking-wider"
            style={{
              background: 'linear-gradient(135deg, rgba(139,92,246,0.25) 0%, rgba(56,189,248,0.15) 100%)',
              border: '1px solid rgba(139,92,246,0.3)',
              color: 'rgba(196,181,253,0.9)',
            }}
          >
            <Sparkles size={8} />
            Most Popular
          </motion.div>
        </div>
      )}

      {/* Header */}
      <div className="mb-6">
        <h3 className={`text-[13px] font-semibold uppercase tracking-widest mb-4 ${isFree ? 'text-white/38' : 'text-violet-300/80'}`}>
          {isFree ? 'Free' : 'Pro'}
        </h3>
        <div className="flex items-end gap-1.5 mb-1">
          <AnimatePresence mode="wait">
            <motion.span
              key={`${tier}-${billing}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{    opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="text-[42px] font-bold tracking-tight text-white/85"
            >
              {isFree ? '$0' : `$${price}`}
            </motion.span>
          </AnimatePresence>
          {!isFree && (
            <span className="text-[13px] text-white/28 mb-2">
              /{billing === 'monthly' ? 'mo' : 'yr'}
            </span>
          )}
        </div>
        <p className="text-[12px] text-white/28">
          {isFree
            ? 'Free forever, no credit card'
            : billing === 'yearly'
              ? `$${(PRICES.yearly / 12).toFixed(2)}/month, billed annually`
              : 'Billed monthly, cancel anytime'
          }
        </p>
      </div>

      {/* Features */}
      <ul className="space-y-2.5 flex-1 mb-7">
        {features.map((f, i) => (
          <motion.li
            key={f}
            initial={{ opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.05 + i * 0.04 }}
            className="flex items-start gap-2.5"
          >
            <div
              className="w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5"
              style={isFree
                ? { background: 'rgba(255,255,255,0.06)' }
                : { background: 'rgba(139,92,246,0.2)', border: '1px solid rgba(139,92,246,0.3)' }
              }
            >
              <Check size={9} className={isFree ? 'text-white/35' : 'text-violet-400'} />
            </div>
            <span className={`text-[12px] leading-relaxed ${i === 0 && !isFree ? 'text-white/60 font-medium' : 'text-white/45'}`}>
              {f}
            </span>
          </motion.li>
        ))}
      </ul>

      {/* CTA */}
      {isCurrentPlan ? (
        <div
          className="w-full py-2.5 rounded-xl text-center text-[12px] text-white/35 font-medium"
          style={{ border: '1px solid rgba(255,255,255,0.06)', background: 'rgba(255,255,255,0.02)' }}
        >
          Current plan
        </div>
      ) : (
        <motion.button
          onClick={onSelect}
          whileHover={{ scale: 1.02, y: -0.5 }}
          whileTap={{ scale: 0.97 }}
          className="group relative w-full py-3 rounded-xl text-[13px] font-semibold overflow-hidden"
          style={isFree
            ? { border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.04)', color: 'rgba(255,255,255,0.6)' }
            : {
                background: 'linear-gradient(135deg, rgba(109,40,217,0.9) 0%, rgba(139,92,246,1) 50%, rgba(56,189,248,0.75) 100%)',
                boxShadow: '0 0 24px rgba(139,92,246,0.25)',
                color: '#fff',
              }
          }
        >
          {!isFree && (
            <motion.div
              className="absolute inset-0 opacity-0 group-hover:opacity-100 pointer-events-none"
              style={{ background: 'linear-gradient(105deg, transparent 30%, rgba(255,255,255,0.14) 50%, transparent 70%)' }}
            />
          )}
          <span className="relative z-10 flex items-center justify-center gap-2">
            {isFree ? 'Get started free' : `Upgrade to Pro`}
            <ChevronRight size={14} />
          </span>
        </motion.button>
      )}
    </motion.div>
  )
}

// ── Email Contact Card ────────────────────────────────────────────────────────
function EmailContactCard({ billing, onClose }: { billing: BillingPeriod; onClose: () => void }) {
  const [copied, setCopied] = useState(false)

  const price     = billing === 'monthly' ? `$${PRICES.monthly}/mo` : `$${PRICES.yearly}/yr`
  const planLabel = billing === 'monthly' ? 'Monthly Plan' : 'Yearly Plan'
  const subject   = encodeURIComponent(`TwinMind Pro — ${planLabel} (${price})`)
  const body      = encodeURIComponent(
    `Hi,\n\nI'd like to purchase TwinMind Pro on the ${planLabel} (${price}).\n\nPlease send me my license key.\n\nThanks!`
  )
  const mailto = `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`

  const copyEmail = () => {
    navigator.clipboard.writeText(CONTACT_EMAIL)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 14, scale: 0.98 }}
      animate={{ opacity: 1, y: 0,  scale: 1    }}
      exit={{   opacity: 0, y: 8,   scale: 0.98 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="rounded-2xl p-6 mb-8 relative overflow-hidden"
      style={{
        background: 'linear-gradient(135deg, rgba(139,92,246,0.07) 0%, rgba(56,189,248,0.04) 100%)',
        border: '1px solid rgba(139,92,246,0.22)',
      }}
    >
      {/* Subtle top glow line */}
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-violet-400/30 to-transparent" />

      <div className="flex items-start justify-between mb-5">
        <div className="flex items-center gap-3">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center"
            style={{ background: 'rgba(139,92,246,0.15)', border: '1px solid rgba(139,92,246,0.25)' }}
          >
            <Mail size={15} className="text-violet-400" />
          </div>
          <div>
            <h3 className="text-[14px] font-semibold text-white/80">Get your license key</h3>
            <p className="text-[11px] text-white/32 mt-0.5">Simple, personal purchase — no payment portal</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="text-white/20 hover:text-white/50 transition-colors text-[18px] leading-none mt-0.5"
        >
          ×
        </button>
      </div>

      {/* Steps */}
      <div className="space-y-3 mb-5">
        {[
          {
            step: '1',
            text: (
              <>
                Email us at{' '}
                <button
                  onClick={copyEmail}
                  className="inline-flex items-center gap-1 font-mono text-violet-300/90 hover:text-violet-300 transition-colors"
                >
                  {CONTACT_EMAIL}
                  <span className="ml-1">
                    {copied
                      ? <CheckCheck size={11} className="text-emerald-400" />
                      : <Copy size={10} className="text-white/35" />
                    }
                  </span>
                </button>
              </>
            ),
          },
          {
            step: '2',
            text: (
              <>
                Tell us your plan:{' '}
                <span className="text-white/65 font-medium">
                  {planLabel} — {price}
                </span>
              </>
            ),
          },
          {
            step: '3',
            text: "Receive your license key within a few hours. Enter it below to activate Pro.",
          },
        ].map(({ step, text }) => (
          <div key={step} className="flex items-start gap-3">
            <div
              className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 text-[10px] font-bold text-violet-300/70"
              style={{ background: 'rgba(139,92,246,0.15)', border: '1px solid rgba(139,92,246,0.2)' }}
            >
              {step}
            </div>
            <p className="text-[12px] text-white/45 leading-relaxed">{text}</p>
          </div>
        ))}
      </div>

      {/* Open mail client button */}
      <motion.a
        href={mailto}
        whileHover={{ scale: 1.02, y: -0.5 }}
        whileTap={{ scale: 0.97 }}
        className="group inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-[12px] font-semibold text-white transition-all"
        style={{
          background: 'linear-gradient(135deg, rgba(109,40,217,0.85) 0%, rgba(139,92,246,0.95) 100%)',
          boxShadow: '0 0 20px rgba(139,92,246,0.2)',
        }}
      >
        <Mail size={13} />
        Open email client
        <ChevronRight size={12} className="opacity-60 group-hover:translate-x-0.5 transition-transform" />
      </motion.a>

      <p className="text-[10px] text-white/18 mt-3">
        Or manually email <span className="font-mono">{CONTACT_EMAIL}</span> with your plan choice.
      </p>
    </motion.div>
  )
}

// ── Main ──────────────────────────────────────────────────────────────────────
export default function Pricing() {
  const navigate = useNavigate()
  const toast    = useToast()
  const { tier, isPro, activate, isActivating, activationError, clearError } = useLicenseStore()

  const [billing,          setBilling]          = useState<BillingPeriod>('yearly')
  const [licenseKey,       setLicenseKey]       = useState('')
  const [showEmailDialog,  setShowEmailDialog]  = useState(false)

  const handleProCTA = () => {
    // setShowEmailDialog(true)  // hidden — email contact flow disabled for now
    // Scroll smoothly to the redeem section
    setTimeout(() => {
      document.getElementById('purchase-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 100)
  }

  const handleActivate = async () => {
    if (!licenseKey.trim()) return
    clearError()
    const ok = await activate(licenseKey, billing)
    if (ok) {
      toast.success('License activated! Welcome to TwinMind Pro.')
      setTimeout(() => navigate('/dashboard'), 1500)
    }
  }

  return (
    <div className="h-full overflow-y-auto bg-[#060606] text-white flex flex-col relative" style={{ minHeight: '100%' }}>

      {/* Ambient orbs */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <motion.div
          className="absolute -top-48 left-1/4 w-[600px] h-[600px] rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(139,92,246,0.1) 0%, transparent 65%)' }}
          animate={{ scale: [1, 1.1, 1] }}
          transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute bottom-0 right-1/4 w-[500px] h-[500px] rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(56,189,248,0.065) 0%, transparent 65%)' }}
          animate={{ scale: [1, 1.12, 1] }}
          transition={{ duration: 28, repeat: Infinity, ease: 'easeInOut', delay: 10 }}
        />
      </div>

      {/* Top bar */}
      <div className="relative z-20 flex items-center justify-between px-6 py-4 drag-region" style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
        <motion.button
          onClick={() => navigate(-1)}
          whileHover={{ x: -2 }}
          className="flex items-center gap-1.5 text-[13px] text-white/35 hover:text-white/65 transition-colors no-drag"
        >
          <ArrowLeft size={14} />
          Back
        </motion.button>

        <div className="flex items-center gap-2 no-drag">
          <div
            className="w-6 h-6 rounded-lg flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, rgba(139,92,246,0.3) 0%, rgba(56,189,248,0.15) 100%)', border: '1px solid rgba(139,92,246,0.3)' }}
          >
            <span className="text-[10px] font-bold" style={{ background: 'linear-gradient(135deg, #c4b5fd, #7dd3fc)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>T</span>
          </div>
          <span className="text-[13px] font-semibold text-white/65">TwinMind</span>
        </div>

        <div className="flex items-center gap-2 no-drag">
          <WindowControls variant="light" />
        </div>
      </div>

      {/* Content */}
      <div className="relative z-10 flex-1 px-8 py-16 max-w-[900px] mx-auto w-full">

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center mb-14"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1 }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full mb-6"
            style={{ background: 'rgba(139,92,246,0.08)', border: '1px solid rgba(139,92,246,0.2)' }}
          >
            <Sparkles size={10} className="text-violet-400" />
            <span className="text-[11px] text-violet-300/75 font-medium">Simple, honest pricing</span>
          </motion.div>

          <h1 className="text-[38px] font-bold tracking-tight text-white/85 mb-4">
            Choose your plan
          </h1>
          <p className="text-[15px] text-white/30 max-w-[440px] mx-auto mb-10">
            Start free. Upgrade when you need more power.
          </p>

          {/* Billing toggle */}
          <div className="flex items-center justify-center">
            <BillingToggle value={billing} onChange={setBilling} />
          </div>
        </motion.div>

        {/* Plan cards */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="grid grid-cols-2 gap-6 mb-16"
        >
          <PlanCard
            tier="free"
            billing={billing}
            isPro={isPro}
            isCurrentPlan={tier === 'free'}
            onSelect={() => navigate('/dashboard')}
          />
          <PlanCard
            tier="pro"
            billing={billing}
            isPro={isPro}
            isCurrentPlan={isPro}
            onSelect={handleProCTA}
          />
        </motion.div>

        {/* Feature comparison table */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="rounded-2xl overflow-hidden mb-12"
          style={{ border: '1px solid rgba(255,255,255,0.05)', background: 'rgba(255,255,255,0.015)' }}
        >
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/[0.06] to-transparent" />

          {/* Table header */}
          <div className="grid grid-cols-[1fr_120px_120px] px-6 py-4 border-b border-white/[0.04]">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-white/20">Feature</span>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-white/20 text-center">Free</span>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-violet-400/60 text-center">Pro</span>
          </div>

          {/* Rows */}
          {FEATURE_ROWS.map(({ label, free, pro, icon: Icon }, i) => (
            <div
              key={label}
              className={`grid grid-cols-[1fr_120px_120px] px-6 py-3.5 items-center
                ${i < FEATURE_ROWS.length - 1 ? 'border-b border-white/[0.03]' : ''}
                hover:bg-white/[0.015] transition-colors`}
            >
              <div className="flex items-center gap-2.5">
                <Icon size={11} className="text-white/18 flex-shrink-0" />
                <span className="text-[12px] text-white/45">{label}</span>
              </div>
              <div className="text-center">
                <FeatureValue val={free} />
              </div>
              <div className="text-center">
                <FeatureValue val={pro} />
              </div>
            </div>
          ))}
        </motion.div>

        {/* Purchase section anchor */}
        <div id="purchase-section" />

        {/* ── Redeem / License section ─────────────────────────────────── */}
        <AnimatePresence mode="wait">

          {/* Active pro license */}
          {isPro && (
            <motion.div
              key="active"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="mb-8 rounded-2xl overflow-hidden"
              style={{
                border: '1px solid rgba(52,211,153,0.22)',
                background: 'linear-gradient(135deg, rgba(52,211,153,0.06) 0%, rgba(16,185,129,0.03) 100%)',
              }}
            >
              {/* Green top line */}
              <div className="h-px bg-gradient-to-r from-transparent via-emerald-400/40 to-transparent" />

              <div className="p-6">
                <div className="flex items-center gap-3 mb-5">
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                    style={{ background: 'rgba(52,211,153,0.12)', border: '1px solid rgba(52,211,153,0.22)' }}
                  >
                    <Check size={16} className="text-emerald-400" />
                  </div>
                  <div>
                    <h3 className="text-[14px] font-semibold text-white/80">Pro license active</h3>
                    <p className="text-[11px] text-white/30 mt-0.5">All features unlocked permanently on this device</p>
                  </div>
                  <motion.div
                    animate={{ opacity: [0.5, 1, 0.5] }}
                    transition={{ duration: 2, repeat: Infinity }}
                    className="ml-auto flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold text-emerald-400"
                    style={{ background: 'rgba(52,211,153,0.1)', border: '1px solid rgba(52,211,153,0.18)' }}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    Active
                  </motion.div>
                </div>

                <div className="space-y-2.5 mb-5">
                  {[
                    { label: 'Plan',       value: useLicenseStore.getState().plan === 'monthly' ? 'Monthly ($4.99/mo)' : 'Yearly ($34/yr)' },
                    { label: 'Activated',  value: useLicenseStore.getState().activatedAt ? new Date(useLicenseStore.getState().activatedAt!).toLocaleDateString() : '—' },
                    { label: 'License key', value: useLicenseStore.getState().key ?? '—', mono: true },
                  ].map(({ label, value, mono }) => (
                    <div key={label} className="flex items-center gap-3 px-3 py-2 rounded-lg bg-white/[0.02]">
                      <span className="text-[11px] text-white/28 w-20 flex-shrink-0">{label}</span>
                      <span className={`text-[11px] text-white/55 ${mono ? 'font-mono' : ''}`}>{value}</span>
                    </div>
                  ))}
                </div>

                <motion.button
                  onClick={() => { useLicenseStore.getState().deactivate(); toast.info('License deactivated') }}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  className="text-[11px] text-red-400/50 hover:text-red-400/80 px-4 py-2 rounded-lg border border-red-900/20 hover:bg-red-950/20 transition-all"
                >
                  Deactivate license
                </motion.button>
              </div>
            </motion.div>
          )}

          {/* Not yet pro */}
          {!isPro && (
            <motion.div
              key="redeem"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="mb-8"
            >

              {/* Email contact card — hidden for now, code preserved */}
              {false && showEmailDialog && (
                <AnimatePresence>
                  <EmailContactCard
                    billing={billing}
                    onClose={() => setShowEmailDialog(false)}
                  />
                </AnimatePresence>
              )}

              {/* Redeem card */}
              <div
                className="rounded-2xl overflow-hidden"
                style={{
                  border: '1px solid rgba(139,92,246,0.2)',
                  background: 'linear-gradient(135deg, rgba(139,92,246,0.06) 0%, rgba(56,189,248,0.03) 100%)',
                }}
              >
                <div className="h-px bg-gradient-to-r from-transparent via-violet-400/30 to-transparent" />

                <div className="p-6">
                  {/* Header */}
                  <div className="flex items-center gap-3 mb-5">
                    <div
                      className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                      style={{ background: 'rgba(139,92,246,0.15)', border: '1px solid rgba(139,92,246,0.25)' }}
                    >
                      <Key size={15} className="text-violet-400" />
                    </div>
                    <div>
                      <h3 className="text-[15px] font-semibold text-white/80">Redeem your license key</h3>
                      <p className="text-[11px] text-white/30 mt-0.5">Each key is single-use and permanently unlocks Pro on this device</p>
                    </div>
                  </div>

                  {/* Key input row */}
                  <div className="flex gap-3 mb-3">
                    <div className="flex-1 relative">
                      <input
                        type="text"
                        value={licenseKey}
                        onChange={e => {
                          // Auto-format: uppercase and add dashes
                          const v = e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, '')
                          setLicenseKey(v)
                          if (activationError) clearError()
                        }}
                        onKeyDown={e => { if (e.key === 'Enter') handleActivate() }}
                        placeholder="TWIN-XXXX-XXXX-XXXX-XXXX"
                        maxLength={24}
                        spellCheck={false}
                        autoComplete="off"
                        className="w-full px-4 py-3 bg-white/[0.04] border rounded-xl text-[13px] font-mono text-white/75 placeholder:text-white/15 focus:outline-none transition-all"
                        style={{
                          borderColor: activationError
                            ? 'rgba(248,113,113,0.35)'
                            : licenseKey && !activationError
                              ? 'rgba(139,92,246,0.35)'
                              : 'rgba(255,255,255,0.08)',
                          background: activationError ? 'rgba(248,113,113,0.04)' : 'rgba(255,255,255,0.04)',
                        }}
                      />
                      {/* Key icon inside input */}
                      <Key
                        size={13}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/15 pointer-events-none"
                      />
                    </div>

                    <motion.button
                      onClick={handleActivate}
                      disabled={isActivating || !licenseKey.trim()}
                      whileHover={{ scale: 1.02, y: -0.5 }}
                      whileTap={{ scale: 0.96 }}
                      className="relative px-6 py-3 rounded-xl text-[13px] font-semibold overflow-hidden disabled:opacity-35 transition-opacity"
                      style={{
                        background: 'linear-gradient(135deg, rgba(109,40,217,0.9) 0%, rgba(139,92,246,1) 100%)',
                        boxShadow: isActivating || !licenseKey.trim() ? 'none' : '0 0 20px rgba(139,92,246,0.25)',
                        color: '#fff',
                        minWidth: 110,
                      }}
                    >
                      <motion.div
                        className="absolute inset-0 opacity-0 hover:opacity-100 pointer-events-none"
                        style={{ background: 'linear-gradient(105deg, transparent 30%, rgba(255,255,255,0.12) 50%, transparent 70%)' }}
                      />
                      <span className="relative z-10 flex items-center justify-center gap-2">
                        {isActivating ? (
                          <>
                            <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}>
                              <RefreshCw size={13} />
                            </motion.div>
                            Checking…
                          </>
                        ) : (
                          <>
                            <Sparkles size={12} />
                            Redeem
                          </>
                        )}
                      </span>
                    </motion.button>
                  </div>

                  {/* Error message */}
                  <AnimatePresence>
                    {activationError && (
                      <motion.div
                        initial={{ opacity: 0, y: -4, height: 0 }}
                        animate={{ opacity: 1, y: 0,  height: 'auto' }}
                        exit={{   opacity: 0, y: -4, height: 0 }}
                        className="flex items-start gap-2 px-3 py-2.5 rounded-lg mb-3"
                        style={{ background: 'rgba(248,113,113,0.06)', border: '1px solid rgba(248,113,113,0.15)' }}
                      >
                        <X size={12} className="text-red-400/70 mt-0.5 flex-shrink-0" />
                        <p className="text-[11px] text-red-400/80 leading-relaxed">{activationError}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Footer hint */}
                  <div className="flex items-center justify-end">
                    {/* "Contact us to purchase" link hidden — email flow disabled for now */}
                    {false && (
                      <p className="text-[11px] text-white/20">
                        No key yet?{' '}
                        <button
                          onClick={handleProCTA}
                          className="text-violet-400/60 hover:text-violet-400/90 transition-colors underline underline-offset-2"
                        >
                          Contact us to purchase
                        </button>
                      </p>
                    )}
                    <p className="text-[10px] text-white/15">One key · One device · Permanent</p>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

        </AnimatePresence>

        {/* Guarantees */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.55 }}
          className="grid grid-cols-3 gap-4"
        >
          {[
            { icon: Shield,   title: 'Data stays local',     desc: 'Memories stored on your device. Only inference calls reach NVIDIA — never your raw data.' },
            { icon: Lock,     title: 'Private by default',   desc: 'No personal data stored on external servers. AI processing via NVIDIA API.' },
            { icon: Zap,      title: 'Instant',        desc: 'License activated immediately. No waiting period.' },
          ].map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="rounded-xl p-4 text-center"
              style={{ border: '1px solid rgba(255,255,255,0.04)', background: 'rgba(255,255,255,0.01)' }}
            >
              <Icon size={16} className="text-white/18 mx-auto mb-2" />
              <p className="text-[12px] font-medium text-white/48 mb-1">{title}</p>
              <p className="text-[11px] text-white/22 leading-relaxed">{desc}</p>
            </div>
          ))}
        </motion.div>
      </div>

      {/* Footer — email contact line hidden for now, code preserved */}
      <div className="relative z-10 border-t border-white/[0.04] px-8 py-6 text-center text-[11px] text-white/18">
        {false && (
          <>
            Questions? Email{' '}
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="text-violet-400/50 hover:text-violet-400/80 transition-colors"
            >
              {CONTACT_EMAIL}
            </a>
            {' '}·{' '}
          </>
        )}
        AI-powered & private · Cancel anytime
      </div>
    </div>
  )
}
