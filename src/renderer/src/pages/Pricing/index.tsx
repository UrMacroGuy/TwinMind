import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Check, X, ArrowLeft, Sparkles, Shield, Zap,
  Brain, Eye, Network, Clock, Layers, Key, Target,
  ChevronRight, RefreshCw, Lock, MessageSquare, TrendingUp, Star, Mail
} from 'lucide-react'
import { useLicenseStore, PRICES, type BillingPeriod } from '@store/licenseStore'
import { useToast } from '@store/toastStore'
import WindowControls from '@components/ui/WindowControls'
import { detectCurrency, formatPrice, type CurrencyInfo } from '@renderer/lib/currency'

// ── Feature comparison data ─────────────────────────────────────────────
const FEATURE_ROWS = [
  { label: 'Memories',           free: '30 total',   pro: 'Unlimited',   lifetime: 'Unlimited',   icon: Clock         },
  { label: 'Projects',           free: '3 projects', pro: 'Unlimited',   lifetime: 'Unlimited',   icon: Layers        },
  { label: 'Self Model',         free: true,         pro: true,          lifetime: true,           icon: Brain         },
  { label: 'Reflections',        free: true,         pro: true,          lifetime: true,           icon: Clock         },
  { label: 'Dashboard',          free: true,         pro: true,          lifetime: true,           icon: Sparkles      },
  { label: 'Basic Insights',     free: '2 insights', pro: 'Unlimited',   lifetime: 'Unlimited',   icon: Brain         },
  { label: 'Reflect (AI Chat)',  free: false,        pro: true,          lifetime: true,           icon: MessageSquare },
  { label: 'Future Self Sim',    free: false,        pro: true,          lifetime: true,           icon: Zap           },
  { label: 'Past Self Sim',      free: false,        pro: true,          lifetime: true,           icon: RefreshCw     },
  { label: 'Mind Map',           free: false,        pro: true,          lifetime: true,           icon: Network       },
  { label: 'Blind Spots',        free: false,        pro: true,          lifetime: true,           icon: Eye           },
  { label: 'Goal Tracker',       free: false,        pro: true,          lifetime: true,           icon: Target        },
  { label: 'Insights Digest',    free: false,        pro: true,          lifetime: true,           icon: Sparkles      },
  { label: 'Data Export',        free: true,         pro: true,          lifetime: true,           icon: Shield        },
  { label: 'Local & Private',    free: true,         pro: true,          lifetime: true,           icon: Lock          },
  { label: 'All Future Updates', free: false,        pro: false,         lifetime: true,           icon: TrendingUp    },
]

function FeatureValue({ val, accent }: { val: boolean | string; accent: 'white' | 'violet' | 'amber' }) {
  if (val === true) {
    const cls = accent === 'amber' ? 'text-amber-400 mx-auto' : 'text-emerald-400 mx-auto'
    return <Check size={14} className={cls} />
  }
  if (val === false) return <X size={13} className="text-white/14 mx-auto" />
  return <span className="text-[11px] text-white/50">{val}</span>
}

