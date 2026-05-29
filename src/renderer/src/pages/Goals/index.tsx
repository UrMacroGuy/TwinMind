import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Target, CheckCircle2, XCircle, Clock, TrendingUp,
  Plus, ChevronDown, Sparkles, Lock, Pencil, Trash2,
  ChevronRight, CalendarDays, BarChart3, MessageSquarePlus,
  X, Check
} from 'lucide-react'
import Modal from '@components/ui/Modal'
import MemoryForm from '@components/memory/MemoryForm'
import { Input } from '@components/ui/Input'
import type { GoalContext, GoalRecord } from '../../../../backend/services/GoalAnalyzer'
import type { UserGoal } from '../../../../shared/types'
import { useLicenseStore } from '@store/licenseStore'
import { format, formatDistanceToNow } from 'date-fns'

// ── Constants ─────────────────────────────────────────────────────────────────

const FREE_MANUAL_GOAL_LIMIT = 1

// ── Status config ─────────────────────────────────────────────────────────────

const STATUS_CFG = {
  active: {
    label: 'Active', icon: Clock,
    color: 'text-amber-400', bg: 'bg-amber-950/30', border: 'border-amber-500/[0.14]', dot: 'bg-amber-400'
  },
  achieved: {
    label: 'Achieved', icon: CheckCircle2,
    color: 'text-emerald-400', bg: 'bg-emerald-950/35', border: 'border-emerald-500/[0.12]', dot: 'bg-emerald-400'
  },
  abandoned: {
    label: 'Abandoned', icon: XCircle,
    color: 'text-red-400/70', bg: 'bg-red-950/20', border: 'border-red-500/[0.08]', dot: 'bg-red-400/60'
  },
  completed: {
    label: 'Completed', icon: CheckCircle2,
    color: 'text-emerald-400', bg: 'bg-emerald-950/35', border: 'border-emerald-500/[0.12]', dot: 'bg-emerald-400'
  },
  paused: {
    label: 'Paused', icon: Clock,
    color: 'text-white/50', bg: 'bg-white/[0.04]', border: 'border-white/[0.07]', dot: 'bg-white/40'
  }
}

// ── ── TAB 1: INFERRED GOALS ──────────────────────────────────────────────────

