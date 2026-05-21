import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Target, CheckCircle2, XCircle, Clock, TrendingUp, Plus, ChevronDown } from 'lucide-react'
import Modal from '@components/ui/Modal'
import MemoryForm from '@components/memory/MemoryForm'
import type { GoalContext, GoalRecord } from '../../../../backend/services/GoalAnalyzer'

// ── Status config ────────────────────────────────────────────────────────────

const STATUS_CONFIG = {
  active: {
    label: 'Active',
    icon: Clock,
    color: 'text-sky-400',
    bg: 'bg-sky-950/35',
    border: 'border-sky-500/[0.12]',
    dot: 'bg-sky-400'
  },
  achieved: {
    label: 'Achieved',
    icon: CheckCircle2,
    color: 'text-emerald-400',
    bg: 'bg-emerald-950/35',
    border: 'border-emerald-500/[0.12]',
    dot: 'bg-emerald-400'
  },
  abandoned: {
    label: 'Abandoned',
    icon: XCircle,
    color: 'text-red-400/70',
    bg: 'bg-red-950/20',
    border: 'border-red-500/[0.08]',
    dot: 'bg-red-400/60'
  }
}

// ── GoalCard ─────────────────────────────────────────────────────────────────

function GoalCard({
  goal, index, onLogUpdate
}: {
  goal: GoalRecord
  index: number
  onLogUpdate: () => void
}) {
  const cfg = STATUS_CONFIG[goal.status]
  const Icon = cfg.icon
  const daysSinceFirst = Math.round((Date.now() - goal.firstMentioned) / 86400000)
  const daysSinceLast  = Math.round((Date.now() - goal.lastMentioned)  / 86400000)

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.06, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className={`rounded-xl border ${cfg.border} bg-white/[0.018] hover:bg-white/[0.025] transition-all duration-200 overflow-hidden group`}>
        <div className="p-4">
          {/* Header */}
          <div className="flex items-start gap-3 mb-2.5">
            <div className={`p-1.5 rounded-lg ${cfg.bg} flex-shrink-0 mt-0.5`}>
              <Icon size={11} className={cfg.color} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <p className="text-[12.5px] font-medium text-white/75 leading-snug">{goal.content}</p>
                <span className={`text-[9px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-full flex-shrink-0 mt-0.5 ${cfg.bg} ${cfg.color}`}>
                  {cfg.label}
                </span>
              </div>
            </div>
          </div>

          {/* Meta row */}
          <div className="flex items-center gap-4 mb-3 ml-8">
            <span className="text-[10px] text-white/25">
              Started {daysSinceFirst === 0 ? 'today' : `${daysSinceFirst}d ago`}
            </span>
            {goal.mentions > 1 && (
              <span className="text-[10px] text-white/25">
                {goal.mentions} mention{goal.mentions !== 1 ? 's' : ''}
              </span>
            )}
            {goal.status === 'active' && daysSinceLast > 7 && (
              <span className="text-[10px] text-amber-400/55">
                Last updated {daysSinceLast}d ago
              </span>
            )}
          </div>

          {/* Keywords row */}
          {goal.keywords.length > 0 && (
            <div className="flex flex-wrap gap-1 ml-8 mb-3">
              {goal.keywords.slice(0, 6).map(kw => (
                <span
                  key={kw}
                  className="text-[9px] text-white/22 bg-white/[0.04] border border-white/[0.05] px-1.5 py-0.5 rounded"
                >
                  {kw}
                </span>
              ))}
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-between ml-8">
            <div className="flex items-center gap-1.5">
              {/* Mention activity dots */}
              {Array.from({ length: Math.min(goal.mentions, 8) }).map((_, i) => (
                <motion.div
                  key={i}
                  className={`w-1.5 h-1.5 rounded-full ${cfg.dot} opacity-40`}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.2 + i * 0.04 }}
                />
              ))}
              {goal.mentions > 8 && (
                <span className="text-[9px] text-white/22">+{goal.mentions - 8}</span>
              )}
            </div>

            {goal.status === 'active' && (
              <motion.button
                onClick={() => onLogUpdate()}
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                className="flex items-center gap-1 text-[10px] text-white/30 hover:text-sky-400/70 transition-colors"
              >
                <Plus size={9} />
                Log update
              </motion.button>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  )
}

// ── Section ───────────────────────────────────────────────────────────────────

function GoalSection({
  title, goals, color, onLogUpdate, delay = 0
}: {
  title: string
  goals: GoalRecord[]
  color: string
  onLogUpdate: () => void
  delay?: number
}) {
  const [open, setOpen] = useState(true)
  if (goals.length === 0) return null

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      <button
        onClick={() => setOpen(v => !v)}
        className="flex items-center gap-2 mb-3 group w-full text-left"
      >
        <p className={`text-[10px] font-semibold uppercase tracking-widest ${color} group-hover:opacity-80 transition-opacity`}>
          {title} · {goals.length}
        </p>
        <motion.div
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.2 }}
          className="text-white/20"
        >
          <ChevronDown size={10} />
        </motion.div>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div className="space-y-2.5 pb-2">
              {goals.map((g, i) => (
                <GoalCard key={g.id} goal={g} index={i} onLogUpdate={onLogUpdate} />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function Goals() {
  const [context, setContext] = useState<GoalContext | null>(null)
  const [loading, setLoading] = useState(true)
  const [addOpen, setAddOpen] = useState(false)

  useEffect(() => {
    load()
  }, [])

  const load = async () => {
    setLoading(true)
    try {
      const ctx = await window.api.goals.analyze()
      setContext(ctx)
    } finally {
      setLoading(false)
    }
  }

  const handleLogUpdate = () => {
    setAddOpen(true)
  }

  const completionPct = context
    ? Math.round(context.completionRate * 100)
    : 0

  return (
    <div className="h-full overflow-y-auto scrollbar-none">
      <div className="p-6 space-y-6 max-w-3xl mx-auto">

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="flex items-center justify-between"
        >
          <div>
            <h2 className="text-[15px] font-semibold text-white/82 flex items-center gap-2">
              <Target size={14} className="text-white/30" />
              Goal Tracker
            </h2>
            <p className="text-[11px] text-white/25 mt-0.5">
              Goals detected from your memories — inferred, not manual.
            </p>
          </div>
          <motion.button
            onClick={load}
            disabled={loading}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.95 }}
            className="flex items-center gap-1.5 text-[11px] text-white/28 hover:text-white/55 transition-colors px-3 py-1.5 rounded-lg border border-white/[0.06] hover:border-white/[0.10]"
          >
            <TrendingUp size={10} />
            Refresh
          </motion.button>
        </motion.div>

        {/* Stats */}
        {context && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.1 }}
            className="grid grid-cols-3 gap-3"
          >
            {[
              { value: context.activeGoals.length,   label: 'Active',    color: 'text-sky-400/80'     },
              { value: context.achievedGoals.length,  label: 'Achieved',  color: 'text-emerald-400/80' },
              { value: `${completionPct}%`,           label: 'Close rate', color: 'text-white/55'      }
            ].map(({ value, label, color }) => (
              <div
                key={label}
                className="rounded-xl border border-white/[0.05] bg-white/[0.015] px-4 py-3.5"
              >
                <div className={`text-[22px] font-mono font-semibold ${color} tabular-nums leading-none`}>
                  {value}
                </div>
                <div className="text-[11px] text-white/22 mt-1">{label}</div>
              </div>
            ))}
          </motion.div>
        )}

        {/* Loading */}
        {loading && (
          <div className="flex items-center justify-center py-16">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1.2, repeat: Infinity, ease: 'linear' }}
              className="w-5 h-5 rounded-full border border-white/10 border-t-white/40"
            />
          </div>
        )}

        {/* Empty state */}
        {!loading && context && context.activeGoals.length === 0 && context.achievedGoals.length === 0 && context.abandonedGoals.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Target size={28} className="text-white/12 mb-4" />
            <p className="text-[13px] text-white/35 font-medium">No goals detected yet</p>
            <p className="text-[11px] text-white/20 mt-1.5 max-w-xs leading-relaxed">
              Add memories with type "goal" and the tracker will automatically surface your progress, themes, and completion signals.
            </p>
          </div>
        )}

        {/* Goal sections */}
        {!loading && context && (
          <>
            <GoalSection
              title="Active"
              goals={context.activeGoals}
              color="text-sky-400/70"
              onLogUpdate={handleLogUpdate}
              delay={0.15}
            />
            <GoalSection
              title="Achieved"
              goals={context.achievedGoals}
              color="text-emerald-400/65"
              onLogUpdate={handleLogUpdate}
              delay={0.2}
            />
            <GoalSection
              title="Abandoned"
              goals={context.abandonedGoals}
              color="text-red-400/50"
              onLogUpdate={handleLogUpdate}
              delay={0.25}
            />
          </>
        )}

      </div>

      {/* Add memory modal (pre-filled for goal update) */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Log Goal Update" width="md">
        <MemoryForm
          initialType="project_update"
          onSaved={() => { setAddOpen(false); load() }}
        />
      </Modal>
    </div>
  )
}
