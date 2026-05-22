import { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Lock, Sparkles, ArrowRight } from 'lucide-react'
import { useLicenseStore, type ProFeature } from '@store/licenseStore'

interface ProGateProps {
  feature:     ProFeature
  title:       string
  description: string
  icon?:       ReactNode
  children:    ReactNode
}

const FEATURE_LABELS: Record<ProFeature, string> = {
  future_self:          'Future Self Simulator',
  past_self:            'Past Self Simulator',
  knowledge_graph:      'Knowledge Graph',
  blind_spots_full:     'Blind Spot Detection',
  goal_tracker:         'Goal Tracker',
  advanced_insights:    'Advanced Insights',
  unlimited_memories:   'Unlimited Memories',
  unlimited_projects:   'Unlimited Projects',
  twin_chat:            'Chat with Your Twin',
}

export default function ProGate({ feature, title, description, icon, children }: ProGateProps) {
  const canUse   = useLicenseStore(s => s.canUse)
  const navigate = useNavigate()

  if (canUse(feature)) return <>{children}</>

  return (
    <div className="h-full flex items-center justify-center p-8">
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 20 }}
        animate={{ opacity: 1, scale: 1,    y: 0  }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="max-w-sm w-full text-center select-none"
      >
        {/* Orb */}
        <div className="relative w-28 h-28 mx-auto mb-8">
          {/* Outer glow */}
          <motion.div
            className="absolute inset-0 rounded-full"
            style={{ background: 'radial-gradient(circle, rgba(139,92,246,0.22) 0%, transparent 70%)' }}
            animate={{ scale: [1, 1.18, 1], opacity: [0.6, 1, 0.6] }}
            transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
          />
          {/* Rotating ring */}
          <motion.div
            className="absolute rounded-full"
            style={{ inset: '-6px', border: '1px dashed rgba(139,92,246,0.22)' }}
            animate={{ rotate: 360 }}
            transition={{ duration: 14, repeat: Infinity, ease: 'linear' }}
          />
          {/* Pulsing rings */}
          {[0, 1, 2].map(i => (
            <motion.div
              key={i}
              className="absolute rounded-full"
              style={{ inset: `${i * 10}px`, border: `1px solid rgba(139,92,246,${0.14 - i * 0.04})` }}
              animate={{ opacity: [0.3, 0.8, 0.3], scale: [1, 1 + i * 0.01, 1] }}
              transition={{ duration: 3 + i * 0.5, repeat: Infinity, delay: i * 0.6, ease: 'easeInOut' }}
            />
          ))}
          {/* Lock icon */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center"
              style={{
                background: 'linear-gradient(135deg, rgba(139,92,246,0.2) 0%, rgba(56,189,248,0.1) 100%)',
                border: '1px solid rgba(139,92,246,0.3)',
              }}
            >
              {icon ?? <Lock size={20} className="text-violet-400/80" />}
            </div>
          </div>
        </div>

        {/* Pro badge */}
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full mb-4"
          style={{
            background: 'linear-gradient(135deg, rgba(139,92,246,0.15) 0%, rgba(56,189,248,0.1) 100%)',
            border: '1px solid rgba(139,92,246,0.25)',
          }}
        >
          <Sparkles size={10} className="text-violet-400" />
          <span className="text-[10px] font-semibold text-violet-300/80 tracking-wide uppercase">Pro Feature</span>
        </motion.div>

        <motion.h3
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.14 }}
          className="text-[18px] font-semibold text-white/80 mb-3 tracking-tight"
        >
          {title}
        </motion.h3>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.18 }}
          className="text-[13px] text-white/32 leading-relaxed mb-8"
        >
          {description}
        </motion.p>

        {/* CTA */}
        <motion.button
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.24 }}
          onClick={() => navigate('/pricing')}
          whileHover={{ scale: 1.03, y: -1 }}
          whileTap={{ scale: 0.97 }}
          className="group relative w-full py-3 px-6 rounded-xl text-[13px] font-semibold text-white/90 overflow-hidden"
          style={{
            background: 'linear-gradient(135deg, rgba(109,40,217,0.85) 0%, rgba(139,92,246,0.95) 50%, rgba(56,189,248,0.7) 100%)',
            boxShadow: '0 0 24px rgba(139,92,246,0.25), 0 4px 12px rgba(0,0,0,0.4)',
          }}
        >
          {/* Shimmer */}
          <motion.div
            className="absolute inset-0 opacity-0 group-hover:opacity-100 pointer-events-none"
            style={{ background: 'linear-gradient(105deg, transparent 35%, rgba(255,255,255,0.12) 50%, transparent 65%)' }}
            transition={{ duration: 0.3 }}
          />
          <span className="relative z-10 flex items-center justify-center gap-2">
            Unlock {FEATURE_LABELS[feature]}
            <ArrowRight size={14} />
          </span>
        </motion.button>

        <motion.button
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          onClick={() => navigate(-1)}
          className="mt-3 text-[11px] text-white/22 hover:text-white/45 transition-colors"
        >
          Go back
        </motion.button>
      </motion.div>
    </div>
  )
}
