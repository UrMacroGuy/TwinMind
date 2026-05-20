import { ReactNode, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { X } from 'lucide-react'

interface ModalProps {
  open: boolean
  onClose: () => void
  title?: string
  children: ReactNode
  width?: 'sm' | 'md' | 'lg' | 'xl'
}

const widths = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl'
}

export default function Modal({ open, onClose, title, children, width = 'md' }: ModalProps) {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    if (open) document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [open, onClose])

  // Portal to document.body — keeps the modal outside any CSS-transformed
  // ancestor (Framer Motion layout wrappers), which would otherwise trap
  // position:fixed children and break backdrop + click handling.
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 no-drag"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
        >
          {/* Backdrop with radial glow behind modal */}
          <motion.div
            className="absolute inset-0"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="absolute inset-0 bg-black/70 backdrop-blur-[6px]" />
            {/* Radial glow behind modal */}
            <motion.div
              className="absolute inset-0 flex items-center justify-center pointer-events-none"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.3 }}
            >
              <div
                className="w-[600px] h-[400px] rounded-full"
                style={{
                  background: 'radial-gradient(ellipse, rgba(139,92,246,0.08) 0%, rgba(56,189,248,0.035) 45%, transparent 70%)'
                }}
              />
            </motion.div>
          </motion.div>

          {/* Panel */}
          <motion.div
            className={`
              relative z-10 w-full ${widths[width]}
              bg-[#0d0d0d] border border-white/[0.09] rounded-2xl
              shadow-2xl flex flex-col max-h-[88vh]
            `}
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1,    y: 0  }}
            exit={{    opacity: 0, scale: 0.96, y: 8  }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          >
            {/* Top shimmer — violet-tinted glow line */}
            <motion.div
              className="absolute top-0 left-0 right-0 h-px rounded-t-2xl pointer-events-none"
              style={{ background: 'linear-gradient(90deg, transparent 0%, rgba(139,92,246,0.35) 30%, rgba(167,139,250,0.55) 50%, rgba(56,189,248,0.3) 70%, transparent 100%)' }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.1, duration: 0.25 }}
            />

            {/* Header */}
            {title && (
              <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.05] flex-shrink-0">
                <motion.h2
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.05, duration: 0.2 }}
                  className="text-[13px] font-semibold text-white/75"
                >
                  {title}
                </motion.h2>
                <motion.button
                  onClick={onClose}
                  className="text-white/22 hover:text-white/65 transition-colors duration-150 p-1.5 rounded-lg hover:bg-white/[0.06]"
                  whileHover={{ scale: 1.08 }}
                  whileTap={{ scale: 0.92 }}
                >
                  <X size={13} />
                </motion.button>
              </div>
            )}

            {/* Body — scrollable */}
            <motion.div
              className="p-5 overflow-y-auto scrollbar-none flex-1"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.07, duration: 0.2 }}
            >
              {children}
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  )
}
