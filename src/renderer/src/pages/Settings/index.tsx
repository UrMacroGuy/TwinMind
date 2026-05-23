import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Server, Download, Upload, RefreshCw, AlertTriangle, CheckCircle2,
  Cpu, HardDrive, Shield, Database, Activity, BookOpen,
  Brain, Sliders, Bell, Eye, Layers, Sparkles, Lock,
  Palette, Clock, Zap, ChevronRight, Key
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Input } from '@components/ui/Input'
import { useTwinStore } from '@store/twinStore'
import { useMemoryStore } from '@store/memoryStore'
import { useTutorialStore } from '@store/tutorialStore'
import { useToast } from '@store/toastStore'
import {
  useSettingsStore,
  type InferenceLevel,
  type DefaultPage,
  type ThemeMode,
  type DateFormat,
  type InsightFrequency,
} from '@store/settingsStore'
import { useLicenseStore, PRICES, type BillingPeriod } from '@store/licenseStore'
// NVIDIA key is stored via safeStorage (Electron) or localStorage (web)
// — the constant is imported in webApi.ts, not needed here
import type { MemoryType } from '../../../../shared/types'
import { MEMORY_TYPES, NVIDIA_API_KEY_STORAGE_KEY } from '../../../../shared/constants'

// ── Count-up hook ─────────────────────────────────────────────────────────────
function useCountUp(target: number, duration = 650, delay = 0) {
  const [value, setValue] = useState(0)
  useEffect(() => {
    if (target === 0) { setValue(0); return }
    let raf: number
    let startTime: number | null = null
    const timer = setTimeout(() => {
      const tick = (ts: number) => {
        if (!startTime) startTime = ts
        const progress = Math.min((ts - startTime) / duration, 1)
        const eased = 1 - Math.pow(1 - progress, 3)
        setValue(Math.round(eased * target))
        if (progress < 1) raf = requestAnimationFrame(tick)
      }
      raf = requestAnimationFrame(tick)
    }, delay)
    return () => { clearTimeout(timer); cancelAnimationFrame(raf) }
  }, [target, duration, delay])
  return value
}

// ── Shared sub-components ─────────────────────────────────────────────────────

function SectionLabel({ icon: Icon, children }: { icon?: LucideIcon; children: string }) {
  return (
    <div className="flex items-center gap-3 mb-5">
      {Icon && <Icon size={11} className="text-white/18 flex-shrink-0" />}
      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/20 whitespace-nowrap">
        {children}
      </p>
      <div className="flex-1 h-px bg-gradient-to-r from-white/[0.06] to-transparent" />
    </div>
  )
}

function Toggle({ enabled, onToggle, label, sub, pro }: {
  enabled: boolean; onToggle: () => void; label: string; sub?: string; pro?: boolean
}) {
  return (
    <div className="flex items-center justify-between py-3.5 border-b border-white/[0.04] last:border-0 gap-4">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="text-[13px] text-white/58 font-medium">{label}</p>
          {pro && (
            <span className="text-[8px] font-bold text-violet-400 bg-violet-500/10 border border-violet-500/15 px-1.5 py-0.5 rounded-full uppercase">Pro</span>
          )}
        </div>
        {sub && <p className="text-[11px] text-white/22 mt-0.5 leading-relaxed">{sub}</p>}
      </div>
      <motion.button
        onClick={onToggle}
        whileTap={{ scale: 0.92 }}
        className="relative inline-flex h-5 w-9 rounded-full flex-shrink-0 transition-all duration-200"
        style={enabled
          ? { background: 'linear-gradient(90deg, rgba(109,40,217,0.8) 0%, rgba(139,92,246,0.95) 100%)', boxShadow: '0 0 8px rgba(139,92,246,0.35)' }
          : { background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.08)' }
        }
      >
        <motion.span
          className="absolute top-[3px] h-3.5 w-3.5 rounded-full shadow-sm"
          style={{ background: enabled ? '#fff' : 'rgba(255,255,255,0.7)' }}
          animate={{ x: enabled ? 18 : 3 }}
          transition={{ type: 'spring', stiffness: 500, damping: 32 }}
        />
      </motion.button>
    </div>
  )
}

function StatRow({ label, value, highlight }: { label: string; value: string | number; highlight?: boolean }) {
  return (
    <div className="flex items-center justify-between py-2.5 border-b border-white/[0.04] last:border-0">
      <span className="text-[12px] text-white/32">{label}</span>
      <span className={`text-[12px] font-mono ${highlight ? 'text-white/65' : 'text-white/48'}`}>{value}</span>
    </div>
  )
}

function SegmentControl<T extends string>({
  value, options, onChange, id = 'seg'
}: {
  value: T
  options: { value: T; label: string; sub?: string }[]
  onChange: (v: T) => void
  id?: string
}) {
  return (
    <div className="relative flex rounded-xl border border-white/[0.07] bg-white/[0.02] p-0.5 gap-0.5">
      {options.map(opt => (
        <button
          key={opt.value}
          onClick={() => onChange(opt.value)}
          className={`relative flex-1 text-center py-1.5 px-3 text-[11px] font-medium transition-colors duration-150 rounded-[9px] z-10
            ${value === opt.value ? 'text-white/85' : 'text-white/28 hover:text-white/52'}`}
        >
          {value === opt.value && (
            <div
              className="absolute inset-0 rounded-[9px] border border-white/[0.08]"
              style={{ background: 'rgba(255,255,255,0.085)' }}
            />
          )}
          <span className="relative z-10">{opt.label}</span>
          {opt.sub && <span className="block relative z-10 text-[9px] text-white/20 mt-0.5 font-normal">{opt.sub}</span>}
        </button>
      ))}
    </div>
  )
}

