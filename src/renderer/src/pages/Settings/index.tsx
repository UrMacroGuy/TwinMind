import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Download, Upload, RefreshCw, CheckCircle2,
  HardDrive, Shield, Database, Activity, BookOpen,
  Brain, Bell, Layers,
  Palette, Zap, ChevronRight, AlertTriangle,
  Cloud, Wifi, WifiOff, Copy, Check, Loader2,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useTwinStore } from '@store/twinStore'
import { useMemoryStore } from '@store/memoryStore'
import { useTutorialStore } from '@store/tutorialStore'
import { useToast } from '@store/toastStore'
import { useSyncStore } from '@store/syncStore'
import {
  useSettingsStore,
  type InferenceLevel,
  type DefaultPage,
  type ThemeMode,
  type DateFormat,
  type InsightFrequency,
} from '@store/settingsStore'
import type { MemoryType } from '../../../../shared/types'
import { MEMORY_TYPES } from '../../../../shared/constants'
import { requestNotificationPermission } from '../../lib/notifications'

const IMPORTABLE_MEMORY_TYPES = new Set<string>(MEMORY_TYPES)

function normalizeMemoryType(value: unknown): MemoryType {
  const type = typeof value === 'string' ? value : 'note'
  return IMPORTABLE_MEMORY_TYPES.has(type) ? type as MemoryType : 'note'
}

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

// ── Reusable components ────────────────────────────────────────────────────────

