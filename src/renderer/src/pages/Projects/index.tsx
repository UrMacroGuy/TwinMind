import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, FolderOpen, TrendingDown, CheckCircle2, ArrowRight } from 'lucide-react'
import Modal from '@components/ui/Modal'
import { Input, Textarea } from '@components/ui/Input'
import { useToast } from '@store/toastStore'
import type { Project, CreateProjectInput, ProjectPhase, ProjectStatus } from '../../../../shared/types'

const STATUS_CONFIG: Record<ProjectStatus, { text: string; bg: string; border: string }> = {
  active:    { text: 'text-emerald-400/80',  bg: 'bg-emerald-950/40',  border: 'border-emerald-900/35' },
  paused:    { text: 'text-amber-400/80',    bg: 'bg-amber-950/40',    border: 'border-amber-900/35' },
  abandoned: { text: 'text-red-400/70',      bg: 'bg-red-950/40',      border: 'border-red-900/35' },
  completed: { text: 'text-emerald-300/70',  bg: 'bg-emerald-950/25',  border: 'border-emerald-800/20' }
}

const PHASE_COLORS: Record<string, string> = {
  ideation: '#d97706',
  planning: '#0891b2',
  building: '#10b981',
  ui:       '#f59e0b',
  testing:  '#ef4444',
  shipped:  '#a3e635'
}

const PHASES: ProjectPhase[] = ['ideation', 'planning', 'building', 'ui', 'testing', 'shipped']
const STATUSES: ProjectStatus[] = ['active', 'paused', 'abandoned', 'completed']

