/**
 * BottomNav — mobile-only navigation bar (hidden on md+ screens).
 * Shows the 5 most important routes + a centred "Add Memory" action.
 */
import { NavLink, useNavigate, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard, Clock, Plus, MessageSquare, Settings, User, Target
} from 'lucide-react'
import { useState } from 'react'
import Modal from '@components/ui/Modal'
import MemoryForm from '@components/memory/MemoryForm'

const NAV = [
  { path: '/dashboard', icon: LayoutDashboard, label: 'Home'     },
  { path: '/memories',  icon: Clock,           label: 'Memory'   },
  // centre slot is the "+" add button
  { path: '/twin',      icon: User,            label: 'Twin'     },
  { path: '/settings',  icon: Settings,        label: 'Settings' },
]

export default function BottomNav() {
  const location = useLocation()
  const [addOpen, setAddOpen] = useState(false)

  return (
    <>
      {/* Safe-area aware bar */}
      <nav
        className="
          md:hidden fixed bottom-0 left-0 right-0 z-50
          flex items-stretch
          border-t border-white/[0.08]
          backdrop-blur-xl
        "
        style={{ paddingBottom: 'env(safe-area-inset-bottom)', backgroundColor: 'var(--bg-base)' }}
      >
        {/* Left two tabs */}
        {NAV.slice(0, 2).map(({ path, icon: Icon, label }) => {
          const active = location.pathname === path
          return (
            <NavLink key={path} to={path} className="flex-1 flex flex-col items-center justify-center py-2.5 gap-1 min-w-0">
              <motion.div
                whileTap={{ scale: 0.88 }}
                className="flex flex-col items-center gap-1"
              >
                <Icon
                  size={22}
                  className={`transition-colors duration-150 ${active ? 'text-white/90' : 'text-white/32'}`}
                />
                <span className={`text-[10px] font-medium transition-colors duration-150 ${active ? 'text-white/80' : 'text-white/28'}`}>
                  {label}
                </span>
                {active && (
                  <motion.div
                    layoutId="bottom-nav-dot"
                    className="absolute bottom-1.5 w-1 h-1 rounded-full bg-[#0071e3]"
                  />
                )}
              </motion.div>
            </NavLink>
          )
        })}

        {/* Centre: Add Memory */}
        <div className="flex-1 flex items-center justify-center py-1">
          <motion.button
            onClick={() => setAddOpen(true)}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.90 }}
            className="
              w-12 h-12 rounded-full flex items-center justify-center
              shadow-lg shadow-black/40
            "
            style={{ background: '#0071e3' }}
          >
            <Plus size={22} className="text-white" />
          </motion.button>
        </div>

        {/* Right two tabs */}
        {NAV.slice(2).map(({ path, icon: Icon, label }) => {
          const active = location.pathname === path
          return (
            <NavLink key={path} to={path} className="flex-1 flex flex-col items-center justify-center py-2.5 gap-1 min-w-0 relative">
              <motion.div
                whileTap={{ scale: 0.88 }}
                className="flex flex-col items-center gap-1"
              >
                <Icon
                  size={22}
                  className={`transition-colors duration-150 ${active ? 'text-white/90' : 'text-white/32'}`}
                />
                <span className={`text-[10px] font-medium transition-colors duration-150 ${active ? 'text-white/80' : 'text-white/28'}`}>
                  {label}
                </span>
                {active && (
                  <motion.div
                    layoutId="bottom-nav-dot"
                    className="absolute bottom-1.5 w-1 h-1 rounded-full bg-[#0071e3]"
                  />
                )}
              </motion.div>
            </NavLink>
          )
        })}
      </nav>

      {/* Add Memory modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add Memory" width="md">
        <MemoryForm onSaved={() => setAddOpen(false)} />
      </Modal>
    </>
  )
}