// ── Billing toggle (monthly / yearly only) ────────────────────────────────────
function BillingToggle({
  value,
  onChange,
}: {
  value: 'monthly' | 'yearly'
  onChange: (v: 'monthly' | 'yearly') => void
}) {
  return (
    <div className="relative inline-flex items-center rounded-xl border border-white/[0.07] bg-white/[0.02] p-0.5 gap-0.5">
      {(['monthly', 'yearly'] as const).map(period => (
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
      <AnimatePresence>
        {value === 'yearly' && (
          <motion.span
            initial={{ opacity: 0, scale: 0.8, x: 6 }}
            animate={{ opacity: 1, scale: 1,   x: 0 }}
            exit={{    opacity: 0, scale: 0.8, x: 6 }}
            className="hidden sm:block absolute -right-20 text-[10px] font-semibold text-emerald-400 bg-emerald-400/10 border border-emerald-400/20 px-2.5 py-1 rounded-full whitespace-nowrap"
          >
            Save 58%
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  )
}

// ── Plan card (Free | Pro | Lifetime) ───────────────────────────────────────────────
type CardTier = 'free' | 'pro' | 'lifetime'

function PlanCard({
  tier,
  billing,
  isCurrentPlan,
  onSelect,
  currency,
}: {
  tier:          CardTier
  billing:       'monthly' | 'yearly'
  isCurrentPlan: boolean
  onSelect:      () => void
  currency:      CurrencyInfo
}) {
  const isFree     = tier === 'free'
  const isLifetime = tier === 'lifetime'
  const isINR      = currency.code === 'INR'

  let priceDisplay = `${currency.symbol}0`
  let periodLabel  = ''
  let priceNote    = 'Free forever, no credit card'

  if (tier === 'pro') {
    if (billing === 'monthly') {
      priceDisplay = formatPrice(PRICES.monthly, currency)
      periodLabel  = '/mo'
      priceNote    = isINR
        ? 'Billed monthly, cancel anytime'
        : `Approx. · charged ₹${PRICES.monthly} INR/month`
    } else {
      priceDisplay = formatPrice(PRICES.yearly, currency)
      periodLabel  = '/yr'
      priceNote    = isINR
        ? `₹${Math.round(PRICES.yearly / 12)}/month billed annually`
        : `~${formatPrice(Math.round(PRICES.yearly / 12), currency)}/mo · charged ₹${PRICES.yearly} INR/yr`
    }
  } else if (isLifetime) {
    priceDisplay = formatPrice(PRICES.lifetime, currency)
    priceNote    = isINR
      ? 'Pay once, own forever'
      : `Approx. · one-time charge of ₹${PRICES.lifetime} INR`
  }

  const features: Array<{ text: string; highlight?: boolean }> = isFree
    ? [
        { text: '30 reflections' },
        { text: '3 projects' },
        { text: 'Self model & insights' },
        { text: 'Reflections timeline' },
        { text: 'Data export' },
        { text: '100% local & private' },
      ]
    : tier === 'pro'
      ? [
          { text: 'Everything in Free', highlight: true },
          { text: 'Unlimited reflections & projects' },
          { text: 'Reflect (AI conversation)' },
          { text: 'Future & Past Self simulator' },
          { text: 'Mind map' },
          { text: 'Blind spot detection' },
          { text: 'Goal tracker' },
          { text: 'Insights digest' },
          { text: 'Advanced insights' },
        ]
      : [
          { text: 'Everything in Pro', highlight: true },
          { text: 'Pay once, never again' },
          { text: 'All future updates free' },
          { text: 'Founder status' },
          { text: 'Priority support' },
        ]

  const cardStyle = isFree
    ? { background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)' }
    : tier === 'pro'
      ? {
          background: 'linear-gradient(135deg, rgba(139,92,246,0.12) 0%, rgba(56,189,248,0.06) 100%)',
          border:     '1px solid rgba(139,92,246,0.3)',
          boxShadow:  '0 0 40px rgba(139,92,246,0.1), inset 0 1px 0 rgba(255,255,255,0.06)',
        }
      : {
          background: 'linear-gradient(135deg, rgba(251,191,36,0.1) 0%, rgba(245,158,11,0.05) 100%)',
          border:     '1px solid rgba(251,191,36,0.28)',
          boxShadow:  '0 0 40px rgba(251,191,36,0.08), inset 0 1px 0 rgba(255,255,255,0.06)',
        }

  const topLineColor = tier === 'pro'
    ? 'linear-gradient(90deg, transparent, rgba(139,92,246,0.5), transparent)'
    : 'linear-gradient(90deg, transparent, rgba(251,191,36,0.5), transparent)'
  const orbColor = tier === 'pro'
    ? 'radial-gradient(ellipse, rgba(139,92,246,0.18) 0%, transparent 70%)'
    : 'radial-gradient(ellipse, rgba(251,191,36,0.14) 0%, transparent 70%)'
  const checkBg = isFree
    ? { background: 'rgba(255,255,255,0.06)' }
    : tier === 'pro'
      ? { background: 'rgba(139,92,246,0.2)', border: '1px solid rgba(139,92,246,0.3)' }
      : { background: 'rgba(251,191,36,0.15)', border: '1px solid rgba(251,191,36,0.3)' }
  const checkColor = isFree ? 'text-white/35' : tier === 'pro' ? 'text-violet-400' : 'text-amber-400'
  const titleColor = isFree ? 'text-white/38' : tier === 'pro' ? 'text-violet-300/80' : 'text-amber-300/80'
  const ctaStyle = isFree
    ? { border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.04)', color: 'rgba(255,255,255,0.6)' }
    : tier === 'pro'
      ? {
          background: 'linear-gradient(135deg, rgba(109,40,217,0.9) 0%, rgba(139,92,246,1) 50%, rgba(56,189,248,0.75) 100%)',
          boxShadow:  '0 0 24px rgba(139,92,246,0.25)',
          color:      '#fff',
        }
      : {
          background: 'linear-gradient(135deg, rgba(180,83,9,0.9) 0%, rgba(251,191,36,1) 50%, rgba(245,158,11,0.85) 100%)',
          boxShadow:  '0 0 24px rgba(251,191,36,0.2)',
          color:      '#0a0a0a',
        }
  const ctaText = isFree ? 'Start for free' : tier === 'pro' ? 'Upgrade to Pro' : 'Get Lifetime Access'

  return (
    <motion.div layout className="relative rounded-2xl p-5 md:p-6 overflow-hidden flex flex-col" style={cardStyle}>
      {!isFree && (
        <div className="absolute -top-20 left-1/2 -translate-x-1/2 w-64 h-40 pointer-events-none"
          style={{ background: orbColor }} />
      )}
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/[0.08] to-transparent" />
      {!isFree && (
        <div className="absolute top-0 left-0 right-0 h-px" style={{ background: topLineColor }} />
      )}
      {!isFree && (
        <div className="absolute top-4 right-4">
          <motion.div
            animate={{ opacity: [0.7, 1, 0.7] }}
            transition={{ duration: 2.5, repeat: Infinity }}
            className="flex items-center gap-1 px-2.5 py-1 rounded-full text-[9px] font-bold uppercase tracking-wider"
            style={tier === 'pro'
              ? { background: 'linear-gradient(135deg, rgba(139,92,246,0.25) 0%, rgba(56,189,248,0.15) 100%)', border: '1px solid rgba(139,92,246,0.3)', color: 'rgba(196,181,253,0.9)' }
              : { background: 'linear-gradient(135deg, rgba(251,191,36,0.2) 0%, rgba(245,158,11,0.1) 100%)',   border: '1px solid rgba(251,191,36,0.35)', color: 'rgba(252,211,77,0.9)'  }
            }
          >
            {tier === 'pro' ? <Sparkles size={8} /> : <Star size={8} />}
            {tier === 'pro' ? 'Most Popular' : "Founder's Deal"}
          </motion.div>
        </div>
      )}
      <div className="mb-6">
        <h3 className={`text-[13px] font-semibold uppercase tracking-widest mb-4 ${titleColor}`}>
          {isFree ? 'Free' : tier === 'pro' ? 'Pro' : 'Lifetime'}
        </h3>
        <div className="flex items-end gap-1.5 mb-1">
          <AnimatePresence mode="wait">
            <motion.span
              key={`${tier}-${billing}`}
              initial={{ opacity: 0, y: 8  }}
              animate={{ opacity: 1, y: 0  }}
              exit={{    opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="text-[42px] font-bold tracking-tight text-white/85"
            >
              {priceDisplay}
            </motion.span>
          </AnimatePresence>
          {periodLabel && <span className="text-[13px] text-white/28 mb-2">{periodLabel}</span>}
          {isLifetime   && <span className="text-[12px] text-white/28 mb-2">one-time</span>}
        </div>
        <p className="text-[12px] text-white/28">{priceNote}</p>
      </div>
      <ul className="space-y-2.5 flex-1 mb-7">
        {features.map(({ text, highlight }, i) => (
          <motion.li
            key={text}
            initial={{ opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0  }}
            transition={{ delay: 0.04 + i * 0.035 }}
            className="flex items-start gap-2.5"
          >
            <div className="w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5" style={checkBg}>
              <Check size={9} className={checkColor} />
            </div>
            <span className={`text-[12px] leading-relaxed ${highlight ? 'text-white/60 font-medium' : 'text-white/42'}`}>
              {text}
            </span>
          </motion.li>
        ))}
      </ul>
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
          style={ctaStyle}
        >
          {!isFree && (
            <motion.div
              className="absolute inset-0 opacity-0 group-hover:opacity-100 pointer-events-none"
              style={{ background: 'linear-gradient(105deg, transparent 30%, rgba(255,255,255,0.14) 50%, transparent 70%)' }}
            />
          )}
          <span className="relative z-10 flex items-center justify-center gap-2">
            {ctaText}
            <ChevronRight size={14} />
          </span>
        </motion.button>
      )}
    </motion.div>
  )
}

// ── Main ─────────────────────────────────────────────────────────────────────────────
export default function Pricing() {
  const navigate = useNavigate()
  const toast    = useToast()
  const { tier, plan, isPro, activate, isActivating, activationError, clearError } = useLicenseStore()

  const [billing,         setBilling]         = useState<'monthly' | 'yearly'>('yearly')
  const [selectedBilling, setSelectedBilling] = useState<BillingPeriod>('yearly')
  const [licenseKey,      setLicenseKey]      = useState('')

  const currency = useMemo(() => detectCurrency(), [])

  const currentPlan = {
    free:     !isPro,
    pro:      isPro && plan !== 'lifetime',
    lifetime: isPro && plan === 'lifetime',
  }

  const activePlanLabel =
    plan === 'monthly'  ? `Monthly — ${formatPrice(PRICES.monthly, currency)}/mo`           :
    plan === 'yearly'   ? `Yearly — ${formatPrice(PRICES.yearly, currency)}/yr`             :
    plan === 'lifetime' ? `Lifetime — ${formatPrice(PRICES.lifetime, currency)} (one-time)` :
    '—'

  const handleProCTA = () => {
    setSelectedBilling(billing)
    setTimeout(() => {
      document.getElementById('purchase-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 100)
  }
  const handleLifetimeCTA = () => {
    setSelectedBilling('lifetime')
    setTimeout(() => {
      document.getElementById('purchase-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 100)
  }
  const handleActivate = async () => {
    if (!licenseKey.trim()) return
    clearError()
    const ok = await activate(licenseKey)
    if (ok) {
      toast.success('License activated! Welcome to Orivane Pro.')
      setTimeout(() => navigate('/dashboard'), 1500)
    }
  }

  const redeemLabel =
    selectedBilling === 'lifetime' ? `Lifetime Access — ${formatPrice(PRICES.lifetime, currency)} one-time` :
    selectedBilling === 'monthly'  ? `Pro Monthly — ${formatPrice(PRICES.monthly, currency)}/mo`            :
                                     `Pro Yearly — ${formatPrice(PRICES.yearly, currency)}/yr`
  const isAmber = selectedBilling === 'lifetime'

  const emailHref = useMemo(() => {
    const planName = selectedBilling === 'lifetime' ? 'Lifetime' : selectedBilling === 'monthly' ? 'Pro Monthly' : 'Pro Yearly'
    const price    = selectedBilling === 'lifetime'
      ? formatPrice(PRICES.lifetime, currency)
      : selectedBilling === 'monthly'
        ? formatPrice(PRICES.monthly, currency)
        : formatPrice(PRICES.yearly, currency)
    const subject = encodeURIComponent('Orivane Pro License – Purchase Request')
    const body    = encodeURIComponent(
      `Hi,\n\nI'd like to purchase a Orivane Pro license.\n\nPlan: ${planName} (${price})\n\nPlease send me payment details.\n\nThanks`
    )
    return `mailto:pratyushdave80@gmail.com?subject=${subject}&body=${body}`
  }, [selectedBilling, currency])

  return (
    <div className="h-full overflow-y-auto bg-[#060606] text-white flex flex-col relative" style={{ minHeight: '100%' }}>
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <motion.div
          className="absolute -top-48 left-1/4 w-[600px] h-[600px] rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(139,92,246,0.09) 0%, transparent 65%)' }}
          animate={{ scale: [1, 1.1, 1] }}
          transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute bottom-0 right-1/4 w-[500px] h-[500px] rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(251,191,36,0.05) 0%, transparent 65%)' }}
          animate={{ scale: [1, 1.12, 1] }}
          transition={{ duration: 28, repeat: Infinity, ease: 'easeInOut', delay: 10 }}
        />
      </div>

      {/* Header — Back + Logo + Window controls */}
      <div className="relative z-20 flex items-center justify-between px-4 md:px-6 py-4 drag-region"
        style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
        <motion.button onClick={() => navigate(-1)} whileHover={{ x: -2 }}
          className="flex items-center gap-1.5 text-[13px] text-white/35 hover:text-white/65 transition-colors no-drag">
          <ArrowLeft size={14} />
          Back
        </motion.button>
        <div className="flex items-center gap-2 no-drag">
          <div className="w-6 h-6 rounded-lg flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, rgba(139,92,246,0.3) 0%, rgba(56,189,248,0.15) 100%)', border: '1px solid rgba(139,92,246,0.3)' }}>
            <span className="text-[10px] font-bold"
              style={{ background: 'linear-gradient(135deg, #c4b5fd, #7dd3fc)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              T
            </span>
          </div>
          <span className="text-[13px] font-semibold text-white/65">Orivane</span>
        </div>
        {/* Window controls — desktop only */}
        <div className="hidden sm:flex items-center gap-2 no-drag">
          <WindowControls variant="light" />
        </div>
        {/* Mobile: empty spacer to keep logo centred */}
        <div className="sm:hidden w-[52px]" />
      </div>

      <div className="relative z-10 flex-1 px-4 py-8 md:px-8 md:py-14 max-w-[1080px] mx-auto w-full">

        {/* Title */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="text-center mb-8 md:mb-10">
          <motion.div initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1 }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full mb-4 md:mb-5"
            style={{ background: 'rgba(139,92,246,0.08)', border: '1px solid rgba(139,92,246,0.2)' }}>
            <Sparkles size={10} className="text-violet-400" />
            <span className="text-[11px] text-violet-300/75 font-medium">Simple, honest pricing</span>
          </motion.div>
          <h1 className="text-[28px] md:text-[38px] font-bold tracking-tight text-white/85 mb-3">Choose your plan</h1>
          <p className="text-[14px] md:text-[15px] text-white/30 max-w-[400px] mx-auto">Start free. Upgrade when you need more power.</p>
        </motion.div>

        {/* Launch pricing banner */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18 }} className="flex items-center justify-center mb-6 md:mb-8">
          <div className="flex items-center gap-2 md:gap-2.5 px-3 md:px-4 py-2 rounded-full"
            style={{ background: 'linear-gradient(90deg, rgba(251,191,36,0.08), rgba(245,158,11,0.04))', border: '1px solid rgba(251,191,36,0.2)' }}>
            <TrendingUp size={11} className="text-amber-400/70 flex-shrink-0" />
            <span className="text-[10px] md:text-[11px] text-amber-300/65 font-medium">
              <span className="hidden sm:inline">Launch pricing — rates increase after the first 1,000 users</span>
              <span className="sm:hidden">Launch pricing — limited time</span>
            </span>
            <motion.div animate={{ opacity: [0.5, 1, 0.5] }} transition={{ duration: 1.8, repeat: Infinity }}
              className="w-1.5 h-1.5 rounded-full bg-amber-400/60 flex-shrink-0" />
          </div>
        </motion.div>

        {/* Billing toggle */}
        <div className="flex items-center justify-center gap-3 mb-8 md:mb-10">
          <span className="text-[12px] text-white/22">Pro billing:</span>
          <BillingToggle value={billing} onChange={setBilling} />
        </div>

        {/* Plan cards — stacked on mobile, 3-col on desktop */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.22, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-5 mb-10 md:mb-16">
          <PlanCard tier="free"     billing={billing} isCurrentPlan={currentPlan.free}     onSelect={() => navigate('/dashboard')} currency={currency} />
          <PlanCard tier="pro"      billing={billing} isCurrentPlan={currentPlan.pro}      onSelect={handleProCTA}                  currency={currency} />
          <PlanCard tier="lifetime" billing={billing} isCurrentPlan={currentPlan.lifetime} onSelect={handleLifetimeCTA}             currency={currency} />
        </motion.div>

        {/* Feature comparison table — horizontally scrollable on mobile */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.38 }}
          className="rounded-2xl overflow-hidden mb-10 md:mb-12"
          style={{ border: '1px solid rgba(255,255,255,0.05)', background: 'rgba(255,255,255,0.015)' }}>
          <div className="overflow-x-auto">
            <div style={{ minWidth: 380 }}>
              <div className="grid grid-cols-[1fr_70px_70px_80px] md:grid-cols-[1fr_90px_90px_100px] px-4 md:px-6 py-4 border-b border-white/[0.04]">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-white/20">Feature</span>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-white/20 text-center">Free</span>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-violet-400/60 text-center">Pro</span>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-400/60 text-center">Lifetime</span>
              </div>
              {FEATURE_ROWS.map(({ label, free, pro, lifetime, icon: Icon }, i) => (
                <div key={label}
                  className={`grid grid-cols-[1fr_70px_70px_80px] md:grid-cols-[1fr_90px_90px_100px] px-4 md:px-6 py-3 items-center
                    ${i < FEATURE_ROWS.length - 1 ? 'border-b border-white/[0.03]' : ''}
                    hover:bg-white/[0.012] transition-colors`}>
                  <div className="flex items-center gap-2 md:gap-2.5">
                    <Icon size={11} className="text-white/18 flex-shrink-0" />
                    <span className="text-[11px] md:text-[12px] text-white/42">{label}</span>
                  </div>
                  <div className="text-center"><FeatureValue val={free}     accent="white"  /></div>
                  <div className="text-center"><FeatureValue val={pro}      accent="violet" /></div>
                  <div className="text-center"><FeatureValue val={lifetime} accent="amber"  /></div>
                </div>
              ))}
            </div>
          </div>
        </motion.div>

        <div id="purchase-section" />

        <AnimatePresence mode="wait">
          {isPro && (
            <motion.div key="active" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
              className="mb-8 rounded-2xl overflow-hidden"
              style={{ border: '1px solid rgba(52,211,153,0.22)', background: 'linear-gradient(135deg, rgba(52,211,153,0.06) 0%, rgba(16,185,129,0.03) 100%)' }}>
              <div className="h-px bg-gradient-to-r from-transparent via-emerald-400/40 to-transparent" />
              <div className="p-6">
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                    style={{ background: 'rgba(52,211,153,0.12)', border: '1px solid rgba(52,211,153,0.22)' }}>
                    <Check size={16} className="text-emerald-400" />
                  </div>
                  <div>
                    <h3 className="text-[14px] font-semibold text-white/80">Pro license active</h3>
                    <p className="text-[11px] text-white/30 mt-0.5">All features unlocked on this device</p>
                  </div>
                  <motion.div animate={{ opacity: [0.5, 1, 0.5] }} transition={{ duration: 2, repeat: Infinity }}
                    className="ml-auto flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold text-emerald-400"
                    style={{ background: 'rgba(52,211,153,0.1)', border: '1px solid rgba(52,211,153,0.18)' }}>
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    Active
                  </motion.div>
                </div>
                <div className="space-y-2.5 mb-5">
                  {[
                    { label: 'Plan',        value: activePlanLabel },
                    { label: 'Activated',   value: useLicenseStore.getState().activatedAt ? new Date(useLicenseStore.getState().activatedAt!).toLocaleDateString() : '—' },
                    { label: 'License key', value: useLicenseStore.getState().key ?? '—', mono: true },
                  ].map(({ label, value, mono }) => (
                    <div key={label} className="flex items-center gap-3 px-3 py-2 rounded-lg bg-white/[0.02]">
                      <span className="text-[11px] text-white/28 w-24 flex-shrink-0">{label}</span>
                      <span className={`text-[11px] text-white/55 ${mono ? 'font-mono' : ''}`}>{value}</span>
                    </div>
                  ))}
                </div>
                <motion.button
                  onClick={() => { useLicenseStore.getState().deactivate(); toast.info('License deactivated') }}
                  whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                  className="text-[11px] text-red-400/50 hover:text-red-400/80 px-4 py-2 rounded-lg border border-red-900/20 hover:bg-red-950/20 transition-all">
                  Deactivate license
                </motion.button>
              </div>
            </motion.div>
          )}

          {!isPro && (
            <motion.div key="redeem" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="mb-8">
              <div className="rounded-2xl overflow-hidden"
                style={{
                  border:     isAmber ? '1px solid rgba(251,191,36,0.22)'  : '1px solid rgba(139,92,246,0.2)',
                  background: isAmber
                    ? 'linear-gradient(135deg, rgba(251,191,36,0.07) 0%, rgba(245,158,11,0.03) 100%)'
                    : 'linear-gradient(135deg, rgba(139,92,246,0.06) 0%, rgba(56,189,248,0.03) 100%)',
                }}>
                <div className="h-px" style={{ background: isAmber
                  ? 'linear-gradient(90deg, transparent, rgba(251,191,36,0.4), transparent)'
                  : 'linear-gradient(90deg, transparent, rgba(139,92,246,0.35), transparent)' }} />
                <div className="p-6">
                  <div className="flex items-center gap-3 mb-5">
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                      style={isAmber
                        ? { background: 'rgba(251,191,36,0.12)', border: '1px solid rgba(251,191,36,0.25)' }
                        : { background: 'rgba(139,92,246,0.15)', border: '1px solid rgba(139,92,246,0.25)' }}>
                      <Key size={15} className={isAmber ? 'text-amber-400' : 'text-violet-400'} />
                    </div>
                    <div>
                      <h3 className="text-[15px] font-semibold text-white/80">Redeem your license key</h3>
                      <p className="text-[11px] text-white/30 mt-0.5">{redeemLabel}</p>
                    </div>
                  </div>

                  <div className="flex gap-2 mb-5 flex-wrap">
                    {(['monthly', 'yearly', 'lifetime'] as BillingPeriod[]).map(p => {
                      const label =
                        p === 'monthly'  ? `Monthly · ${formatPrice(PRICES.monthly, currency)}/mo` :
                        p === 'yearly'   ? `Yearly · ${formatPrice(PRICES.yearly, currency)}/yr`   :
                                           `Lifetime · ${formatPrice(PRICES.lifetime, currency)}`
                      const active = selectedBilling === p
                      const isLt   = p === 'lifetime'
                      return (
                        <button key={p} onClick={() => setSelectedBilling(p)}
                          className="px-3 py-1.5 rounded-lg text-[11px] font-medium transition-all"
                          style={active
                            ? isLt
                              ? { background: 'rgba(251,191,36,0.12)', border: '1px solid rgba(251,191,36,0.3)',  color: 'rgba(252,211,77,0.9)'   }
                              : { background: 'rgba(139,92,246,0.15)', border: '1px solid rgba(139,92,246,0.3)', color: 'rgba(196,181,253,0.9)'  }
                            : { background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.28)' }
                          }>{label}</button>
                      )
                    })}
                  </div>

                  {/* Email to purchase */}
                  <motion.a
                    href={emailHref}
                    whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}
                    className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl text-[12px] font-medium mb-3 transition-all"
                    style={isAmber
                      ? { border: '1px solid rgba(251,191,36,0.18)', background: 'rgba(251,191,36,0.04)', color: 'rgba(252,211,77,0.6)' }
                      : { border: '1px solid rgba(139,92,246,0.18)', background: 'rgba(139,92,246,0.04)', color: 'rgba(196,181,253,0.6)' }
                    }
                  >
                    <Mail size={12} />
                    Email to purchase — pratyushdave80@gmail.com
                  </motion.a>

                  <div className="flex items-center gap-3 mb-4">
                    <div className="flex-1 h-px" style={{ background: 'rgba(255,255,255,0.05)' }} />
                    <span className="text-[10px] text-white/18 flex-shrink-0">already have a key?</span>
                    <div className="flex-1 h-px" style={{ background: 'rgba(255,255,255,0.05)' }} />
                  </div>

                  <div className="flex gap-3 mb-3">
                    <div className="flex-1 relative">
                      <input type="text" value={licenseKey}
                        onChange={e => { const v = e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ''); setLicenseKey(v); if (activationError) clearError() }}
                        onKeyDown={e => { if (e.key === 'Enter') handleActivate() }}
                        placeholder="TWIN-XXXX-XXXX-XXXX-XXXX" maxLength={24} spellCheck={false} autoComplete="off"
                        className="w-full px-4 py-3 bg-white/[0.04] border rounded-xl text-[13px] font-mono text-white/75 placeholder:text-white/15 focus:outline-none transition-all"
                        style={{
                          borderColor: activationError ? 'rgba(248,113,113,0.35)' : licenseKey && !activationError ? (isAmber ? 'rgba(251,191,36,0.35)' : 'rgba(139,92,246,0.35)') : 'rgba(255,255,255,0.08)',
                          background: activationError ? 'rgba(248,113,113,0.04)' : 'rgba(255,255,255,0.04)',
                        }} />
                      <Key size={13} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/15 pointer-events-none" />
                    </div>
                    <motion.button onClick={handleActivate} disabled={isActivating || !licenseKey.trim()}
                      whileHover={{ scale: 1.02, y: -0.5 }} whileTap={{ scale: 0.96 }}
                      className="relative px-6 py-3 rounded-xl text-[13px] font-semibold overflow-hidden disabled:opacity-35 transition-opacity"
                      style={{
                        background: isAmber ? 'linear-gradient(135deg, rgba(180,83,9,0.9) 0%, rgba(251,191,36,1) 100%)' : 'linear-gradient(135deg, rgba(109,40,217,0.9) 0%, rgba(139,92,246,1) 100%)',
                        boxShadow: isActivating || !licenseKey.trim() ? 'none' : isAmber ? '0 0 20px rgba(251,191,36,0.22)' : '0 0 20px rgba(139,92,246,0.25)',
                        color: isAmber ? '#0a0a0a' : '#fff', minWidth: 110,
                      }}>
                      <span className="relative z-10 flex items-center justify-center gap-2">
                        {isActivating ? (
                          <><motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}><RefreshCw size={13} /></motion.div>Checking…</>
                        ) : (
                          <><Sparkles size={12} />Redeem</>
                        )}
                      </span>
                    </motion.button>
                  </div>

                  <AnimatePresence>
                    {activationError && (
                      <motion.div initial={{ opacity: 0, y: -4, height: 0 }} animate={{ opacity: 1, y: 0, height: 'auto' }} exit={{ opacity: 0, y: -4, height: 0 }}
                        className="flex items-start gap-2 px-3 py-2.5 rounded-lg mb-3"
                        style={{ background: 'rgba(248,113,113,0.06)', border: '1px solid rgba(248,113,113,0.15)' }}>
                        <X size={12} className="text-red-400/70 mt-0.5 flex-shrink-0" />
                        <p className="text-[11px] text-red-400/80 leading-relaxed">{activationError}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                  <p className="text-[10px] text-white/15 text-right mt-2">One key · One device · Permanent</p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.52 }} className="grid grid-cols-1 sm:grid-cols-3 gap-3 md:gap-4">
          {[
            { icon: Shield,     title: '100% Private',  desc: 'All data lives on your device. Nothing is ever uploaded.' },
            { icon: Lock,       title: 'Offline-first', desc: 'Works without internet. Your model never needs a server.' },
            { icon: TrendingUp, title: 'Early Pricing', desc: 'Lock in the launch rate. Price rises after 1,000 users.' },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="rounded-xl p-4 text-center"
              style={{ border: '1px solid rgba(255,255,255,0.04)', background: 'rgba(255,255,255,0.01)' }}>
              <Icon size={16} className="text-white/18 mx-auto mb-2" />
              <p className="text-[12px] font-medium text-white/45 mb-1">{title}</p>
              <p className="text-[11px] text-white/22 leading-relaxed">{desc}</p>
            </div>
          ))}
        </motion.div>

      </div>

      <div className="relative z-10 border-t border-white/[0.04] px-4 md:px-8 py-5 text-center text-[11px] text-white/18">
        100% local &amp; private · Cancel Pro anytime · Lifetime is forever
      </div>
    </div>
  )
}