function ProjectCard({ project, onUpdate, index }: { project: Project; onUpdate: () => void; index: number }) {
  const [updating, setUpdating] = useState(false)
  const [hovered, setHovered] = useState(false)

  const updateStatus = async (status: ProjectStatus) => {
    setUpdating(true)
    try {
      await window.api.projects.update(project.id, { status })
      onUpdate()
    } catch (e) {
      console.warn('[Projects] updateStatus failed:', e)
    } finally {
      setUpdating(false)
    }
  }

  const updatePhase = async (phase: ProjectPhase) => {
    try {
      await window.api.projects.update(project.id, { phase })
      onUpdate()
    } catch (e) {
      console.warn('[Projects] updatePhase failed:', e)
    }
  }

  const deleteProject = async () => {
    try {
      await window.api.projects.remove(project.id)
      onUpdate()
    } catch (e) {
      console.warn('[Projects] deleteProject failed:', e)
    }
  }

  const daysActive = Math.round((Date.now() - project.startedAt) / (24 * 60 * 60 * 1000))
  const phaseIdx = PHASES.indexOf(project.phase)
  const cfg = STATUS_CONFIG[project.status]

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.3, delay: index * 0.05, ease: [0.16, 1, 0.3, 1] }}
      whileHover={{ y: -2, scale: 1.005 }}
      onHoverStart={() => setHovered(true)}
      onHoverEnd={() => setHovered(false)}
      className="relative rounded-xl border border-white/[0.05] bg-white/[0.02] hover:bg-white/[0.035] hover:border-white/[0.09] transition-all duration-200 overflow-hidden group cursor-default"
    >
      {/* Corner glow on hover */}
      <AnimatePresence>
        {hovered && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 pointer-events-none"
            style={{ background: 'radial-gradient(circle at top left, rgba(255,255,255,0.03) 0%, transparent 55%)' }}
          />
        )}
      </AnimatePresence>

      {/* Phase accent bar at top */}
      <div className="absolute top-0 left-0 right-0 h-[2px] overflow-hidden">
        <motion.div
          className="h-full rounded-full"
          style={{ backgroundColor: PHASE_COLORS[project.phase] ?? '#fff' }}
          initial={{ width: 0 }}
          animate={{ width: `${((phaseIdx + 1) / PHASES.length) * 100}%` }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1], delay: index * 0.04 + 0.2 }}
        />
      </div>

      <div className="p-4 pt-5">
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="text-[13px] font-medium text-white/75 break-words">{project.name}</h3>
              {/* Status badge — ripple pulse for active projects */}
              <div className="relative inline-flex flex-shrink-0">
                {project.status === 'active' && (
                  <motion.div
                    className="absolute inset-0 rounded pointer-events-none"
                    style={{ border: '1px solid rgba(52,211,153,0.5)' }}
                    animate={{ scale: [1, 1.9], opacity: [0.55, 0] }}
                    transition={{ duration: 1.8, repeat: Infinity, repeatDelay: 1.4, ease: 'easeOut' }}
                  />
                )}
                <span className={`px-1.5 py-0.5 text-[10px] rounded border ${cfg.bg} ${cfg.text} ${cfg.border}`}>
                  {project.status}
                </span>
              </div>
            </div>
            {project.description && (
              <p className="text-[11px] text-white/30 leading-relaxed break-words">{project.description}</p>
            )}
          </div>
          <motion.button
            onClick={deleteProject}
            className="opacity-0 group-hover:opacity-100 ml-2 text-white/18 hover:text-red-400/70 transition-all text-lg leading-none px-1"
            whileHover={{ scale: 1.2 }}
            whileTap={{ scale: 0.85 }}
          >
            ×
          </motion.button>
        </div>

        {/* Phase progress */}
        <div className="mb-3">
          <div className="flex gap-0.5 mb-1.5">
            {PHASES.map((phase, i) => {
              const isDone    = i < phaseIdx
              const isCurrent = i === phaseIdx
              const phaseColor = PHASE_COLORS[phase] ?? '#fff'
              return (
                <motion.button
                  key={phase}
                  onClick={() => updatePhase(phase)}
                  title={phase}
                  whileHover={{ scaleY: 1.4 }}
                  transition={{ duration: 0.15 }}
                  className="flex-1 h-[3px] rounded-full transition-all duration-200"
                  style={{
                    backgroundColor: isCurrent
                      ? phaseColor
                      : isDone
                      ? `${phaseColor}60`
                      : 'rgba(255,255,255,0.06)'
                  }}
                />
              )
            })}
          </div>
          <div className="flex justify-between">
            <span className="text-[10px] text-white/28 capitalize">{project.phase}</span>
            <span className="text-[10px] text-white/22">{daysActive}d</span>
          </div>
        </div>

        {/* Status actions */}
        <div className="flex gap-1 flex-wrap">
          {STATUSES.filter(s => s !== project.status).map(s => (
            <motion.button
              key={s}
              onClick={() => updateStatus(s)}
              disabled={updating}
              whileHover={{ scale: 1.04, y: -0.5 }}
              whileTap={{ scale: 0.94 }}
              className="text-[10px] px-2 py-0.5 rounded-md bg-white/[0.03] border border-white/[0.05] text-white/25 hover:text-white/48 hover:border-white/[0.09] transition-all duration-150"
            >
              → {s}
            </motion.button>
          ))}
        </div>

        {/* Tags */}
        {project.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2.5">
            {project.tags.map(t => (
              <span key={t} className="text-[9px] text-white/22 bg-white/[0.03] border border-white/[0.05] px-1.5 py-0.5 rounded">
                #{t}
              </span>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  )
}

function AddProjectModal({ open, onClose, onAdded }: { open: boolean; onClose: () => void; onAdded: () => void }) {
  const [name, setName]     = useState('')
  const [desc, setDesc]     = useState('')
  const [phase, setPhase]   = useState<ProjectPhase>('ideation')
  const [saving, setSaving] = useState(false)
  const toast = useToast()

  const handleSave = async () => {
    if (!name.trim()) return
    setSaving(true)
    await window.api.projects.create({ name: name.trim(), description: desc.trim(), phase })
    toast.success(`Project "${name.trim()}" created`)
    onAdded()
    onClose()
    setName(''); setDesc(''); setPhase('ideation')
    setSaving(false)
  }

  return (
    <Modal open={open} onClose={onClose} title="New Project" width="sm">
      <div className="space-y-4">
        <Input label="Project name" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Orvex, LocaSure…" />
        <Textarea label="Description" value={desc} onChange={e => setDesc(e.target.value)} rows={2} placeholder="What is this project?" />
        <div>
          <p className="text-[11px] text-white/35 mb-2 font-medium">Starting phase</p>
          <div className="flex flex-wrap gap-1.5">
            {PHASES.map(p => (
              <motion.button
                key={p}
                onClick={() => setPhase(p)}
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.94 }}
                className={`px-2.5 py-1 text-[11px] rounded-lg border transition-all ${
                  phase === p
                    ? 'bg-white/[0.10] border-white/[0.20] text-white/80'
                    : 'bg-white/[0.03] border-white/[0.06] text-white/32 hover:text-white/55'
                }`}
              >
                {p}
              </motion.button>
            ))}
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-1">
          <motion.button
            onClick={onClose}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            className="px-3 py-1.5 text-[12px] text-white/35 hover:text-white/55 transition-colors"
          >
            Cancel
          </motion.button>
          <motion.button
            onClick={handleSave}
            disabled={saving || !name.trim()}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.96 }}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-white/[0.09] border border-white/[0.14] text-[12px] text-white/72 hover:bg-white/[0.13] disabled:opacity-30 transition-all"
          >
            {saving ? (
              <span className="w-3 h-3 rounded-full border border-white/30 border-t-white/70 animate-spin" />
            ) : (
              <Plus size={12} />
            )}
            Create
          </motion.button>
        </div>
      </div>
    </Modal>
  )
}

