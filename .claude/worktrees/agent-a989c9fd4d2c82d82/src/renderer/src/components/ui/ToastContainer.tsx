import { motion, AnimatePresence } from 'framer-motion'
import { CheckCircle2, XCircle, Info, AlertTriangle, X } from 'lucide-react'
import { useToastStore, type Toast } from '@store/toastStore'

const ICONS = {
  success: CheckCircle2,
  error:   XCircle,
  info:    Info,
  warning: AlertTriangle,
}

const COLORS = {
  success: 'text-emerald-400',
  error:   'text-red-400',
  info:    'text-white/55',
  warning: 'text-amber-400',
}

const BARS = {
  success: 'bg-emerald-400/40',
  error:   'bg-red-400/40',
  info:    'bg-white/20',
  warning: 'bg-amber-400/40',
}

function ToastItem({ toast }: { toast: Toast }) {
  const remove = useToastStore(s => s.removeToast)
  const Icon   = ICONS[toast.type]

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: 52, scale: 0.92 }}
      animate={{ opacity: 1, x: 0,  scale: 1    }}
      exit={{    opacity: 0, x: 52, scale: 0.94 }}
      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
      className="relative flex items-start gap-3 min-w-[260px] max-w-[340px] rounded-xl
                 bg-[#0e0e0e]/96 border border-white/[0.08] shadow-modal
                 backdrop-blur-[16px] px-4 py-3 overflow-hidden pointer-events-auto"
    >
      {/* Top shimmer */}
      <div className="pointer-events-none absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/[0.07] to-transparent" />

      <Icon size={14} className={`${COLORS[toast.type]} flex-shrink-0 mt-0.5`} />

      <p className="flex-1 text-[12px] text-white/65 leading-relaxed">{toast.message}</p>

      <button
        onClick={() => remove(toast.id)}
        className="flex-shrink-0 mt-0.5 text-white/20 hover:text-white/50 transition-colors"
      >
        <X size={12} />
      </button>

      {/* Bottom progress drain bar */}
      <motion.div
        className={`absolute bottom-0 left-0 h-[2px] rounded-full ${BARS[toast.type]}`}
        initial={{ width: '100%' }}
        animate={{ width: '0%' }}
        transition={{ duration: (toast.duration ?? 3500) / 1000, ease: 'linear' }}
      />
    </motion.div>
  )
}

export default function ToastContainer() {
  const toasts = useToastStore(s => s.toasts)

  return (
    <div className="fixed bottom-5 right-5 z-[9500] flex flex-col gap-2 items-end pointer-events-none">
      <AnimatePresence mode="popLayout">
        {toasts.map(t => (
          <ToastItem key={t.id} toast={t} />
        ))}
      </AnimatePresence>
    </div>
  )
}