function Toggle({ enabled, onToggle, label, sub, pro }: {
  enabled: boolean; onToggle: () => void; label: string; sub?: string; pro?: boolean
}) {
  return (
    <div className="flex items-center justify-between py-4 border-b border-white/[0.04] last:border-0 gap-4">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="text-[13px] text-white/60 font-medium">{label}</p>
          {pro && (
            <span className="text-[8px] font-bold text-amber-400/80 bg-amber-500/10 border border-amber-500/15 px-1.5 py-0.5 rounded-full uppercase">Pro</span>
          )}
        </div>
        {sub && <p className="text-[11px] text-white/22 mt-0.5 leading-relaxed">{sub}</p>}
      </div>
      <motion.button
        onClick={onToggle}
        whileTap={{ scale: 0.92 }}
        className="relative inline-flex h-5 w-9 rounded-full flex-shrink-0 transition-all duration-200"
        style={enabled
          ? { background: 'linear-gradient(90deg, rgba(180,83,9,0.8) 0%, rgba(217,119,6,0.95) 100%)', boxShadow: '0 0 8px rgba(217,119,6,0.3)' }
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

function SegmentControl<T extends string>({
  value, options, onChange
}: {
  value: T
  options: { value: T; label: string; sub?: string }[]
  onChange: (v: T) => void
}) {
  return (
    <div className="relative flex rounded-xl border border-white/[0.07] bg-white/[0.02] p-0.5 gap-0.5">
      {options.map(opt => (
        <button
          key={opt.value}
          onClick={() => onChange(opt.value)}
          className={`relative flex-1 text-center py-2 px-3 text-[11px] font-medium transition-colors duration-150 rounded-[9px] z-10
            ${value === opt.value ? 'text-white/85' : 'text-white/28 hover:text-white/52'}`}
        >
          {value === opt.value && (
            <div className="absolute inset-0 rounded-[9px] border border-white/[0.08]"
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

function SettingRow({ label, sub, children, pro }: { label: string; sub?: string; children: React.ReactNode; pro?: boolean }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 py-4 border-b border-white/[0.04] last:border-0">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="text-[13px] text-white/60 font-medium">{label}</p>
          {pro && <span className="text-[8px] font-bold text-amber-400/80 bg-amber-500/10 border border-amber-500/15 px-1.5 py-0.5 rounded-full uppercase">Pro</span>}
        </div>
        {sub && <p className="text-[11px] text-white/22 mt-0.5 leading-relaxed">{sub}</p>}
      </div>
      <div className="flex-shrink-0">{children}</div>
    </div>
  )
}

// Reusable card wrapper
function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-xl border border-white/[0.06] bg-white/[0.02] overflow-hidden relative ${className}`}>
      <div className="pointer-events-none absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/[0.05] to-transparent" />
      {children}
    </div>
  )
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-[17px] font-bold text-white/80 mb-1" style={{ letterSpacing: '-0.025em' }}>{children}</h2>
  )
}

function SubLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/20 mb-4">{children}</p>
  )
}

// ── Section: Model ─────────────────────────────────────────────────────────────

function ModelSection({ profile, memories, isRecomputing, recompute, toast, s }: any) {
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

  return (
    <div className="space-y-6">
      <div>
        <SectionTitle>Model</SectionTitle>
        <p className="text-[12px] text-white/25 mt-1">Your psychological model's health and learning configuration.</p>
      </div>

      {/* Status card */}
      <div>
        <SubLabel>Status</SubLabel>
        <Card className="mb-3">
          <div className="p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="relative">
                  <div className={`w-2 h-2 rounded-full ${dotColor}`} />
                  {confidence > 0 && (
                    <motion.div
                      className={`absolute inset-0 rounded-full ${dotColor}`}
                      animate={{ scale: [1, 2.4, 1], opacity: [0.6, 0, 0.6] }}
                      transition={{ duration: 2.8, repeat: Infinity }}
                    />
                  )}
                </div>
                <span className="text-[12px] text-white/45 font-medium">Model Health</span>
              </div>
              <span className={`text-[11px] font-mono ${healthColor}`}>{healthLabel}</span>
            </div>
            <div className="h-[3px] rounded-full bg-white/[0.05] overflow-hidden mb-5">
              <motion.div
                className={`h-full rounded-full ${confidence > 0.65 ? 'bg-emerald-400/55' : confidence > 0.3 ? 'bg-amber-400/55' : 'bg-white/20'}`}
                initial={{ width: 0 }}
                animate={{ width: `${confidence * 100}%` }}
                transition={{ duration: 1.3, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
              />
            </div>
            <div className="grid grid-cols-3 gap-2 sm:gap-4">
              {[{ label: 'Memories', value: memCount }, { label: 'Evidence', value: evidence }, { label: 'Growth', value: growthScore }].map(({ label, value }) => (
                <div key={label} className="text-center">
                  <div className="text-[22px] font-mono font-semibold text-white/72 tabular-nums leading-none mb-1">{value}</div>
                  <div className="text-[10px] text-white/22">{label}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="border-t border-white/[0.04] divide-y divide-white/[0.04]">
            <div className="flex items-center justify-between px-5 py-2.5">
              <span className="text-[12px] text-white/30">Overall confidence</span>
              <span className="text-[12px] font-mono text-white/55">{Math.round(confidence * 100)}%</span>
            </div>
            <div className="flex items-center justify-between px-5 py-2.5">
              <span className="text-[12px] text-white/30">Last recomputed</span>
              <span className="text-[12px] font-mono text-white/40">{lastUpdated}</span>
            </div>
          </div>
        </Card>
        <motion.button
          onClick={() => { recompute(); toast.info('Refreshing analysis…') }}
          disabled={isRecomputing}
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.97 }}
          className="flex items-center gap-2 px-4 py-2 rounded-lg text-[12px] text-white/40 hover:text-white/65 border border-white/[0.06] hover:border-white/[0.10] hover:bg-white/[0.03] disabled:opacity-30 transition-all"
        >
          <motion.div animate={{ rotate: isRecomputing ? 360 : 0 }} transition={{ duration: 1, repeat: isRecomputing ? Infinity : 0, ease: 'linear' }}>
            <RefreshCw size={11} />
          </motion.div>
          {isRecomputing ? 'Recomputing…' : 'Force Recompute'}
        </motion.button>
      </div>

      {/* Learning */}
      <div>
        <SubLabel>Learning</SubLabel>
        <Card className="mb-4">
          <div className="px-5 divide-y divide-white/[0.04]">
            <Toggle label="Recompute on save" sub="Re-analyze your profile each time you add a reflection." enabled={s.recomputeOnSave} onToggle={() => s.set({ recomputeOnSave: !s.recomputeOnSave })} />
            <Toggle label="Auto-tag suggestions" sub="Suggest relevant tags based on reflection content." enabled={s.autoTagEnabled} onToggle={() => s.set({ autoTagEnabled: !s.autoTagEnabled })} />
            <Toggle label="Show growth score" sub="Display the growth score card on the dashboard." enabled={s.showGrowthScore} onToggle={() => s.set({ showGrowthScore: !s.showGrowthScore })} />
          </div>
        </Card>

        <div className="space-y-5">
          <div>
            <p className="text-[11px] text-white/30 font-medium mb-3">Inference intensity</p>
            <SegmentControl<InferenceLevel>
              value={s.inferenceLevel}
              onChange={v => { s.set({ inferenceLevel: v }); toast.success(`Inference set to ${v}`) }}
              options={[
                { value: 'conservative', label: 'Conservative', sub: 'Higher certainty' },
                { value: 'balanced',     label: 'Balanced',     sub: 'Recommended' },
                { value: 'aggressive',   label: 'Aggressive',   sub: 'More patterns' },
              ]}
            />
            <p className="text-[10px] text-white/18 leading-relaxed mt-2">Conservative requires stronger evidence. Aggressive surfaces weak signals too.</p>
          </div>
          <div>
            <p className="text-[11px] text-white/30 font-medium mb-3">Insight frequency</p>
            <SegmentControl<InsightFrequency>
              value={s.insightFrequency}
              onChange={v => s.set({ insightFrequency: v })}
              options={[{ value: 'always', label: 'Always' }, { value: 'daily', label: 'Daily' }, { value: 'weekly', label: 'Weekly' }]}
            />
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Section: Display ──────────────────────────────────────────────────────────

function DisplaySection({ s, toast }: any) {
  return (
    <div className="space-y-6">
      <div>
        <SectionTitle>Display</SectionTitle>
        <p className="text-[12px] text-white/25 mt-1">Appearance, theme and layout preferences.</p>
      </div>

      <div>
        <SubLabel>Layout & UI</SubLabel>
        <Card className="mb-4">
          <div className="px-5 divide-y divide-white/[0.04]">
            <Toggle label="Sidebar collapsed by default" sub="Open the app with the sidebar in compact icon-only mode." enabled={s.sidebarCollapsedDefault} onToggle={() => s.set({ sidebarCollapsedDefault: !s.sidebarCollapsedDefault })} />
            <Toggle label="Compact memory cards" sub="Show memory cards in condensed single-line style." enabled={s.compactMemoryCards} onToggle={() => s.set({ compactMemoryCards: !s.compactMemoryCards })} />
            <Toggle label="Show entry timestamps" sub="Display exact time below each memory card." enabled={s.showTimestamps} onToggle={() => s.set({ showTimestamps: !s.showTimestamps })} />
            <Toggle label="UI animations" sub="Enable page transitions and motion. Disable for performance." enabled={s.animationsEnabled} onToggle={() => s.set({ animationsEnabled: !s.animationsEnabled })} />
            <Toggle label="Confidence in sidebar" sub="Show the model depth widget at the bottom of the sidebar." enabled={s.showConfidenceInSidebar} onToggle={() => s.set({ showConfidenceInSidebar: !s.showConfidenceInSidebar })} />
          </div>
        </Card>
      </div>

      <div>
        <SubLabel>Appearance</SubLabel>
        <div className="space-y-5">
          <div>
            <p className="text-[11px] text-white/30 font-medium mb-3">Theme</p>
            <SegmentControl<ThemeMode>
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
            <p className="text-[11px] text-white/30 font-medium mb-3">Date format</p>
            <SegmentControl<DateFormat>
              value={s.dateFormat}
              onChange={v => s.set({ dateFormat: v })}
              options={[
                { value: 'relative', label: 'Relative',  sub: '2 days ago' },
                { value: 'absolute', label: 'Absolute',  sub: 'May 18, 2026' },
                { value: 'mixed',    label: 'Mixed',     sub: 'Smart blend' },
              ]}
            />
          </div>
        </div>
      </div>

      <div>
        <SubLabel>Launch</SubLabel>
        <SettingRow label="Launch page" sub="Which page opens when you start Orivane.">
          <SegmentControl<DefaultPage>
            value={s.defaultPage}
            onChange={v => s.set({ defaultPage: v })}
            options={[
              { value: '/dashboard', label: 'Dashboard' },
              { value: '/memories',  label: 'Reflections' },
              { value: '/twin',      label: 'Self Model' },
            ]}
          />
        </SettingRow>
      </div>
    </div>
  )
}

// ── Section: Reflections ──────────────────────────────────────────────────────

function ReflectionsSection({ s }: any) {
  return (
    <div className="space-y-6">
      <div>
        <SectionTitle>Reflections</SectionTitle>
        <p className="text-[12px] text-white/25 mt-1">Default settings for new reflections and memory entries.</p>
      </div>

      <div>
        <SubLabel>Defaults</SubLabel>
        <Card>
          <div className="px-5 divide-y divide-white/[0.04]">
            <SettingRow label="Default type" sub="Pre-selected type when you open Add Reflection.">
              <select
                value={s.defaultMemoryType}
                onChange={e => s.set({ defaultMemoryType: e.target.value as MemoryType })}
                className="bg-white/[0.05] border border-white/[0.08] rounded-lg px-2.5 py-2 text-[12px] text-white/55 outline-none focus:border-amber-500/30 transition-colors cursor-pointer"
              >
                {MEMORY_TYPES.map(t => (
                  <option key={t} value={t} className="bg-[#111] text-white/70">
                    {t.charAt(0).toUpperCase() + t.slice(1)}
                  </option>
                ))}
              </select>
            </SettingRow>
            <SettingRow label="Default importance" sub="Pre-filled importance level (1 = low, 10 = critical).">
              <div className="flex items-center gap-2.5 w-36">
                <input
                  type="range" min={0.1} max={1} step={0.1}
                  value={s.defaultImportance}
                  onChange={e => s.set({ defaultImportance: parseFloat(e.target.value) })}
                  className="flex-1 accent-amber-500 cursor-pointer"
                />
                <span className="text-[11px] font-mono text-white/40 w-6 text-right">{Math.round(s.defaultImportance * 10)}</span>
              </div>
            </SettingRow>
          </div>
        </Card>
      </div>

      <div>
        <SubLabel>Daily Prompts</SubLabel>
        <Card>
          <div className="px-5 divide-y divide-white/[0.04]">
            <Toggle
              label="Daily reflection prompt"
              sub="Show a personalized reflection question each day based on your model."
              enabled={s.dailyPromptEnabled}
              onToggle={() => s.set({ dailyPromptEnabled: !s.dailyPromptEnabled })}
            />
          </div>
        </Card>
      </div>
    </div>
  )
}

// ── Section: Notifications ────────────────────────────────────────────────────

function NotificationsSection({ s, toggleNotification }: any) {
  return (
    <div className="space-y-6">
      <div>
        <SectionTitle>Notifications</SectionTitle>
        <p className="text-[12px] text-white/25 mt-1">Configure when and how Orivane alerts you.</p>
      </div>

      <div>
        <SubLabel>Alerts</SubLabel>
        <Card>
          <div className="px-5 divide-y divide-white/[0.04]">
            <Toggle label="Milestone alerts" sub="Notify when you reach 5, 10, 15, 25, 50, or 100 reflections." enabled={s.notifyOnMilestone} onToggle={() => toggleNotification('notifyOnMilestone', s.notifyOnMilestone)} />
            <Toggle label="Blind spot detected" sub="Notify when the engine surfaces a new blind spot." enabled={s.notifyOnBlindSpot} onToggle={() => toggleNotification('notifyOnBlindSpot', s.notifyOnBlindSpot)} />
            <Toggle label="Daily reflection reminder" sub="Notification each day to add a reflection." enabled={s.notifyDailyPrompt} onToggle={() => toggleNotification('notifyDailyPrompt', s.notifyDailyPrompt)} />
          </div>
        </Card>
      </div>
    </div>
  )
}

// ── Section: Privacy ──────────────────────────────────────────────────────────

function PrivacySection({ s }: any) {
  return (
    <div className="space-y-6">
      <div>
        <SectionTitle>Privacy &amp; Security</SectionTitle>
        <p className="text-[12px] text-white/25 mt-1">How your data is stored, processed and protected.</p>
      </div>

      <div>
        <SubLabel>Protection</SubLabel>
        <Card className="mb-5">
          <div className="px-5 divide-y divide-white/[0.04]">
            <Toggle label="Privacy blur" sub="Blur app content when the window loses focus — for screen sharing." enabled={s.privacyBlur} onToggle={() => s.set({ privacyBlur: !s.privacyBlur })} />
            <Toggle label="Lock on idle" sub="Require a click to resume after 5 minutes of inactivity." enabled={s.passwordLock} onToggle={() => s.set({ passwordLock: !s.passwordLock })} pro />
          </div>
        </Card>
      </div>

      <div>
        <SubLabel>Data Practices</SubLabel>
        <div className="space-y-2.5">
          {[
            { icon: Database, label: 'Local-first storage',     sub: 'Desktop data is stored in a local SQLite database. Web and sync modes store data in Cloudflare D1 under your session or sync code.', color: 'text-emerald-400/60' },
            { icon: Activity, label: 'Limited telemetry',       sub: 'The public web app includes Google Analytics for basic product analytics; the desktop app does not send usage analytics by default.', color: 'text-amber-400/60' },
            { icon: Shield,   label: 'AI inference',            sub: 'AI features send the relevant prompt context to the configured provider when you enable an API key.', color: 'text-amber-400/60' },
          ].map(({ icon: Icon, label, sub, color }) => (
            <div key={label} className="flex items-start gap-3.5 px-4 py-4 rounded-xl border border-white/[0.05] bg-white/[0.015]">
              <div className="p-1.5 rounded-lg bg-white/[0.04] flex-shrink-0 mt-0.5">
                <Icon size={11} className={color} />
              </div>
              <div>
                <p className="text-[12.5px] font-medium text-white/48">{label}</p>
                <p className="text-[11px] text-white/22 mt-0.5 leading-relaxed">{sub}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ── Section: Data Management ──────────────────────────────────────────────────

function DataSection({ memories, profile, exportData, exportDone, fileInputRef, importData, importing, importDone, importCount, importError, s, recompute, toast, restartTutorial }: any) {
  return (
    <div className="space-y-6">
      <div>
        <SectionTitle>Data Management</SectionTitle>
        <p className="text-[12px] text-white/25 mt-1">Export, import, reset and manage your stored data.</p>
      </div>

      <div>
        <SubLabel>Import &amp; Export</SubLabel>
        <Card className="mb-4">
          <div className="divide-y divide-white/[0.04]">
            <div className="flex items-center justify-between px-5 py-4">
              <div>
                <p className="text-[13px] text-white/58 font-medium">Export all data</p>
                <p className="text-[11px] text-white/22 mt-0.5">Reflections, model, and projects as JSON.</p>
              </div>
              <motion.button onClick={exportData} whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.96 }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-[12px] text-white/40 hover:text-white/65 border border-white/[0.06] hover:border-white/[0.10] hover:bg-white/[0.03] transition-all min-w-[88px] justify-center"
              >
                <AnimatePresence mode="wait">
                  {exportDone
                    ? <motion.span key="done" initial={{ opacity: 0, y: 3 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex items-center gap-1.5"><CheckCircle2 size={11} className="text-emerald-400" /> Exported</motion.span>
                    : <motion.span key="exp"  initial={{ opacity: 0, y: 3 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex items-center gap-1.5"><Download size={11} /> Export</motion.span>
                  }
                </AnimatePresence>
              </motion.button>
            </div>

            <div className="flex items-center justify-between px-5 py-4">
              <div className="min-w-0 flex-1 pr-4">
                <p className="text-[13px] text-white/58 font-medium">Import data</p>
                <p className={`text-[11px] mt-0.5 transition-colors ${importError ? 'text-red-400/65' : importDone ? 'text-emerald-400/65' : 'text-white/22'}`}>
                  {importError ? importError : importDone ? `${importCount} ${importCount === 1 ? 'memory' : 'memories'} imported` : 'Restore from an Orivane .json export.'}
                </p>
              </div>
              <input ref={fileInputRef} type="file" accept=".json,application/json" className="hidden" onChange={importData} />
              <motion.button onClick={() => fileInputRef.current?.click()} disabled={importing} whileHover={{ scale: importing ? 1 : 1.03 }} whileTap={{ scale: importing ? 1 : 0.96 }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-[12px] border transition-all min-w-[88px] justify-center disabled:opacity-40 text-white/40 hover:text-white/65 border-white/[0.06] hover:border-white/[0.10] hover:bg-white/[0.03]"
              >
                <AnimatePresence mode="wait">
                  {importing
                    ? <motion.span key="l" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex items-center gap-1.5"><motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}><RefreshCw size={11} /></motion.div> Importing…</motion.span>
                    : importDone
                    ? <motion.span key="d" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex items-center gap-1.5"><CheckCircle2 size={11} className="text-emerald-400" /> Done</motion.span>
                    : <motion.span key="i" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex items-center gap-1.5"><Upload size={11} /> Import</motion.span>
                  }
                </AnimatePresence>
              </motion.button>
            </div>

            <div className="px-5 py-4 divide-y divide-white/[0.04]">
              <SettingRow label="Memory retention" sub="Auto-delete memories older than this period (0 = keep forever).">
                <div className="flex items-center gap-2.5 w-44">
                  <input type="range" min={0} max={36} step={1} value={s.retentionMonths}
                    onChange={e => s.set({ retentionMonths: parseInt(e.target.value) })}
                    className="flex-1 accent-amber-500 cursor-pointer"
                  />
                  <span className="text-[11px] font-mono text-white/40 w-16 text-right whitespace-nowrap">
                    {s.retentionMonths === 0 ? 'Forever' : `${s.retentionMonths}mo`}
                  </span>
                </div>
              </SettingRow>
            </div>

            <div className="flex items-center gap-2 px-5 py-3 bg-white/[0.008]">
              <Shield size={10} className="text-white/15 flex-shrink-0" />
              <span className="text-[10px] text-white/18">Memories stored locally · AI-powered insights</span>
            </div>
          </div>
        </Card>
      </div>

      <div>
        <SubLabel>Help &amp; Reset</SubLabel>
        <Card className="mb-4">
          <div className="divide-y divide-white/[0.04]">
            <div className="flex items-center justify-between px-5 py-4">
              <div>
                <p className="text-[13px] text-white/58 font-medium">Restart onboarding</p>
                <p className="text-[11px] text-white/22 mt-0.5">Walk through the Orivane intro tour again.</p>
              </div>
              <motion.button onClick={() => { restartTutorial(); toast.info('Tour restarted') }} whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.96 }}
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
              <motion.button onClick={() => { s.reset(); toast.success('Settings reset') }} whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.96 }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-[12px] text-white/40 hover:text-white/65 border border-white/[0.06] hover:border-white/[0.10] hover:bg-white/[0.03] transition-all"
              >
                <RefreshCw size={11} /> Reset
              </motion.button>
            </div>
          </div>
        </Card>

        {/* Danger zone */}
        <div className="rounded-xl border border-red-900/25 bg-red-950/[0.04] overflow-hidden relative">
          <div className="pointer-events-none absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-red-400/[0.08] to-transparent" />
          <div className="flex items-center justify-between px-5 py-4">
            <div>
              <p className="text-[13px] text-red-400/65 font-medium">Reset model</p>
              <p className="text-[11px] text-white/20 mt-0.5">Clears all computed insights. Your reflections are preserved.</p>
            </div>
            <motion.button onClick={() => { recompute(); toast.warning('Model reset — rebuilding') }} whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.96 }}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-[12px] text-red-400/50 hover:text-red-400/80 border border-red-900/30 hover:border-red-900/55 hover:bg-red-950/10 transition-all"
            >
              <AlertTriangle size={11} /> Reset
            </motion.button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Section: Sync ─────────────────────────────────────────────────────────────

type SyncCodeApi = { get: () => Promise<string>; set: (c: string) => Promise<{ ok: boolean; error?: string }> }
const syncCodeApi = (): SyncCodeApi | undefined =>
  (window as unknown as { syncCodeApi?: SyncCodeApi }).syncCodeApi

function SyncSection() {
  const sync  = useSyncStore()
  const toast = useToast()

  const [myCode,    setMyCode]    = useState('')
  const [inputCode, setInputCode] = useState('')
  const [copied,    setCopied]    = useState(false)
  const [adopting,  setAdopting]  = useState(false)

  useEffect(() => {
    sync.load()
    syncCodeApi()?.get()
      .then(c => setMyCode(c.toUpperCase()))
      .catch(() => setMyCode('—'))
  }, [])

  const copyCode = () => {
    if (!myCode) return
    navigator.clipboard.writeText(myCode).catch(() => {})
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const adoptCode = async () => {
    const trimmed = inputCode.trim().toUpperCase()
    if (!/^ORIV-[A-F0-9]{4}-[A-F0-9]{4}-[A-F0-9]{4}-[A-F0-9]{4}$/i.test(trimmed)) {
      toast.error('Invalid format — should look like ORIV-XXXX-XXXX-XXXX-XXXX')
      return
    }
    if (trimmed === myCode) { toast.warning("That's already your sync code"); return }
    setAdopting(true)
    try {
      const api = syncCodeApi()
      if (!api) { toast.error('Restart Orivane to enable sync codes'); return }
      const res = await api.set(trimmed)
      if (!res.ok) { toast.error(res.error ?? 'Failed to adopt code'); return }
      setMyCode(trimmed)
      setInputCode('')
      const { pushed, imported } = await sync.syncNow()
      const err = useSyncStore.getState().syncError
      if (!err) toast.success(`Code adopted — ${pushed} pushed, ${imported} pulled`)
      else toast.error(err)
    } catch { toast.error('Something went wrong. Try again.') }
    finally { setAdopting(false) }
  }

  const doSync = async () => {
    const { pushed, imported } = await sync.syncNow()
    const err = useSyncStore.getState().syncError
    if (!err) toast.success(`Synced — ${pushed} pushed, ${imported} imported`)
    else toast.error(err)
  }

  const fmtTime = (ts: number) =>
    ts ? new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'

  return (
    <div className="space-y-6">
      <div>
        <SectionTitle>Multi-Device Sync</SectionTitle>
        <p className="text-[12px] text-white/25 mt-1">Keep your data in sync across all devices — no account required.</p>
      </div>

      {/* ── Your sync code ── */}
      <div>
        <SubLabel>Your Sync Code</SubLabel>
        <Card>
          <div className="p-5">
            <p className="text-[11px] text-white/30 mb-4 leading-relaxed">
              This is your unique identifier. Enter it on any other device to pull all your data there.
            </p>
            <div className="flex items-center gap-2">
              <div
                className="flex-1 font-mono text-[14px] tracking-[0.10em] text-white/80 bg-white/[0.04] border border-white/[0.07] rounded-xl px-4 py-3 select-all"
              >
                {myCode || '—'}
              </div>
              <motion.button
                onClick={copyCode}
                whileTap={{ scale: 0.92 }}
                className="flex-shrink-0 w-10 h-10 flex items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.06] transition-colors"
                title={copied ? 'Copied!' : 'Copy code'}
              >
                <AnimatePresence mode="wait">
                  {copied ? (
                    <motion.div key="check" initial={{ scale: 0.6 }} animate={{ scale: 1 }} exit={{ scale: 0.6 }}>
                      <Check size={13} className="text-emerald-400" />
                    </motion.div>
                  ) : (
                    <motion.div key="copy" initial={{ scale: 0.6 }} animate={{ scale: 1 }} exit={{ scale: 0.6 }}>
                      <Copy size={13} className="text-white/35" />
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.button>
            </div>
          </div>
        </Card>
      </div>

      {/* ── Adopt another device's code ── */}
      <div>
        <SubLabel>Sync from Another Device</SubLabel>
        <Card>
          <div className="p-5">
            <p className="text-[11px] text-white/30 mb-4 leading-relaxed">
              Enter the sync code from another device. Your local data merges with that device's data — nothing is lost.
            </p>
            <div className="flex gap-2">
              <input
                value={inputCode}
                onChange={e => setInputCode(e.target.value.toUpperCase())}
                onKeyDown={e => { if (e.key === 'Enter' && inputCode.trim()) adoptCode() }}
                placeholder="ORIV-XXXX-XXXX-XXXX-XXXX"
                spellCheck={false}
                className="flex-1 font-mono text-[13px] tracking-[0.07em] bg-white/[0.04] border border-white/[0.07] rounded-xl px-4 py-2.5 text-white/70 placeholder-white/18 outline-none focus:border-amber-500/30 transition-colors"
                style={{ caretColor: '#D97706' }}
              />
              <motion.button
                onClick={adoptCode}
                disabled={adopting || !inputCode.trim()}
                whileTap={{ scale: 0.96 }}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-[12px] font-semibold transition-all disabled:opacity-35"
                style={{ background: '#D97706', color: '#fff' }}
              >
                {adopting && <Loader2 size={11} className="animate-spin" />}
                {adopting ? 'Adopting…' : 'Adopt'}
              </motion.button>
            </div>
          </div>
        </Card>
      </div>

      {/* ── Enable toggle ── */}
      <Card>
        <div className="px-5 divide-y divide-white/[0.04]">
          <Toggle
            label="Enable auto-sync"
            sub="Push every write to the cloud and pull on startup."
            enabled={sync.enabled}
            onToggle={() => sync.configure({ enabled: !sync.enabled })}
          />
        </div>
      </Card>

      {/* ── Manual sync ── */}
      <div>
        <SubLabel>Manual sync</SubLabel>
        <Card>
          <div className="px-5 py-4">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div>
                <p className="text-[13px] text-white/58 font-medium mb-0.5">Sync now</p>
                <p className="text-[11px] text-white/25">Push all local data up, then pull any remote changes down.</p>
              </div>
              <motion.button
                onClick={doSync}
                disabled={sync.isSyncing}
                whileTap={{ scale: 0.96 }}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-[12px] font-medium disabled:opacity-35 transition-all"
                style={{ background: '#D97706', color: '#fff' }}
              >
                <motion.div
                  animate={{ rotate: sync.isSyncing ? 360 : 0 }}
                  transition={{ duration: 1, repeat: sync.isSyncing ? Infinity : 0, ease: 'linear' }}
                >
                  <RefreshCw size={11} />
                </motion.div>
                {sync.isSyncing ? 'Syncing…' : 'Sync now'}
              </motion.button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: 'Last pushed', ts: sync.lastPushedAt },
                { label: 'Last pulled', ts: sync.lastPulledAt },
              ].map(({ label, ts }) => (
                <div key={label} className="bg-white/[0.02] rounded-lg px-3 py-2 border border-white/[0.04]">
                  <p className="text-[9px] text-white/22 uppercase tracking-wider mb-0.5">{label}</p>
                  <p className="text-[11px] text-white/45 font-mono">{fmtTime(ts)}</p>
                </div>
              ))}
            </div>
            {sync.syncError && (
              <p className="mt-3 text-[11px] text-red-400/70 bg-red-500/8 border border-red-500/12 rounded-lg px-3 py-2">
                {sync.syncError}
              </p>
            )}
          </div>
        </Card>
      </div>

      <div className="flex items-start gap-3 px-4 py-4 rounded-xl border border-white/[0.05] bg-white/[0.015]">
        <Cloud size={12} className="text-white/20 mt-0.5 flex-shrink-0" />
        <p className="text-[11px] text-white/22 leading-relaxed">
          Powered by <span className="text-white/40">orivane.pages.dev</span> — data stored in Cloudflare D1, keyed to your sync code. No account needed.
        </p>
      </div>
    </div>
  )
}

// ── Nav items ─────────────────────────────────────────────────────────────────

type SectionId = 'model' | 'display' | 'reflections' | 'notifications' | 'privacy' | 'data' | 'sync'

const SECTIONS: { id: SectionId; icon: LucideIcon; label: string; sub: string }[] = [
  { id: 'model',         icon: Brain,     label: 'Model',         sub: 'Status & learning' },
  { id: 'display',       icon: Palette,   label: 'Display',       sub: 'Theme & layout' },
  { id: 'reflections',   icon: Layers,    label: 'Reflections',   sub: 'Defaults & prompts' },
  { id: 'notifications', icon: Bell,      label: 'Notifications', sub: 'Alerts & reminders' },
  { id: 'privacy',       icon: Shield,    label: 'Privacy',       sub: 'Security & data' },
  { id: 'data',          icon: HardDrive, label: 'Data',          sub: 'Import, export & reset' },
  { id: 'sync',          icon: Cloud,     label: 'Sync',          sub: 'Multi-device via Cloudflare' },
]

// ── Main ───────────────────────────────────────────────────────────────────────

export default function Settings() {
  const { profile, recompute, isRecomputing } = useTwinStore()
  const { memories, loadMemories } = useMemoryStore()
  const { restart: restartTutorial } = useTutorialStore()
  const toast = useToast()
  const s    = useSettingsStore()
  const navigate = useNavigate()

  const [activeSection, setActiveSection] = useState<SectionId>('model')
  const [exportDone,  setExportDone]  = useState(false)
  const [importing,   setImporting]   = useState(false)
  const [importDone,  setImportDone]  = useState(false)
  const [importCount, setImportCount] = useState(0)
  const [importError, setImportError] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => { loadMemories() }, [])

  const toggleNotification = async (
    key: 'notifyOnMilestone' | 'notifyOnBlindSpot' | 'notifyDailyPrompt',
    current: boolean
  ) => {
    if (!current) {
      const granted = await requestNotificationPermission()
      if (!granted) { toast.warning('Notifications blocked. Enable them in your browser / OS settings.'); return }
    }
    s.set({ [key]: !current })
  }

  const exportData = () => {
    const data = { memories, profile, exportedAt: new Date().toISOString(), version: '1.0.0' }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement('a')
    a.href = url; a.download = `orivane-export-${Date.now()}.json`; a.click()
    URL.revokeObjectURL(url)
    setExportDone(true); toast.success('Data exported to JSON')
    setTimeout(() => setExportDone(false), 2500)
  }

  const importData = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return
    e.target.value = ''; setImporting(true); setImportError('')
    try {
      const text = await file.text()
      const data = JSON.parse(text) as { memories?: unknown[]; version?: string }
      if (!Array.isArray(data.memories) || data.memories.length === 0) {
        setImportError('No memories found in this file.'); toast.error('No memories found in this export file'); return
      }
      let count = 0; let failed = 0
      for (const m of data.memories as Record<string, unknown>[]) {
        try {
          await window.api.memory.create({
            content: String(m.content ?? ''),
            type: normalizeMemoryType(m.type),
            importance: typeof m.importance === 'number' ? m.importance : 0.5,
            tags: Array.isArray(m.tags) ? m.tags as string[] : [],
            source: 'import',
            metadata: { ...(typeof m.metadata === 'object' && m.metadata ? m.metadata as Record<string, unknown> : {}), importedAt: Date.now() },
          })
          count++
        } catch { failed++ }
      }
      setImportCount(count); setImportDone(true)
      if (failed > 0) toast.warning(`Imported ${count} memories (${failed} skipped)`)
      else toast.success(`Imported ${count} ${count === 1 ? 'memory' : 'memories'} ✓`)
      await loadMemories()
      recompute().catch(() => {})
      setTimeout(() => { setImportDone(false); setImportCount(0) }, 4000)
    } catch {
      setImportError('Invalid file — use an Orivane .json export.')
      toast.error('Import failed — not a valid Orivane export')
    } finally {
      setImporting(false)
    }
  }

  const sharedProps = { profile, memories, isRecomputing, recompute, toast, s, navigate, restartTutorial }

  return (
    <div className="h-full flex overflow-hidden">

      {/* ── Left nav ───────────────────────────────────────────────────── */}
      <div
        className="w-[200px] flex-shrink-0 flex flex-col h-full overflow-y-auto scrollbar-none py-6"
        style={{ borderRight: '1px solid rgba(255,255,255,0.05)', background: 'rgba(4,5,8,0.5)' }}
      >
        {/* Header */}
        <div className="px-5 mb-6">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/20">Settings</p>
        </div>

        {/* Nav items */}
        <nav className="flex-1 px-2">
          {SECTIONS.map(sec => {
            const Icon = sec.icon
            const active = activeSection === sec.id
            return (
              <button
                key={sec.id}
                onClick={() => setActiveSection(sec.id)}
                className={`w-full text-left flex items-center gap-3 px-3 py-2.5 rounded-xl mb-1 transition-all duration-150 relative ${
                  active
                    ? 'text-white/80'
                    : 'text-white/30 hover:text-white/55'
                }`}
              >
                {/* Active background — simple fade, no layoutId to avoid Framer Motion conflicts */}
                <div
                  className="absolute inset-0 rounded-xl transition-opacity duration-150 pointer-events-none"
                  style={{
                    background: 'rgba(217,119,6,0.08)',
                    border: '1px solid rgba(217,119,6,0.12)',
                    opacity: active ? 1 : 0,
                  }}
                />
                <Icon size={13} className={`flex-shrink-0 relative z-10 transition-colors duration-150 ${active ? 'text-amber-400/80' : ''}`} />
                <div className="min-w-0 relative z-10">
                  <p className="text-[12px] font-medium leading-none truncate">{sec.label}</p>
                  {!active && <p className="text-[10px] text-white/20 mt-0.5 leading-none truncate">{sec.sub}</p>}
                </div>
                {active && <ChevronRight size={10} className="ml-auto flex-shrink-0 text-amber-400/50 relative z-10" />}
              </button>
            )
          })}
        </nav>

      </div>

      {/* ── Right content ──────────────────────────────────────────────── */}
      <div className="flex-1 min-w-0 h-full overflow-y-auto scrollbar-none">
        <div className="p-8 max-w-[560px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeSection}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
              {activeSection === 'model' && <ModelSection {...sharedProps} />}
              {activeSection === 'display' && <DisplaySection {...sharedProps} />}
              {activeSection === 'reflections' && <ReflectionsSection {...sharedProps} />}
              {activeSection === 'notifications' && <NotificationsSection {...sharedProps} toggleNotification={toggleNotification} />}
              {activeSection === 'privacy' && <PrivacySection {...sharedProps} />}
              {activeSection === 'sync'    && <SyncSection />}
              {activeSection === 'data' && (
                <DataSection
                  {...sharedProps}
                  exportData={exportData}
                  exportDone={exportDone}
                  fileInputRef={fileInputRef}
                  importData={importData}
                  importing={importing}
                  importDone={importDone}
                  importCount={importCount}
                  importError={importError}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}
