import { motion, AnimatePresence } from 'framer-motion'
import { Download, X } from 'lucide-react'
import { useAppUpdate } from '@hooks/useAppUpdate'

export default function UpdateBanner() {
  const { update, dismiss, openDownload } = useAppUpdate()

  return (
    <AnimatePresence>
      {update && (
        <motion.div
          initial={{ y: -60, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -60, opacity: 0 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="fixed top-0 left-0 right-0 z-[500] flex items-center justify-between gap-3 px-4 py-2.5"
          style={{ background: '#0071e3' }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <Download size={13} className="text-white/90 flex-shrink-0" />
            <p className="text-[12px] text-white/90 truncate">
              Update available — v{update.latestVersion}
            </p>
          </div>

          <div className="flex items-center gap-1.5 flex-shrink-0">
            <button
              onClick={openDownload}
              className="text-[11px] font-semibold text-white bg-white/20 hover:bg-white/30 px-2.5 py-1 rounded-full transition-colors"
            >
              Download
            </button>
            <button
              onClick={dismiss}
              className="p-1 text-white/60 hover:text-white/90 transition-colors"
            >
              <X size={13} />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