function InferredGoalCard({ goal, index, onLogUpdate }: {
  goal: GoalRecord; index: number; onLogUpdate: () => void
}) {
  const cfg = STATUS_CFG[goal.status]
  const Icon = cfg.icon
  const daysSinceFirst = Math.round((Date.now() - goal.firstMentioned) / 86400000)
  const daysSinceLast  = Math.round((Date.now() - goal.lastMentioned)  / 86400000)

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05, ease: [0.16, 1, 0.3, 1] }}
      className={`rounded-xl border ${cfg.border} bg-white/[0.018] hover:bg-white/[0.025] transition-all duration-200`}
    >
      <div className="p-4">
        <div className="flex items-start gap-3 mb-2.5">
          <div className={`p-1.5 rounded-lg ${cfg.bg} flex-shrink-0 mt-0.5`}>
            <Icon size={11} className={cfg.color} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <p className="text-[12.5px] font-medium text-white/75 leading-snug break-words">{goal.content}</p>
              <span className={`text-[9px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-full flex-shrink-0 mt-0.5 ${cfg.bg} ${cfg.color}`}>
                {cfg.label}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4 mb-3 ml-8">
          <span className="text-[10px] text-white/25">
            First mentioned {daysSinceFirst === 0 ? 'today' : `${daysSinceFirst}d ago`}
          </span>
          {goal.mentions > 1 && (
            <span className="text-[10px] text-white/25">{goal.mentions} mentions</span>
          )}
          {goal.status === 'active' && daysSinceLast > 7 && (
            <span className="text-[10px] text-amber-400/55">Last seen {daysSinceLast}d ago</span>
          )}
        </div>

        {(goal.keywords?.length ?? 0) > 0 && (
          <div className="flex flex-wrap gap-1 ml-8 mb-3">
            {(goal.keywords ?? []).slice(0, 6).map(kw => (
              <span key={kw} className="text-[9px] text-white/22 bg-white/[0.04] border border-white/[0.05] px-1.5 py-0.5 rounded">
                {kw}
              </span>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between ml-8">
          <div className="flex items-center gap-1">
            {Array.from({ length: Math.min(goal.mentions ?? 0, 8) }).map((_, i) => (
              <div key={i} className={`w-1.5 h-1.5 rounded-full ${cfg.dot} opacity-40`} />
            ))}
            {(goal.mentions ?? 0) > 8 && <span className="text-[9px] text-white/22 ml-1">+{(goal.mentions ?? 0) - 8}</span>}
          </div>
          {goal.status === 'active' && (
            <motion.button
              onClick={onLogUpdate}
              whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
              className="flex items-center gap-1 text-[10px] text-white/30 hover:text-sky-400/70 transition-colors"
            >
              <Plus size={9} /> Log update
            </motion.button>
          )}
        </div>
      </div>
    </motion.div>
  )
}

function InferredSection({ title, goals, color, onLogUpdate, delay = 0 }: {
  title: string; goals: GoalRecord[]; color: string; onLogUpdate: () => void; delay?: number
}) {
  const [open, setOpen] = useState(true)
  if (!goals || goals.length === 0) return null

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay }}>
      <button onClick={() => setOpen(v => !v)} className="flex items-center gap-2 mb-3 group w-full text-left">
        <p className={`text-[10px] font-semibold uppercase tracking-widest ${color} group-hover:opacity-80 transition-opacity`}>
          {title} · {goals.length}
        </p>
        <motion.div animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.2 }} className="text-white/20">
          <ChevronDown size={10} />
        </motion.div>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.25 }} className="overflow-hidden"
          >
            <div className="space-y-2.5 pb-2">
              {goals.map((g, i) => (
                <InferredGoalCard key={g.id} goal={g} index={i} onLogUpdate={onLogUpdate} />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

// ── ── TAB 2: MY GOALS (manual tracking) ──────────────────────────────────────

function ProgressBar({ value }: { value: number }) {
  return (
    <div className="w-full h-[3px] bg-white/[0.06] rounded-full overflow-hidden">
      <motion.div
        className="h-full rounded-full"
        style={{
          background: value >= 80
            ? 'linear-gradient(90deg, rgba(52,211,153,0.6), rgba(110,231,183,0.9))'
            : value >= 40
            ? 'linear-gradient(90deg, rgba(217,119,6,0.6), rgba(251,191,36,0.9))'
            : 'linear-gradient(90deg, rgba(217,119,6,0.4), rgba(251,191,36,0.7))'
        }}
        initial={{ width: 0 }}
        animate={{ width: `${value}%` }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
      />
    </div>
  )
}

function AddUpdateModal({ goal, open, onClose, onSaved }: {
  goal: UserGoal; open: boolean; onClose: () => void; onSaved: () => void
}) {
  const [note, setNote] = useState('')
  const [progress, setProgress] = useState(goal.progress)
  const [saving, setSaving] = useState(false)

  const save = async () => {
    if (!note.trim()) return
    setSaving(true)
    try {
      await window.api.goals.userAddUpdate(goal.id, { note: note.trim(), progress })
      setNote('')
      onSaved()
      onClose()
    } catch (e) {
      console.warn('[Goals] userAddUpdate failed:', e)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={`Update: ${goal.title}`} width="md">
      <div className="space-y-4">
        <div>
          <p className="text-[11px] text-white/32 mb-2 font-medium uppercase tracking-wider">Progress: {progress}%</p>
          <input
            type="range" min={0} max={100} value={progress}
            onChange={e => setProgress(Number(e.target.value))}
            className="w-full accent-amber-500 cursor-pointer"
          />
          <div className="flex justify-between text-[9px] text-white/20 mt-1">
            <span>0%</span><span>50%</span><span>100%</span>
          </div>
        </div>
        <Input
          label="Update note"
          value={note}
          onChange={e => setNote(e.target.value)}
          placeholder="What did you do? What changed?"
          onKeyDown={e => e.key === 'Enter' && !e.shiftKey && save()}
        />
        <div className="flex justify-end gap-2 pt-1">
          <button onClick={onClose} className="px-4 py-2 text-[12px] text-white/30 hover:text-white/58 transition-colors">Cancel</button>
          <motion.button
            onClick={save} disabled={saving || !note.trim()}
            whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
            className="px-4 py-2 text-[12px] rounded-lg border text-white/85 disabled:opacity-40 transition-all"
            style={{ background: 'rgba(180,83,9,0.7)', border: '1px solid rgba(217,119,6,0.3)' }}
          >
            {saving ? 'Saving…' : 'Save update'}
          </motion.button>
        </div>
      </div>
    </Modal>
  )
}

function CreateGoalModal({ open, onClose, onCreated }: {
  open: boolean; onClose: () => void; onCreated: () => void
}) {
  const [title, setTitle]       = useState('')
  const [desc, setDesc]         = useState('')
  const [deadline, setDeadline] = useState('')
  const [saving, setSaving]     = useState(false)

  const save = async () => {
    if (!title.trim()) return
    setSaving(true)
    await window.api.goals.userCreate({
      title: title.trim(),
      description: desc.trim(),
      targetDate: deadline ? new Date(deadline).getTime() : undefined
    })
    setTitle(''); setDesc(''); setDeadline('')
    setSaving(false)
    onCreated()
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title="New Goal" width="md">
      <div className="space-y-4">
        <Input label="Goal title" value={title} onChange={e => setTitle(e.target.value)} placeholder="What do you want to achieve?" onKeyDown={e => e.key === 'Enter' && save()} />
        <div>
          <p className="text-[11px] text-white/32 mb-2 font-medium uppercase tracking-wider">Description (optional)</p>
          <textarea
            value={desc}
            onChange={e => setDesc(e.target.value)}
            placeholder="Why does this matter? What does success look like?"
            rows={3}
            className="w-full px-3 py-2 rounded-lg bg-white/[0.04] border border-white/[0.08] text-[12px] text-white/70 placeholder-white/20 resize-none focus:outline-none focus:border-white/[0.16] transition-colors"
          />
        </div>
        <div>
          <p className="text-[11px] text-white/32 mb-2 font-medium uppercase tracking-wider">Target date (optional)</p>
          <input
            type="date"
            value={deadline}
            onChange={e => setDeadline(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-white/[0.04] border border-white/[0.08] text-[12px] text-white/60 focus:outline-none focus:border-white/[0.16] transition-colors"
          />
        </div>
        <div className="flex justify-end gap-2 pt-1">
          <button onClick={onClose} className="px-4 py-2 text-[12px] text-white/30 hover:text-white/58 transition-colors">Cancel</button>
          <motion.button
            onClick={save} disabled={saving || !title.trim()}
            whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
            className="px-4 py-2 text-[12px] rounded-lg border text-white/85 disabled:opacity-40 transition-all"
            style={{ background: 'rgba(180,83,9,0.7)', border: '1px solid rgba(217,119,6,0.3)' }}
          >
            {saving ? 'Creating…' : 'Create goal'}
          </motion.button>
        </div>
      </div>
    </Modal>
  )
}

function UserGoalCard({ goal, onUpdate, onDelete, onStatusChange }: {
  goal: UserGoal
  onUpdate: () => void
  onDelete: () => void
  onStatusChange: (status: UserGoal['status']) => void
}) {
  const [expanded, setExpanded]     = useState(false)
  const [addUpdateOpen, setAddUpdateOpen] = useState(false)
  const [deleting, setDeleting]     = useState(false)
  const cfg = STATUS_CFG[goal.status] ?? STATUS_CFG.active
  const Icon = cfg.icon
  const daysLeft = goal.targetDate
    ? Math.ceil((goal.targetDate - Date.now()) / 86400000)
    : null

  const handleDelete = async () => {
    setDeleting(true)
    try {
      await window.api.goals.userDelete(goal.id)
      onDelete()
    } catch (e) {
      console.warn('[Goals] userDelete failed:', e)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      <motion.div
        layout
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        className={`rounded-xl border ${cfg.border} bg-white/[0.018] overflow-hidden`}
      >
        {/* Header */}
        <div className="p-4">
          <div className="flex items-start gap-3">
            <div className={`p-1.5 rounded-lg ${cfg.bg} flex-shrink-0 mt-0.5`}>
              <Icon size={11} className={cfg.color} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <p className="text-[13px] font-medium text-white/80 leading-snug break-words">{goal.title}</p>
                <span className={`text-[9px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-full flex-shrink-0 ${cfg.bg} ${cfg.color}`}>
                  {cfg.label}
                </span>
              </div>
              {goal.description && (
                <p className="text-[11px] text-white/38 mt-1 leading-relaxed break-words">{goal.description}</p>
              )}
            </div>
          </div>

          {/* Progress bar */}
          <div className="mt-3 ml-8">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] text-white/30">Progress</span>
              {/* Orbiting ring around progress % — active goals only */}
              <div className="relative inline-flex items-center justify-center">
                {goal.status === 'active' && (
                  <motion.div
                    className="absolute rounded-full pointer-events-none"
                    style={{
                      width: 30, height: 30,
                      border: '1px dashed rgba(217,119,6,0.22)',
                      top: '50%', left: '50%',
                      x: -15, y: -15,
                    }}
                    animate={{ rotate: 360 }}
                    transition={{
                      duration: goal.progress >= 50 ? 2 : 4,
                      repeat: Infinity,
                      ease: 'linear',
                    }}
                  />
                )}
                <span className="text-[11px] font-mono text-white/55 tabular-nums">{goal.progress}%</span>
              </div>
            </div>
            <ProgressBar value={goal.progress} />
          </div>

          {/* Meta row */}
          <div className="flex items-center gap-3 mt-2.5 ml-8">
            <span className="text-[10px] text-white/22">
              Started {goal.createdAt ? formatDistanceToNow(new Date(goal.createdAt), { addSuffix: true }) : 'recently'}
            </span>
            {daysLeft !== null && (
              <span className={`text-[10px] ${daysLeft < 0 ? 'text-red-400/60' : daysLeft < 7 ? 'text-amber-400/60' : 'text-white/22'}`}>
                {daysLeft < 0 ? `${Math.abs(daysLeft)}d overdue` : daysLeft === 0 ? 'Due today' : `${daysLeft}d left`}
              </span>
            )}
            {(goal.updates?.length ?? 0) > 0 && (
              <span className="text-[10px] text-white/22">{goal.updates.length} update{goal.updates.length !== 1 ? 's' : ''}</span>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 mt-3 ml-8">
            <motion.button
              onClick={() => setAddUpdateOpen(true)}
              whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
              className="flex items-center gap-1.5 text-[10px] text-amber-400/65 hover:text-amber-400/95 transition-colors px-2 py-1 rounded-lg bg-amber-950/20 border border-amber-500/15"
            >
              <MessageSquarePlus size={9} /> Log update
            </motion.button>

            {goal.status === 'active' && (
              <motion.button
                onClick={() => onStatusChange('completed')}
                whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
                className="flex items-center gap-1.5 text-[10px] text-emerald-400/55 hover:text-emerald-400/90 transition-colors px-2 py-1 rounded-lg bg-emerald-950/15 border border-emerald-500/12"
              >
                <Check size={9} /> Mark done
              </motion.button>
            )}

            {(goal.updates?.length ?? 0) > 0 && (
              <button
                onClick={() => setExpanded(v => !v)}
                className="text-[10px] text-white/22 hover:text-white/45 transition-colors flex items-center gap-1 ml-1"
              >
                {expanded ? 'Hide history' : `Show history`}
                <ChevronRight size={9} className={`transition-transform ${expanded ? 'rotate-90' : ''}`} />
              </button>
            )}

            <button
              onClick={handleDelete}
              disabled={deleting}
              className="ml-auto text-[10px] text-red-400/25 hover:text-red-400/60 transition-colors"
            >
              <Trash2 size={10} />
            </button>
          </div>
        </div>

        {/* Update history */}
        <AnimatePresence>
          {expanded && (goal.updates?.length ?? 0) > 0 && (
            <motion.div
              initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }} className="overflow-hidden"
            >
              <div className="border-t border-white/[0.04] px-4 py-3 space-y-2.5">
                <p className="text-[9px] uppercase tracking-widest text-white/20 font-semibold">Update history</p>
                {(goal.updates ?? []).map(upd => (
                  <div key={upd.id} className="flex gap-2.5">
                    <div className="w-1 flex-shrink-0 rounded-full bg-sky-400/25 mt-0.5" />
                    <div className="flex-1 min-w-0">
                      <p className="text-[11px] text-white/50 leading-relaxed break-words">{upd.note}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[9px] text-white/18">{upd.createdAt ? format(new Date(upd.createdAt), 'MMM d, HH:mm') : '—'}</span>
                        <span className="text-[9px] text-white/22">{upd.progress}% at time of update</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      <AddUpdateModal
        goal={goal}
        open={addUpdateOpen}
        onClose={() => setAddUpdateOpen(false)}
        onSaved={onUpdate}
      />
    </>
  )
}

// ── Free plan limit banner ────────────────────────────────────────────────────

function FreeLimitBanner({ onUpgrade }: { onUpgrade: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-center justify-between px-4 py-3 rounded-xl border border-amber-500/[0.15] bg-amber-950/15"
    >
      <div className="flex items-center gap-2.5">
        <Lock size={12} className="text-amber-400/70 flex-shrink-0" />
        <p className="text-[11px] text-white/45">
          Free plan: <span className="text-white/65 font-medium">1 manual goal</span>. Upgrade for unlimited tracking.
        </p>
      </div>
      <motion.button
        onClick={onUpgrade}
        whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
        className="flex items-center gap-1.5 text-[10px] text-amber-400/70 hover:text-amber-400 transition-colors px-2.5 py-1 rounded-lg border border-amber-500/20"
      >
        <Sparkles size={9} /> Upgrade
      </motion.button>
    </motion.div>
  )
}

// ── Main Goals page ───────────────────────────────────────────────────────────

export default function Goals() {
  const [tab, setTab]               = useState<'inferred' | 'my'>('inferred')
  const [context, setContext]       = useState<GoalContext | null>(null)
  const [userGoals, setUserGoals]   = useState<UserGoal[]>([])
  const [loading, setLoading]       = useState(true)
  const [addOpen, setAddOpen]       = useState(false)     // memory form
  const [createOpen, setCreateOpen] = useState(false)     // new user goal
  const isPro = useLicenseStore(s => s.isPro)
  const canAddGoal = isPro || userGoals.length < FREE_MANUAL_GOAL_LIMIT

  useEffect(() => { loadAll() }, [])

  const loadAll = async () => {
    setLoading(true)
    try {
      const [ctx, goals] = await Promise.all([
        window.api.goals.analyze(),
        window.api.goals.userList?.() ?? []
      ])
      setContext(ctx ?? null)
      setUserGoals(Array.isArray(goals) ? goals : [])
    } catch (e) {
      console.warn('[Goals] loadAll error:', e)
      // leave context/userGoals at their current values — don't crash
    } finally {
      setLoading(false)
    }
  }

  const handleStatusChange = async (goalId: string, status: UserGoal['status']) => {
    // Never spread `progress: undefined` — it serialises to null and corrupts the stored value.
    await window.api.goals.userUpdate(goalId, {
      status,
      ...(status === 'completed' ? { progress: 100 } : {}),
    })
    await loadAll()
  }

  const completionPct = context ? Math.round(context.completionRate * 100) : 0
  const activeUserGoals = userGoals.filter(g => g.status === 'active' || g.status === 'paused')
  const doneUserGoals   = userGoals.filter(g => g.status === 'completed')

  return (
    <div className="h-full overflow-y-auto scrollbar-none">

      {/* ── Cinematic header ── */}
      <div className="relative overflow-hidden px-6 pt-6 pb-5" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
        <div className="pointer-events-none absolute -top-8 -left-8 w-48 h-32 rounded-full opacity-20"
          style={{ background: 'radial-gradient(ellipse, rgba(217,119,6,0.35) 0%, transparent 70%)' }}
        />
        <div className="pointer-events-none absolute top-0 left-0 right-0 h-px"
          style={{ background: 'linear-gradient(90deg, rgba(217,119,6,0.3) 0%, transparent 50%)' }}
        />
        <div className="flex items-center justify-between relative">
          <div>
            <div className="flex items-center gap-2.5 mb-1">
              <div className="p-1.5 rounded-lg bg-amber-950/40">
                <Target size={13} className="text-amber-400/80" />
              </div>
              <h2
                className="text-[18px] font-bold"
                style={{
                  background: 'linear-gradient(180deg, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0.55) 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  letterSpacing: '-0.03em',
                }}
              >
                Goals
              </h2>
            </div>
            <p className="text-[11.5px] text-white/30 leading-relaxed">
              Auto-detected from your writing · manually tracked targets
            </p>
          </div>
          <motion.button
            onClick={loadAll} disabled={loading}
            whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.95 }}
            className="flex items-center gap-1.5 text-[11px] text-white/30 hover:text-white/55 transition-colors px-3 py-1.5 rounded-lg border border-white/[0.07] hover:border-white/[0.12] disabled:opacity-40"
          >
            <TrendingUp size={10} /> Refresh
          </motion.button>
        </div>

        {/* Tab switcher inside header */}
        <div className="flex gap-1 mt-4">
          {[
            { key: 'inferred', label: 'Auto-detected', icon: Sparkles },
            { key: 'my',       label: 'My Goals',      icon: Target }
          ].map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setTab(key as 'inferred' | 'my')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-medium transition-all duration-150 ${
                tab === key
                  ? 'text-amber-300/90'
                  : 'text-white/30 hover:text-white/55'
              }`}
              style={tab === key ? {
                background: 'rgba(217,119,6,0.10)',
                border: '1px solid rgba(217,119,6,0.18)'
              } : {
                background: 'rgba(255,255,255,0.02)',
                border: '1px solid rgba(255,255,255,0.06)'
              }}
            >
              <Icon size={10} />
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-6 space-y-5 max-w-3xl mx-auto">

        {/* Loading */}
        {loading && (
          <div className="flex items-center justify-center py-12">
            <motion.div
              animate={{ rotate: 360 }} transition={{ duration: 1.2, repeat: Infinity, ease: 'linear' }}
              className="w-5 h-5 rounded-full border border-white/10 border-t-white/40"
            />
          </div>
        )}

        {/* ── TAB: INFERRED ─────────────────────────────────────────────── */}
        <AnimatePresence mode="wait">
          {!loading && tab === 'inferred' && (
            <motion.div
              key="inferred"
              initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 8 }} transition={{ duration: 0.2 }}
              className="space-y-5"
            >
              {/* Stats */}
              {context && (
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { value: context.activeGoals?.length ?? 0,   label: 'Active',     color: 'text-amber-400/85'   },
                    { value: context.achievedGoals?.length ?? 0, label: 'Achieved',   color: 'text-emerald-400/85' },
                    { value: `${completionPct}%`,                label: 'Close rate', color: 'text-white/60'       }
                  ].map(({ value, label, color }) => (
                    <div key={label} className="rounded-xl border border-white/[0.05] bg-white/[0.015] px-4 py-3.5">
                      <div className={`text-[22px] font-mono font-semibold ${color} tabular-nums leading-none`}>{value}</div>
                      <div className="text-[11px] text-white/22 mt-1">{label}</div>
                    </div>
                  ))}
                </div>
              )}

              {/* Explanation card */}
              <div className="flex gap-3 px-4 py-3 rounded-xl border border-white/[0.05] bg-white/[0.01]">
                <Sparkles size={12} className="text-sky-400/50 flex-shrink-0 mt-0.5" />
                <p className="text-[11px] text-white/35 leading-relaxed">
                  These goals are <span className="text-white/55">automatically detected</span> from your memories —
                  no manual entry needed. The tracker looks for goal-language across all your memory types and
                  tracks whether you followed through, updated, or moved on.
                </p>
              </div>

              {/* Goal sections */}
              {context && (
                <div className="space-y-5">
                  <InferredSection title="Active" goals={context.activeGoals ?? []} color="text-sky-400/70" onLogUpdate={() => setAddOpen(true)} delay={0.1} />
                  <InferredSection title="Achieved" goals={context.achievedGoals ?? []} color="text-emerald-400/65" onLogUpdate={() => setAddOpen(true)} delay={0.15} />
                  <InferredSection title="Abandoned" goals={context.abandonedGoals ?? []} color="text-red-400/50" onLogUpdate={() => setAddOpen(true)} delay={0.2} />
                </div>
              )}

              {context && (context.activeGoals?.length ?? 0) === 0 && (context.achievedGoals?.length ?? 0) === 0 && (
                <div className="flex flex-col items-center justify-center py-14 text-center">
                  <Target size={28} className="text-white/12 mb-4" />
                  <p className="text-[13px] text-white/35 font-medium">No goals detected yet</p>
                  <p className="text-[11px] text-white/20 mt-1.5 max-w-xs leading-relaxed">
                    Add memories with goal-language ("I want to…", "My goal is…") and they'll appear here automatically.
                  </p>
                </div>
              )}
            </motion.div>
          )}

          {/* ── TAB: MY GOALS ─────────────────────────────────────────────── */}
          {!loading && tab === 'my' && (
            <motion.div
              key="my"
              initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }} transition={{ duration: 0.2 }}
              className="space-y-4"
            >
              {/* Free limit banner */}
              {!isPro && <FreeLimitBanner onUpgrade={() => window.location.hash = '/pricing'} />}

              {/* Header row */}
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[12px] font-semibold text-white/65">Your Goals</p>
                  <p className="text-[10px] text-white/25 mt-0.5">
                    {isPro ? 'Unlimited goals' : `${userGoals.length}/${FREE_MANUAL_GOAL_LIMIT} goal${FREE_MANUAL_GOAL_LIMIT > 1 ? 's' : ''} used`}
                  </p>
                </div>
                <motion.button
                  onClick={() => canAddGoal ? setCreateOpen(true) : null}
                  disabled={!canAddGoal}
                  whileHover={canAddGoal ? { scale: 1.04 } : {}}
                  whileTap={canAddGoal ? { scale: 0.96 } : {}}
                  className={`flex items-center gap-1.5 text-[11px] px-3 py-1.5 rounded-lg border transition-all ${
                    canAddGoal
                      ? 'text-white/65 border-white/[0.10] bg-white/[0.04] hover:bg-white/[0.07]'
                      : 'text-white/20 border-white/[0.04] cursor-not-allowed'
                  }`}
                >
                  {canAddGoal ? <Plus size={11} /> : <Lock size={10} />}
                  {canAddGoal ? 'New goal' : 'Upgrade for more'}
                </motion.button>
              </div>

              {/* User goals list */}
              {userGoals.length === 0 && (
                <div className="flex flex-col items-center justify-center py-14 text-center">
                  <BarChart3 size={28} className="text-white/12 mb-4" />
                  <p className="text-[13px] text-white/35 font-medium">No goals yet</p>
                  <p className="text-[11px] text-white/20 mt-1.5 max-w-xs leading-relaxed">
                    Set a goal, define what success looks like, and log progress updates as you work toward it.
                  </p>
                  {canAddGoal && (
                    <motion.button
                      onClick={() => setCreateOpen(true)}
                      whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
                      className="mt-5 flex items-center gap-1.5 text-[11px] text-amber-400/70 hover:text-amber-400 transition-colors px-4 py-2 rounded-lg border border-amber-500/20 bg-amber-950/15"
                    >
                      <Plus size={11} /> Set your first goal
                    </motion.button>
                  )}
                </div>
              )}

              {activeUserGoals.length > 0 && (
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-white/25 mb-3">Active · {activeUserGoals.length}</p>
                  <div className="space-y-3">
                    <AnimatePresence>
                      {activeUserGoals.map(g => (
                        <UserGoalCard
                          key={g.id}
                          goal={g}
                          onUpdate={loadAll}
                          onDelete={loadAll}
                          onStatusChange={status => handleStatusChange(g.id, status)}
                        />
                      ))}
                    </AnimatePresence>
                  </div>
                </div>
              )}

              {doneUserGoals.length > 0 && (
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-emerald-400/50 mb-3">Completed · {doneUserGoals.length}</p>
                  <div className="space-y-3">
                    {doneUserGoals.map(g => (
                      <UserGoalCard
                        key={g.id}
                        goal={g}
                        onUpdate={loadAll}
                        onDelete={loadAll}
                        onStatusChange={status => handleStatusChange(g.id, status)}
                      />
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

      </div>

      {/* Modals */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Log Goal Update" width="md">
        <MemoryForm initialType="project_update" onSaved={() => { setAddOpen(false); loadAll() }} />
      </Modal>

      <CreateGoalModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={loadAll}
      />
    </div>
  )
}