function SettingRow({ label, sub, children, pro }: {
  label: string; sub?: string; children: React.ReactNode; pro?: boolean
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 py-3.5 border-b border-white/[0.04] last:border-0">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="text-[13px] text-white/58 font-medium">{label}</p>
          {pro && (
            <span className="text-[8px] font-bold text-violet-400 bg-violet-500/10 border border-violet-500/15 px-1.5 py-0.5 rounded-full uppercase">Pro</span>
          )}
        </div>
        {sub && <p className="text-[11px] text-white/22 mt-0.5 leading-relaxed">{sub}</p>}
      </div>
      <div className="flex-shrink-0">{children}</div>
    </div>
  )
}

// ── Plan section ──────────────────────────────────────────────────────────────
function PlanSection() {
  const navigate = useNavigate()
  const { tier, isPro, key, plan, activatedAt, deactivate } = useLicenseStore()
  const toast = useToast()
  const [billing] = useState<BillingPeriod>('yearly')

  const activatedDate = activatedAt
    ? new Date(activatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : null

  return (
    <div
      className="rounded-xl overflow-hidden relative"
      style={isPro
        ? {
            background: 'linear-gradient(135deg, rgba(139,92,246,0.1) 0%, rgba(56,189,248,0.05) 100%)',
            border: '1px solid rgba(139,92,246,0.28)',
          }
        : { background: 'rgba(255,255,255,0.015)', border: '1px solid rgba(255,255,255,0.05)' }
      }
    >
      {isPro && (
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-violet-400/40 to-transparent" />
      )}
      {!isPro && (
        <div className="pointer-events-none absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/[0.06] to-transparent" />
      )}

      <div className="p-5">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <div className="flex items-center gap-2.5 mb-1">
              <span className={`text-[14px] font-semibold ${isPro ? 'text-violet-300/90' : 'text-white/65'}`}>
                {isPro ? 'Pro Plan' : 'Free Plan'}
              </span>
              {isPro && (
                <motion.div
                  className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold"
                  style={{ background: 'rgba(139,92,246,0.18)', border: '1px solid rgba(139,92,246,0.3)', color: 'rgba(196,181,253,0.9)' }}
                  animate={{ opacity: [0.8, 1, 0.8] }}
                  transition={{ duration: 2.5, repeat: Infinity }}
                >
                  <Sparkles size={8} />
                  Active
                </motion.div>
              )}
            </div>
            {isPro ? (
              <p className="text-[12px] text-white/30">
                {plan === 'yearly' ? `$${PRICES.yearly}/yr` : `$${PRICES.monthly}/mo`} · Activated {activatedDate}
              </p>
            ) : (
              <p className="text-[12px] text-white/30">
                30 memories · 3 projects · basic features
              </p>
            )}
          </div>

          {!isPro ? (
            <motion.button
              onClick={() => navigate('/pricing')}
              whileHover={{ scale: 1.03, y: -0.5 }}
              whileTap={{ scale: 0.97 }}
              className="group relative flex items-center gap-1.5 px-4 py-2 rounded-xl text-[12px] font-semibold overflow-hidden flex-shrink-0"
              style={{
                background: 'linear-gradient(135deg, rgba(109,40,217,0.85) 0%, rgba(139,92,246,1) 100%)',
                boxShadow: '0 0 18px rgba(139,92,246,0.22)',
                color: '#fff',
              }}
            >
              <motion.div
                className="absolute inset-0 opacity-0 group-hover:opacity-100 pointer-events-none"
                style={{ background: 'linear-gradient(105deg, transparent 30%, rgba(255,255,255,0.12) 50%, transparent 70%)' }}
              />
              <Sparkles size={11} className="relative z-10" />
              <span className="relative z-10">Upgrade to Pro</span>
              <ChevronRight size={11} className="relative z-10" />
            </motion.button>
          ) : (
            <motion.button
              onClick={() => { deactivate(); toast.info('License deactivated') }}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              className="text-[11px] text-red-400/45 hover:text-red-400/75 border border-red-900/20 hover:border-red-900/40 px-3 py-1.5 rounded-lg transition-all flex-shrink-0"
            >
              Deactivate
            </motion.button>
          )}
        </div>

        {/* Pro feature highlights */}
        {!isPro && (
          <div className="grid grid-cols-2 gap-1.5 pt-3 border-t border-white/[0.04]">
            {[
              { icon: Zap,     label: 'Future Self' },
              { icon: RefreshCw, label: 'Past Self' },
              { icon: Eye,     label: 'Full Blind Spots' },
              { icon: Database, label: 'Knowledge Graph' },
            ].map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center gap-2 text-[11px] text-white/22">
                <div className="w-4 h-4 rounded flex items-center justify-center bg-violet-500/10">
                  <Icon size={9} className="text-violet-400/50" />
                </div>
                {label}
              </div>
            ))}
          </div>
        )}

        {/* License key display */}
        {isPro && key && (
          <div className="pt-3 border-t border-white/[0.04]">
            <div className="flex items-center gap-2 mb-1.5">
              <Key size={10} className="text-white/18" />
              <span className="text-[10px] text-white/22">License key</span>
            </div>
            <p className="text-[11px] font-mono text-white/30 bg-white/[0.03] px-3 py-1.5 rounded-lg border border-white/[0.05]">
              {key}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

// ── Main component ────────────────────────────────────────────────────────────
export default function Settings() {
  const { profile, recompute, isRecomputing } = useTwinStore()
  const { memories } = useMemoryStore()
  const { restart: restartTutorial } = useTutorialStore()
  const toast = useToast()
  const s = useSettingsStore()
  const navigate = useNavigate()

  // Key input state — only exists while the user is typing, never persisted in renderer
  const [nvidiaKeyInput,   setNvidiaKeyInput]   = useState('')
  const [nvidiaKeyVisible, setNvidiaKeyVisible] = useState(false)
  const [nvidiaSaved,      setNvidiaSaved]      = useState(false)
  const [nvidiaActive,     setNvidiaActive]     = useState(false)   // from main process
  const [saved,            setSaved]            = useState(false)
  const [exportDone,       setExportDone]       = useState(false)
  const [importing,        setImporting]        = useState(false)
  const [importDone,       setImportDone]       = useState(false)
  const [importCount,      setImportCount]      = useState(0)
  const [importError,      setImportError]      = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  const memCount    = useCountUp(memories.length, 500, 150)
  const evidence    = useCountUp(profile?.evidenceCount ?? 0, 650, 200)
  const growthScore = useCountUp(profile?.growthScore ?? 0, 700, 280)

  const confidence  = profile?.confidence ?? 0
  const healthLabel = confidence > 0.65 ? 'Strong' : confidence > 0.3 ? 'Growing' : confidence > 0 ? 'Early stage' : 'No data yet'
  const healthColor = confidence > 0.65 ? 'text-emerald-400' : confidence > 0.3 ? 'text-amber-400' : 'text-white/28'
  const dotColor    = confidence > 0.65 ? 'bg-emerald-400' : confidence > 0.3 ? 'bg-amber-400' : 'bg-white/20'

  const lastUpdated = profile
    ? new Date(profile.updatedAt).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
    : '—'

  // Query whether a key is already stored (on mount)
  useEffect(() => {
    const nv = (window as Window & { nvidiaKey?: { hasKey: () => Promise<{ active: boolean }> } }).nvidiaKey
    if (nv) {
      nv.hasKey().then(r => setNvidiaActive(r.active)).catch(() => {})
    }
  }, [])

  const saveNvidiaKey = async () => {
    const trimmed = nvidiaKeyInput.trim()
    if (!trimmed) return
    const nv = (window as Window & { nvidiaKey?: { set: (k: string) => Promise<{ success: boolean; active: boolean }> } }).nvidiaKey
    try {
      if (nv) {
        const result = await nv.set(trimmed)
        setNvidiaActive(result.active)
        setNvidiaSaved(true)
        setNvidiaKeyInput('')   // clear input — key is now held only in main process
        toast.success(result.active ? 'AI key stored securely — engine active' : 'Key saved (encryption unavailable on this OS)')
      } else {
        // Web fallback — localStorage only, no safeStorage
        localStorage.setItem(NVIDIA_API_KEY_STORAGE_KEY, trimmed)
        setNvidiaActive(trimmed.length > 20)
        setNvidiaSaved(true)
        setNvidiaKeyInput('')
        toast.success('AI key saved')
      }
    } catch { toast.error('Failed to save key') }
    setTimeout(() => setNvidiaSaved(false), 2500)
  }

  const clearNvidiaKey = async () => {
    const nv = (window as Window & { nvidiaKey?: { clear: () => Promise<{ success: boolean }> } }).nvidiaKey
    if (nv) {
      await nv.clear().catch(() => {})
    } else {
      localStorage.removeItem(NVIDIA_API_KEY_STORAGE_KEY)
    }
    setNvidiaActive(false)
    setNvidiaKeyInput('')
    toast.success('AI key removed')
  }

  const exportData = () => {
    const data = { memories, profile, exportedAt: new Date().toISOString(), version: '1.0.0' }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement('a')
    a.href     = url
    a.download = `twinmind-export-${Date.now()}.json`
    a.click()
    URL.revokeObjectURL(url)
    setExportDone(true)
    toast.success('Data exported to JSON')
    setTimeout(() => setExportDone(false), 2500)
  }

  const importData = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    e.target.value = ''   // reset so the same file can be picked again
    setImporting(true)
    setImportError('')

    try {
      const text = await file.text()
      const data = JSON.parse(text) as { memories?: unknown[]; version?: string }

      if (!Array.isArray(data.memories) || data.memories.length === 0) {
        setImportError('No memories found in this file.')
        toast.error('No memories found in this export file')
        return
      }

      let count = 0; let failed = 0
      for (const m of data.memories as Record<string, unknown>[]) {
        try {
          await window.api.memory.create({
            content:    String(m.content ?? ''),
            type:       (m.type as 'journal' | 'insight' | 'goal' | 'experience' | 'reflection' | 'note') ?? 'note',
            importance: typeof m.importance === 'number' ? m.importance : 0.5,
            tags:       Array.isArray(m.tags) ? m.tags as string[] : [],
            source:     'import',
            metadata:   { ...(typeof m.metadata === 'object' && m.metadata ? m.metadata as Record<string, unknown> : {}), importedAt: Date.now() },
          })
          count++
        } catch { failed++ }
      }

      setImportCount(count)
      setImportDone(true)
      if (failed > 0) toast.warning(`Imported ${count} memories (${failed} skipped)`)
      else            toast.success(`Imported ${count} ${count === 1 ? 'memory' : 'memories'} ✓`)

      // Rebuild twin profile from the merged memory set
      recompute().catch(() => {})
      setTimeout(() => { setImportDone(false); setImportCount(0) }, 4000)
    } catch {
      setImportError('Invalid file — use a TwinMind .json export.')
      toast.error('Import failed — not a valid TwinMind export')
    } finally {
      setImporting(false)
    }
  }

  const section = (delay: number) => ({
    initial: { opacity: 0, y: 10 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.4, delay, ease: [0.16, 1, 0.3, 1] as const }
  })

  return (
    <div className="h-full overflow-y-auto scrollbar-none">
      <div className="p-4 md:p-8 max-w-[600px] mx-auto space-y-10 md:space-y-12">

        {/* ── Header ──────────────────────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        >
          <h2 className="text-[17px] font-semibold text-white/80 tracking-tight mb-1">Settings</h2>
          <p className="text-[12px] text-white/25">Configure how TwinMind learns and behaves.</p>
        </motion.div>

        {/* ── Plan ────────────────────────────────────────────────────────── */}
        <motion.section {...section(0.05)}>
          <SectionLabel icon={Sparkles}>Your Plan</SectionLabel>
          <PlanSection />
        </motion.section>

        {/* ── Twin Status ─────────────────────────────────────────────────── */}
        <motion.section {...section(0.09)}>
          <SectionLabel icon={Brain}>Twin Status</SectionLabel>

          <div className="rounded-xl border border-white/[0.05] bg-white/[0.015] p-5 mb-3 relative overflow-hidden">
            <div className="pointer-events-none absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/[0.06] to-transparent" />

            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="relative flex-shrink-0">
                  <div className={`w-2 h-2 rounded-full ${dotColor}`} />
                  {confidence > 0 && (
                    <motion.div
                      className={`absolute inset-0 rounded-full ${dotColor}`}
                      animate={{ scale: [1, 2.4, 1], opacity: [0.6, 0, 0.6] }}
                      transition={{ duration: 2.8, repeat: Infinity }}
                    />
                  )}
                </div>
                <span className="text-[12px] text-white/45 font-medium">Twin Health</span>
              </div>
              <span className={`text-[11px] font-mono ${healthColor}`}>{healthLabel}</span>
            </div>

            <div className="h-[3px] rounded-full bg-white/[0.05] overflow-hidden mb-5">
              <motion.div
                className={`h-full rounded-full ${confidence > 0.65 ? 'bg-emerald-400/55' : confidence > 0.3 ? 'bg-amber-400/55' : 'bg-white/20'}`}
                initial={{ width: 0 }}
                animate={{ width: `${confidence * 100}%` }}
                transition={{ duration: 1.3, ease: [0.16, 1, 0.3, 1], delay: 0.35 }}
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              {[
                { label: 'Memories', value: memCount },
                { label: 'Evidence', value: evidence },
                { label: 'Growth',   value: growthScore }
              ].map(({ label, value }) => (
                <div key={label} className="text-center">
                  <div className="text-[22px] font-mono font-semibold text-white/70 tabular-nums leading-none mb-1">{value}</div>
                  <div className="text-[10px] text-white/22">{label}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-white/[0.05] bg-white/[0.015] px-4 py-0.5 mb-4">
            <StatRow label="Overall confidence" value={`${Math.round(confidence * 100)}%`} highlight />
            <StatRow label="Last recomputed"    value={lastUpdated} />
          </div>

          <motion.button
            onClick={() => { recompute(); toast.info('Recomputing twin profile…') }}
            disabled={isRecomputing}
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.97 }}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-[12px] text-white/40 hover:text-white/65 border border-white/[0.06] hover:border-white/[0.10] hover:bg-white/[0.03] disabled:opacity-30 transition-all"
          >
            <motion.div
              animate={{ rotate: isRecomputing ? 360 : 0 }}
              transition={{ duration: 1, repeat: isRecomputing ? Infinity : 0, ease: 'linear' }}
            >
              <RefreshCw size={11} />
            </motion.div>
            {isRecomputing ? 'Recomputing…' : 'Force Recompute'}
          </motion.button>
        </motion.section>

        {/* ── Twin Learning ────────────────────────────────────────────────── */}
        <motion.section {...section(0.13)}>
          <SectionLabel icon={Brain}>Twin Learning</SectionLabel>

          <div className="rounded-xl border border-white/[0.05] bg-white/[0.015] overflow-hidden relative mb-4">
            <div className="pointer-events-none absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/[0.06] to-transparent" />
            <div className="px-5 divide-y divide-white/[0.04]">
              <Toggle
                label="Recompute on save"
                sub="Re-analyze your personality profile each time you add a memory."
                enabled={s.recomputeOnSave}
                onToggle={() => s.set({ recomputeOnSave: !s.recomputeOnSave })}
              />
              <Toggle
                label="Auto-tag suggestions"
                sub="Automatically suggest relevant tags based on memory content."
                enabled={s.autoTagEnabled}
                onToggle={() => s.set({ autoTagEnabled: !s.autoTagEnabled })}
              />
              <Toggle
                label="Show growth score"
                sub="Display the growth score card on the Dashboard."
                enabled={s.showGrowthScore}
                onToggle={() => s.set({ showGrowthScore: !s.showGrowthScore })}
              />
            </div>
          </div>

          <div className="space-y-2 mb-4">
            <p className="text-[11px] text-white/28 font-medium mb-3">Inference intensity</p>
            <SegmentControl<InferenceLevel>
              id="inference"
              value={s.inferenceLevel}
              onChange={v => { s.set({ inferenceLevel: v }); toast.success(`Inference set to ${v}`) }}
              options={[
                { value: 'conservative', label: 'Conservative', sub: 'Higher certainty' },
                { value: 'balanced',     label: 'Balanced',     sub: 'Recommended' },
                { value: 'aggressive',   label: 'Aggressive',   sub: 'More patterns' },
              ]}
            />
            <p className="text-[10px] text-white/18 leading-relaxed mt-2">
              Conservative requires stronger evidence before drawing conclusions. Aggressive surfaces more patterns, including weak signals.
            </p>
          </div>

          <div className="space-y-2">
            <p className="text-[11px] text-white/28 font-medium mb-3">Insight frequency</p>
            <SegmentControl<InsightFrequency>
              id="insight-freq"
              value={s.insightFrequency}
              onChange={v => s.set({ insightFrequency: v })}
              options={[
                { value: 'always',  label: 'Always' },
                { value: 'daily',   label: 'Daily' },
                { value: 'weekly',  label: 'Weekly' },
              ]}
            />
          </div>
        </motion.section>

        {/* ── Memory Defaults ───────────────────────────────────────────────── */}
        <motion.section {...section(0.17)}>
          <SectionLabel icon={Layers}>Memory Defaults</SectionLabel>

          <div className="rounded-xl border border-white/[0.05] bg-white/[0.015] overflow-hidden relative">
            <div className="pointer-events-none absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/[0.06] to-transparent" />
            <div className="px-5 divide-y divide-white/[0.04]">
              <SettingRow
                label="Default memory type"
                sub="Pre-selected type when you open Add Memory."
              >
                <select
                  value={s.defaultMemoryType}
                  onChange={e => s.set({ defaultMemoryType: e.target.value as MemoryType })}
                  className="bg-white/[0.05] border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-[12px] text-white/55 outline-none focus:border-white/[0.16] transition-colors cursor-pointer"
                >
                  {MEMORY_TYPES.map(t => (
                    <option key={t} value={t} className="bg-[#111] text-white/70">
                      {t.charAt(0).toUpperCase() + t.slice(1)}
                    </option>
                  ))}
                </select>
              </SettingRow>

              <SettingRow
                label="Default importance"
                sub="Pre-filled importance level (1 = low, 10 = critical)."
              >
                <div className="flex items-center gap-2.5 w-36">
                  <input
                    type="range" min={0.1} max={1} step={0.1}
                    value={s.defaultImportance}
                    onChange={e => s.set({ defaultImportance: parseFloat(e.target.value) })}
                    className="flex-1 accent-white/60 cursor-pointer"
                  />
                  <span className="text-[11px] font-mono text-white/40 w-6 text-right">
                    {Math.round(s.defaultImportance * 10)}
                  </span>
                </div>
              </SettingRow>
            </div>
          </div>
        </motion.section>

        {/* ── Display ──────────────────────────────────────────────────────── */}
        <motion.section {...section(0.20)}>
          <SectionLabel icon={Palette}>Display</SectionLabel>

          <div className="rounded-xl border border-white/[0.05] bg-white/[0.015] overflow-hidden relative mb-4">
            <div className="pointer-events-none absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/[0.06] to-transparent" />
            <div className="px-5 divide-y divide-white/[0.04]">
              <Toggle
                label="Start with sidebar collapsed"
                sub="Open the app with the sidebar in compact icon-only mode."
                enabled={s.sidebarCollapsedDefault}
                onToggle={() => s.set({ sidebarCollapsedDefault: !s.sidebarCollapsedDefault })}
              />
              <Toggle
                label="Compact memory cards"
                sub="Show memory cards in a condensed single-line style."
                enabled={s.compactMemoryCards}
                onToggle={() => s.set({ compactMemoryCards: !s.compactMemoryCards })}
              />
              <Toggle
                label="Show entry timestamps"
                sub="Display exact time below each memory card."
                enabled={s.showTimestamps}
                onToggle={() => s.set({ showTimestamps: !s.showTimestamps })}
              />
              <Toggle
                label="UI animations"
                sub="Enable page transitions, hover effects and motion. Disable for performance."
                enabled={s.animationsEnabled}
                onToggle={() => s.set({ animationsEnabled: !s.animationsEnabled })}
              />
              <Toggle
                label="Confidence in sidebar"
                sub="Show the twin confidence widget at the bottom of the sidebar."
                enabled={s.showConfidenceInSidebar}
                onToggle={() => s.set({ showConfidenceInSidebar: !s.showConfidenceInSidebar })}
              />
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <p className="text-[11px] text-white/28 font-medium mb-3">Theme</p>
              <SegmentControl<ThemeMode>
                id="theme"
                value={s.themeMode}
                onChange={v => { s.set({ themeMode: v }); toast.success(`Theme: ${v}`) }}
                options={[
                  { value: 'dark',   label: 'Dark',   sub: '#080808' },
                  { value: 'darker', label: 'Darker', sub: '#050505' },
                  { value: 'oled',   label: 'OLED',   sub: '#000000' },
                ]}
              />
            </div>

            <div>
              <p className="text-[11px] text-white/28 font-medium mb-3">Date format</p>
              <SegmentControl<DateFormat>
                id="date-fmt"
                value={s.dateFormat}
                onChange={v => s.set({ dateFormat: v })}
                options={[
                  { value: 'relative', label: 'Relative',  sub: '2 days ago' },
                  { value: 'absolute', label: 'Absolute',  sub: 'May 18, 2026' },
                  { value: 'mixed',    label: 'Mixed',     sub: 'Smart blend' },
                ]}
              />
            </div>

            <SettingRow label="Launch page" sub="Which page opens when you start TwinMind.">
              <SegmentControl<DefaultPage>
                id="launch-page"
                value={s.defaultPage}
                onChange={v => s.set({ defaultPage: v })}
                options={[
                  { value: '/dashboard', label: 'Dashboard' },
                  { value: '/memories',  label: 'Memory' },
                  { value: '/twin',      label: 'Twin' },
                ]}
              />
            </SettingRow>
          </div>
        </motion.section>

        {/* ── Daily Prompts & Insights ──────────────────────────────────────── */}
        <motion.section {...section(0.23)}>
          <SectionLabel icon={Zap}>Daily Prompts &amp; Insights</SectionLabel>

          <div className="rounded-xl border border-white/[0.05] bg-white/[0.015] overflow-hidden relative">
            <div className="pointer-events-none absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/[0.06] to-transparent" />
            <div className="px-5 divide-y divide-white/[0.04]">
              <Toggle
                label="Daily reflection prompt"
                sub="Show a personalized reflection question each day based on your twin."
                enabled={s.dailyPromptEnabled}
                onToggle={() => s.set({ dailyPromptEnabled: !s.dailyPromptEnabled })}
              />
            </div>
          </div>
        </motion.section>

        {/* ── Notifications ────────────────────────────────────────────────── */}
        <motion.section {...section(0.26)}>
          <SectionLabel icon={Bell}>Notifications</SectionLabel>

          <div className="rounded-xl border border-white/[0.05] bg-white/[0.015] overflow-hidden relative">
            <div className="pointer-events-none absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/[0.06] to-transparent" />
            <div className="px-5 divide-y divide-white/[0.04]">
              <Toggle
                label="Milestone alerts"
                sub="Notify when you unlock a new feature (5, 10, 15 memories)."
                enabled={s.notifyOnMilestone}
                onToggle={() => s.set({ notifyOnMilestone: !s.notifyOnMilestone })}
              />
              <Toggle
                label="Blind spot detected"
                sub="Notify when the engine surfaces a new blind spot."
                enabled={s.notifyOnBlindSpot}
                onToggle={() => s.set({ notifyOnBlindSpot: !s.notifyOnBlindSpot })}
              />
              <Toggle
                label="Daily prompt reminder"
                sub="Morning notification to add your daily reflection."
                enabled={s.notifyDailyPrompt}
                onToggle={() => s.set({ notifyDailyPrompt: !s.notifyDailyPrompt })}
              />
            </div>
          </div>
        </motion.section>

        {/* ── Privacy & Security ────────────────────────────────────────────── */}
        <motion.section {...section(0.29)}>
          <SectionLabel icon={Shield}>Privacy &amp; Security</SectionLabel>

          <div className="rounded-xl border border-white/[0.05] bg-white/[0.015] overflow-hidden relative mb-4">
            <div className="pointer-events-none absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/[0.06] to-transparent" />
            <div className="px-5 divide-y divide-white/[0.04]">
              <Toggle
                label="Privacy blur"
                sub="Blur app content when the window loses focus — for screen sharing."
                enabled={s.privacyBlur}
                onToggle={() => s.set({ privacyBlur: !s.privacyBlur })}
              />
              <Toggle
                label="Lock on idle"
                sub="Require a click to resume after 5 minutes of inactivity."
                enabled={s.passwordLock}
                onToggle={() => s.set({ passwordLock: !s.passwordLock })}
                pro
              />
            </div>
          </div>

          <div className="space-y-2">
            {[
              { icon: Database, label: 'Local SQLite database',  sub: 'All memories and profiles stored locally on your device — never on external servers.' },
              { icon: Activity, label: 'No telemetry',           sub: 'No usage data, analytics, or behavioral tracking of any kind.' },
              { icon: Shield,   label: 'NVIDIA AI inference',    sub: 'AI processing uses NVIDIA\'s API. Only inference requests are sent — your raw memories stay on your device.' }
            ].map(({ icon: Icon, label, sub }) => (
              <div key={label} className="flex items-start gap-3 px-4 py-3.5 rounded-xl border border-white/[0.04] bg-white/[0.01]">
                <div className="p-1.5 rounded-lg bg-white/[0.03] flex-shrink-0 mt-0.5">
                  <Icon size={11} className="text-white/22" />
                </div>
                <div>
                  <p className="text-[12px] font-medium text-white/45">{label}</p>
                  <p className="text-[11px] text-white/22 mt-0.5 leading-relaxed">{sub}</p>
                </div>
              </div>
            ))}
          </div>
        </motion.section>

        {/* ── NVIDIA AI Engine ──────────────────────────────────────────────── */}
        <motion.section {...section(0.32)}>
          <div className="flex items-center gap-3 mb-5">
            <Zap size={11} className="text-white/18 flex-shrink-0" />
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/20 whitespace-nowrap">AI Engine</p>
            <div className="flex-1 h-px bg-gradient-to-r from-white/[0.06] to-transparent" />
            <AnimatePresence>
              {nvidiaActive && (
                <motion.span
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  className="text-[9px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full"
                >
                  ACTIVE
                </motion.span>
              )}
            </AnimatePresence>
          </div>

          <p className="text-[12px] text-white/25 leading-relaxed mb-4">
            Connect your NVIDIA API key to unlock AI-powered analysis — personality insights, blind spot detection, weekly digest, Future Self, Past Self, and Debate simulations. All powered by Mistral 675B.
          </p>

          <div className="rounded-xl border border-white/[0.05] bg-white/[0.015] p-4 space-y-4">

            {/* Current status banner */}
            <div className={`flex items-center gap-3 px-3 py-2.5 rounded-lg border ${nvidiaActive
              ? 'border-emerald-500/15 bg-emerald-500/[0.05]'
              : 'border-white/[0.04] bg-white/[0.02]'
            }`}>
              <div className={`w-2 h-2 rounded-full flex-shrink-0 ${nvidiaActive ? 'bg-emerald-400' : 'bg-white/15'}`}>
                {nvidiaActive && (
                  <motion.div
                    className="w-2 h-2 rounded-full bg-emerald-400"
                    animate={{ scale: [1, 2, 1], opacity: [0.7, 0, 0.7] }}
                    transition={{ duration: 2.4, repeat: Infinity }}
                  />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className={`text-[11px] font-medium ${nvidiaActive ? 'text-emerald-400/80' : 'text-white/25'}`}>
                  {nvidiaActive ? 'Mistral 675B active — all analysis is AI-powered' : 'Built-in pattern engine · no API key set'}
                </p>
                {nvidiaActive && (
                  <p className="text-[10px] text-white/20 mt-0.5">
                    Key stored securely using OS encryption · never accessible from browser
                  </p>
                )}
              </div>
              {nvidiaActive && (
                <button
                  onClick={clearNvidiaKey}
                  className="text-[10px] text-white/20 hover:text-red-400/60 transition-colors flex-shrink-0"
                >
                  Remove
                </button>
              )}
            </div>

            {/* Key entry (shown whether or not key exists — lets user update it) */}
            <div>
              <label className="block text-[10px] text-white/28 font-medium mb-1.5 uppercase tracking-wider">
                {nvidiaActive ? 'Update API Key' : 'Enter API Key'}
              </label>
              <div className="relative">
                <input
                  type={nvidiaKeyVisible ? 'text' : 'password'}
                  value={nvidiaKeyInput}
                  onChange={e => setNvidiaKeyInput(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') saveNvidiaKey() }}
                  placeholder="nvapi-…"
                  className="w-full bg-white/[0.04] border border-white/[0.07] rounded-lg px-3 py-2.5 text-[12px] text-white/65 placeholder:text-white/18 focus:outline-none focus:border-white/[0.12] pr-9 font-mono tracking-wider"
                  autoComplete="off"
                  spellCheck={false}
                />
                <button
                  onClick={() => setNvidiaKeyVisible(v => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/20 hover:text-white/50 transition-colors"
                  tabIndex={-1}
                >
                  <Eye size={12} />
                </button>
              </div>
              <p className="text-[10px] text-white/15 mt-1.5">
                Stored with OS-level encryption (Windows DPAPI / macOS Keychain). The key is never readable from the app after saving.
              </p>
            </div>

            {/* Model info row */}
            <div className="flex items-center justify-between py-1">
              <div>
                <p className="text-[10px] text-white/22 uppercase tracking-wider">Model</p>
                <p className="text-[11px] text-white/45 font-mono">mistral-large-3-675b-instruct</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] text-white/22 uppercase tracking-wider">Powers</p>
                <p className="text-[10px] text-white/35">Insights · Blind spots · Digest · Simulations</p>
              </div>
            </div>

            {/* Save button */}
            <motion.button
              onClick={saveNvidiaKey}
              disabled={!nvidiaKeyInput.trim()}
              whileHover={{ scale: nvidiaKeyInput.trim() ? 1.01 : 1 }}
              whileTap={{ scale: nvidiaKeyInput.trim() ? 0.97 : 1 }}
              className={`w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-[12px] border transition-all duration-150 ${
                nvidiaKeyInput.trim()
                  ? 'text-white/55 border-white/[0.08] hover:bg-white/[0.04] hover:text-white/75 hover:border-white/[0.12]'
                  : 'text-white/18 border-white/[0.04] cursor-not-allowed'
              }`}
            >
              <AnimatePresence mode="wait">
                {nvidiaSaved ? (
                  <motion.span key="ok" initial={{ opacity: 0, scale: 0.88 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="flex items-center gap-1.5">
                    <CheckCircle2 size={11} className="text-emerald-400" /> Saved securely
                  </motion.span>
                ) : (
                  <motion.span key="save" initial={{ opacity: 0, scale: 0.88 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="flex items-center gap-1.5">
                    <Lock size={11} /> Save Key Securely
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>
          </div>
        </motion.section>

        {/* ── Data Management ──────────────────────────────────────────────── */}
        <motion.section {...section(0.35)}>
          <SectionLabel icon={HardDrive}>Data Management</SectionLabel>

          <div className="rounded-xl border border-white/[0.05] bg-white/[0.015] overflow-hidden relative mb-4">
            <div className="pointer-events-none absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/[0.06] to-transparent" />

            <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.04]">
              <div>
                <p className="text-[13px] text-white/58 font-medium">Export all data</p>
                <p className="text-[11px] text-white/22 mt-0.5">Memories, twin profile, and projects as JSON.</p>
              </div>
              <motion.button
                onClick={exportData}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.96 }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-[12px] text-white/40 hover:text-white/65 border border-white/[0.06] hover:border-white/[0.10] hover:bg-white/[0.03] transition-all min-w-[80px] justify-center"
              >
                <AnimatePresence mode="wait">
                  {exportDone ? (
                    <motion.span key="done" initial={{ opacity: 0, y: 3 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -3 }} className="flex items-center gap-1.5">
                      <CheckCircle2 size={11} className="text-emerald-400" /> Exported
                    </motion.span>
                  ) : (
                    <motion.span key="exp" initial={{ opacity: 0, y: 3 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -3 }} className="flex items-center gap-1.5">
                      <Download size={11} /> Export
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>
            </div>

            {/* ── Import row ──────────────────────────────────────── */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.04]">
              <div className="min-w-0 flex-1 pr-4">
                <p className="text-[13px] text-white/58 font-medium">Import data</p>
                <p className={`text-[11px] mt-0.5 leading-relaxed transition-colors ${importError ? 'text-red-400/65' : importDone ? 'text-emerald-400/65' : 'text-white/22'}`}>
                  {importError
                    ? importError
                    : importDone
                    ? `${importCount} ${importCount === 1 ? 'memory' : 'memories'} imported successfully`
                    : 'Restore from a TwinMind .json export — works across devices.'}
                </p>
              </div>

              {/* Hidden file input */}
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={importData}
              />

              <motion.button
                onClick={() => fileInputRef.current?.click()}
                disabled={importing}
                whileHover={{ scale: importing ? 1 : 1.03 }}
                whileTap={{ scale: importing ? 1 : 0.96 }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-[12px] border transition-all min-w-[80px] justify-center disabled:opacity-40 text-white/40 hover:text-white/65 border-white/[0.06] hover:border-white/[0.10] hover:bg-white/[0.03]"
              >
                <AnimatePresence mode="wait">
                  {importing ? (
                    <motion.span key="loading" initial={{ opacity: 0, y: 3 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -3 }} className="flex items-center gap-1.5">
                      <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}>
                        <RefreshCw size={11} />
                      </motion.div>
                      Importing…
                    </motion.span>
                  ) : importDone ? (
                    <motion.span key="done" initial={{ opacity: 0, y: 3 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -3 }} className="flex items-center gap-1.5">
                      <CheckCircle2 size={11} className="text-emerald-400" /> Done
                    </motion.span>
                  ) : (
                    <motion.span key="import" initial={{ opacity: 0, y: 3 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -3 }} className="flex items-center gap-1.5">
                      <Upload size={11} /> Import
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>
            </div>

            <div className="px-5 divide-y divide-white/[0.04]">
              <SettingRow label="Memory retention" sub="Auto-delete memories older than this period (0 = keep forever).">
                <div className="flex items-center gap-2.5 w-40">
                  <input
                    type="range" min={0} max={36} step={1}
                    value={s.retentionMonths}
                    onChange={e => s.set({ retentionMonths: parseInt(e.target.value) })}
                    className="flex-1 accent-white/60 cursor-pointer"
                  />
                  <span className="text-[11px] font-mono text-white/40 w-16 text-right whitespace-nowrap">
                    {s.retentionMonths === 0 ? 'Forever' : `${s.retentionMonths}mo`}
                  </span>
                </div>
              </SettingRow>
            </div>

            <div className="flex items-center gap-2 px-5 py-3 bg-white/[0.008] border-t border-white/[0.04]">
              <Shield size={10} className="text-white/15 flex-shrink-0" />
              <span className="text-[10px] text-white/18">Memories stored locally · AI powered by NVIDIA</span>
            </div>
          </div>
        </motion.section>

        {/* ── Help ─────────────────────────────────────────────────────────── */}
        <motion.section {...section(0.38)}>
          <SectionLabel icon={BookOpen}>Help</SectionLabel>

          <div className="rounded-xl border border-white/[0.05] bg-white/[0.015] overflow-hidden relative">
            <div className="pointer-events-none absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/[0.06] to-transparent" />
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.04]">
              <div>
                <p className="text-[13px] text-white/58 font-medium">Restart onboarding</p>
                <p className="text-[11px] text-white/22 mt-0.5">Walk through the TwinMind intro tour again.</p>
              </div>
              <motion.button
                onClick={() => { restartTutorial(); toast.info('Tour restarted') }}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.96 }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-[12px] text-white/40 hover:text-white/65 border border-white/[0.06] hover:border-white/[0.10] hover:bg-white/[0.03] transition-all"
              >
                <BookOpen size={11} /> Restart
              </motion.button>
            </div>
            <div className="flex items-center justify-between px-5 py-4">
              <div>
                <p className="text-[13px] text-white/58 font-medium">Reset all settings</p>
                <p className="text-[11px] text-white/22 mt-0.5">Restore all preferences to their defaults.</p>
              </div>
              <motion.button
                onClick={() => { s.reset(); toast.success('Settings reset to defaults') }}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.96 }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-[12px] text-white/40 hover:text-white/65 border border-white/[0.06] hover:border-white/[0.10] hover:bg-white/[0.03] transition-all"
              >
                <RefreshCw size={11} /> Reset
              </motion.button>
            </div>
          </div>
        </motion.section>

        {/* ── Danger Zone ──────────────────────────────────────────────────── */}
        <motion.section {...section(0.41)}>
          <SectionLabel>Danger Zone</SectionLabel>
          <div className="rounded-xl border border-red-900/25 bg-red-950/[0.05] overflow-hidden relative">
            <div className="pointer-events-none absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-red-400/[0.08] to-transparent" />
            <div className="flex items-center justify-between px-5 py-4">
              <div>
                <p className="text-[13px] text-red-400/65 font-medium">Reset twin</p>
                <p className="text-[11px] text-white/20 mt-0.5">Clears all computed insights. Your memories are preserved.</p>
              </div>
              <motion.button
                onClick={() => { recompute(); toast.warning('Twin reset — rebuilding from scratch') }}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.96 }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-[12px] text-red-400/55 hover:text-red-400/88 border border-red-900/28 hover:border-red-900/48 hover:bg-red-950/20 transition-all"
              >
                <AlertTriangle size={11} /> Reset
              </motion.button>
            </div>
          </div>
        </motion.section>

        {/* ── Footer ───────────────────────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="flex items-center justify-center gap-2 pb-8"
        >
          <p className="text-[10px] text-white/15">TwinMind v1.0.0</p>
          <div className="w-0.5 h-0.5 rounded-full bg-white/12" />
          <p className="text-[10px] text-white/15">AI-powered</p>
          <div className="w-0.5 h-0.5 rounded-full bg-white/12" />
          <p className="text-[10px] text-white/15">Private data</p>
        </motion.div>
      </div>
    </div>
  )
}
