import { create } from 'zustand'
import type { MemoryType } from '../../../shared/types'

const KEY = 'twinmind_settings_v2'

export type InferenceLevel  = 'conservative' | 'balanced' | 'aggressive'
export type DefaultPage     = '/dashboard' | '/memories' | '/twin'
export type ThemeMode       = 'light' | 'dark' | 'darker' | 'oled'
export type DateFormat      = 'relative' | 'absolute' | 'mixed'
export type InsightFrequency = 'always' | 'daily' | 'weekly'

export interface AppSettings {
  // Twin learning
  recomputeOnSave:    boolean
  inferenceLevel:     InferenceLevel
  autoTagEnabled:     boolean
  showGrowthScore:    boolean

  // Memory defaults
  defaultMemoryType:  MemoryType
  defaultImportance:  number   // 0.1–1.0

  // Display
  sidebarCollapsedDefault: boolean
  defaultPage:             DefaultPage
  compactMemoryCards:      boolean
  showTimestamps:          boolean
  dateFormat:              DateFormat
  themeMode:               ThemeMode
  animationsEnabled:       boolean

  // Insights & prompts
  dailyPromptEnabled:      boolean
  insightFrequency:        InsightFrequency
  showConfidenceInSidebar: boolean

  // Notifications
  notifyOnMilestone:  boolean
  notifyOnBlindSpot:  boolean
  notifyDailyPrompt:  boolean

  // Privacy
  privacyBlur:        boolean   // blur content when window loses focus
  passwordLock:       boolean   // lock app on idle

  // Data retention
  retentionMonths:    number    // 0 = keep forever
}

const DEFAULTS: AppSettings = {
  recomputeOnSave:         true,
  inferenceLevel:          'balanced',
  autoTagEnabled:          true,
  showGrowthScore:         true,
  defaultMemoryType:       'journal',
  defaultImportance:       0.5,
  sidebarCollapsedDefault: false,
  defaultPage:             '/dashboard',
  compactMemoryCards:      false,
  showTimestamps:          true,
  dateFormat:              'relative',
  themeMode:               'dark',
  animationsEnabled:       true,
  dailyPromptEnabled:      true,
  insightFrequency:        'always',
  showConfidenceInSidebar: true,
  notifyOnMilestone:       true,
  notifyOnBlindSpot:       true,
  notifyDailyPrompt:       false,
  privacyBlur:             false,
  passwordLock:            false,
  retentionMonths:         0,
}

function load(): AppSettings {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return DEFAULTS
    return { ...DEFAULTS, ...JSON.parse(raw) }
  } catch {
    return DEFAULTS
  }
}

function save(s: AppSettings) {
  try { localStorage.setItem(KEY, JSON.stringify(s)) } catch {}
}

interface SettingsState extends AppSettings {
  set:   (patch: Partial<AppSettings>) => void
  reset: () => void
}

export const useSettingsStore = create<SettingsState>((setState) => ({
  ...load(),

  set: (patch) => setState(s => {
    const next = { ...s, ...patch }
    save(next)
    return next
  }),

  reset: () => setState(() => {
    save(DEFAULTS)
    return DEFAULTS
  })
}))