export default function Projects() {
  const [projects, setProjects] = useState<Project[]>([])
  const [analysis, setAnalysis] = useState<{
    abandonedCount: number; totalProjects: number; mostCommonAbandonPhase: string | null
  } | null>(null)
  const [addOpen, setAddOpen]             = useState(false)
  const [filterStatus, setFilterStatus]   = useState<ProjectStatus | 'all'>('all')

  const load = async () => {
    const ps = await window.api.projects.list()
    setProjects(ps)
    const an = await window.api.projects.getAnalysis()
    setAnalysis(an)
  }

  useEffect(() => { load() }, [])

  const displayed = filterStatus === 'all' ? projects : projects.filter(p => p.status === filterStatus)
  const abandonRate = analysis && analysis.totalProjects > 0
    ? Math.round((analysis.abandonedCount / analysis.totalProjects) * 100)
    : 0

  return (
    <div className="h-full overflow-y-auto scrollbar-none">

      {/* Cinematic header */}
      <div className="relative overflow-hidden px-6 pt-5 pb-5 flex-shrink-0" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
        <div className="pointer-events-none absolute -top-8 -left-8 w-52 h-32 rounded-full opacity-20"
          style={{ background: 'radial-gradient(ellipse, rgba(217,119,6,0.45) 0%, transparent 70%)' }}
        />
        <div className="pointer-events-none absolute top-0 left-0 right-0 h-px"
          style={{ background: 'linear-gradient(90deg, transparent 0%, rgba(217,119,6,0.35) 30%, rgba(217,119,6,0.12) 65%, transparent 100%)' }}
        />
        <div className="relative flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0"
              style={{ background: 'rgba(217,119,6,0.12)', border: '1px solid rgba(217,119,6,0.22)' }}
            >
              <FolderOpen size={15} className="text-amber-400/80" />
            </div>
            <div>
              <h2
                className="text-[15px] font-semibold leading-none"
                style={{ background: 'linear-gradient(135deg, rgba(255,255,255,0.85) 0%, rgba(255,255,255,0.52) 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}
              >
                Projects
              </h2>
              <p className="text-[10.5px] text-white/25 mt-0.5">
                {projects.length} project{projects.length !== 1 ? 's' : ''} tracked
              </p>
            </div>
          </div>
          <motion.button
            onClick={() => setAddOpen(true)}
            whileHover={{ scale: 1.03, y: -1 }}
            whileTap={{ scale: 0.97 }}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[12px] transition-all relative overflow-hidden"
            style={{ background: 'rgba(217,119,6,0.10)', border: '1px solid rgba(217,119,6,0.22)', color: 'rgba(251,191,36,0.80)' }}
          >
            <div className="pointer-events-none absolute top-0 left-0 right-0 h-px"
              style={{ background: 'linear-gradient(90deg, transparent, rgba(251,191,36,0.15), transparent)' }}
            />
            <Plus size={12} />
            New Project
          </motion.button>
        </div>
      </div>

      <div className="p-4 md:p-6 space-y-5 max-w-5xl mx-auto">
        {/* Analysis bar */}
        <AnimatePresence>
          {analysis && analysis.totalProjects >= 2 && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className={`rounded-xl border px-5 py-4 flex items-start gap-4 ${
                abandonRate > 50
                  ? 'border-red-900/25 bg-red-950/[0.06]'
                  : 'border-white/[0.05] bg-white/[0.015]'
              }`}
            >
              <TrendingDown size={14} className="text-white/30 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-[13px] text-white/60 font-medium">
                  {abandonRate}% abandon rate
                  {analysis.mostCommonAbandonPhase && (
                    <span className="text-white/30 font-normal"> · Most abandon at "{analysis.mostCommonAbandonPhase}" phase</span>
                  )}
                </p>
                <p className="text-[11px] text-white/25 mt-0.5">
                  {analysis.abandonedCount} abandoned out of {analysis.totalProjects} total
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Filter tabs */}
        <div className="flex gap-1.5">
          {(['all', ...STATUSES] as const).map(s => (
            <motion.button
              key={s}
              onClick={() => setFilterStatus(s)}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.94 }}
              className={`relative px-2.5 py-1 text-[11px] rounded-lg border transition-all duration-150 ${
                filterStatus === s
                  ? 'text-amber-300/80 border-amber-700/30 bg-amber-950/25'
                  : 'text-white/28 border-white/[0.05] hover:text-white/50 hover:border-white/[0.09]'
              }`}
            >
              {s}
            </motion.button>
          ))}
        </div>

        {/* Grid */}
        {displayed.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col items-center justify-center py-20 text-center"
          >
            <motion.div
              animate={{ rotate: [0, 8, -8, 0] }}
              transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
              className="text-white/12 mb-4"
            >
              <FolderOpen size={32} />
            </motion.div>
            <p className="text-[13px] text-white/35 mb-1">No projects yet</p>
            <p className="text-[11px] text-white/22 mb-5">Add a project to track your work and build pattern data.</p>
            <motion.button
              onClick={() => setAddOpen(true)}
              whileHover={{ scale: 1.04, y: -1 }}
              whileTap={{ scale: 0.97 }}
              className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-[12px] font-medium transition-all relative overflow-hidden"
              style={{ background: 'rgba(217,119,6,0.10)', border: '1px solid rgba(217,119,6,0.22)', color: 'rgba(251,191,36,0.80)' }}
            >
              <div className="pointer-events-none absolute top-0 left-0 right-0 h-px"
                style={{ background: 'linear-gradient(90deg, transparent, rgba(251,191,36,0.15), transparent)' }}
              />
              <Plus size={12} /> New Project
            </motion.button>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <AnimatePresence mode="popLayout">
              {displayed.map((p, i) => (
                <ProjectCard key={p.id} project={p} onUpdate={load} index={i} />
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      <AddProjectModal open={addOpen} onClose={() => setAddOpen(false)} onAdded={load} />
    </div>
  )
}
