import { create } from 'zustand'

export type LicenseTier   = 'free' | 'pro'
export type BillingPeriod = 'monthly' | 'yearly' | 'lifetime'
export type ProFeature    =
  | 'future_self'
  | 'past_self'
  | 'knowledge_graph'
  | 'blind_spots_full'
  | 'goal_tracker'
  | 'advanced_insights'
  | 'unlimited_memories'
  | 'unlimited_projects'
  | 'twin_chat'

export const FREE_LIMITS = {
  maxMemories:  30,
  maxProjects:  3,
  maxInsights:  2,
} as const

export const PRICES = {
  monthly:  199,
  yearly:   999,
  lifetime: 1999,
} as const

const LICENSE_KEY_PATTERN = /^TWIN-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/

// Worker base URL — set VITE_CF_WORKER_URL in your .env
const WORKER_BASE = (import.meta as unknown as { env: Record<string, string> }).env?.VITE_CF_WORKER_URL ?? ''

// Stable per-device ID — used so the same device can re-activate after reinstall
function getDeviceId(): string {
  const KEY = 'twinmind_device_id'
  let id = localStorage.getItem(KEY)
  if (!id) { id = crypto.randomUUID(); localStorage.setItem(KEY, id) }
  return id
}

// File-based persistence helpers.
// Stored in Electron's userData directory and survives localStorage clears.
interface LicenseFileData {
  tier:         LicenseTier
  key:          string | null
  activatedAt:  number | null
  plan:         BillingPeriod | null
  redeemedKeys: string[]   // tracks all keys ever used on this machine
}

declare global {
  interface Window {
    licenseFile: {
      read:  () => Promise<LicenseFileData | null>
      write: (data: LicenseFileData) => Promise<boolean>
    }
  }
}

async function readFile(): Promise<LicenseFileData | null> {
  try { return await window.licenseFile?.read() ?? null }
  catch { return null }
}

async function writeFile(data: LicenseFileData): Promise<void> {
  try { await window.licenseFile?.write(data) } catch {}
}

// localStorage fallback for a fast synchronous read on startup.
const STORAGE_KEY = 'twinmind_license_v1'

interface LicensePersistedData {
  tier:        LicenseTier
  key:         string | null
  activatedAt: number | null
  plan:        BillingPeriod | null
}

function loadLocal(): LicensePersistedData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { tier: 'free', key: null, activatedAt: null, plan: null }
    return JSON.parse(raw)
  } catch {
    return { tier: 'free', key: null, activatedAt: null, plan: null }
  }
}

function saveLocal(data: LicensePersistedData) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)) } catch {}
}

// Server-side key validation via Cloudflare Worker.
// Returns { ok, plan } on success so the store can set the plan from the server.
async function validateKey(key: string): Promise<{ ok: boolean; plan?: string; reason?: string }> {
  await new Promise(r => setTimeout(r, 800)) // brief UX delay

  if (!LICENSE_KEY_PATTERN.test(key)) {
    return { ok: false, reason: 'Invalid key format. Expected TWIN-XXXX-XXXX-XXXX-XXXX.' }
  }

  if (!WORKER_BASE) {
    return { ok: false, reason: 'License server not reachable. Check your connection or contact pratyushdave80@gmail.com' }
  }

  try {
    const res  = await fetch(`${WORKER_BASE}/api/keys/activate`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ key, device_id: getDeviceId() }),
    })
    return await res.json() as { ok: boolean; plan?: string; reason?: string }
  } catch {
    return { ok: false, reason: 'Could not reach license server. Check your connection and try again.' }
  }
}

// Store interface.
interface LicenseState extends LicensePersistedData {
  isPro:           boolean
  isActivating:    boolean
  activationError: string | null

  /** Sync license from the persistent file (call once on app start). */
  syncFromFile:   () => Promise<void>
  activate:       (key: string) => Promise<boolean>  // plan is determined server-side
  deactivate:     () => void   // fires-and-forgets the file write; state updates are synchronous
  canUse:         (feature: ProFeature) => boolean
  withinFreeLimit:(type: 'memories' | 'projects', count: number) => boolean
  clearError:     () => void
}

const initial = loadLocal()

export const useLicenseStore = create<LicenseState>((set, get) => ({
  ...initial,
  isPro:           true,   // all features free while payment is disabled
  isActivating:    false,
  activationError: null,

  // Sync from file, called once on app mount.
  syncFromFile: async () => {
    const fileData = await readFile()
    if (!fileData || fileData.tier !== 'pro') return
    // File has a pro license; trust it because it is harder to tamper with than localStorage.
    const { tier, key, activatedAt, plan } = fileData
    saveLocal({ tier, key, activatedAt, plan })
    set({ tier, key, activatedAt, plan, isPro: true })
  },

  // Activate — plan is returned by the server, not chosen by the user.
  activate: async (key) => {
    set({ isActivating: true, activationError: null })

    const normalized   = key.trim().toUpperCase()
    const { key: currentKey, plan: currentPlan } = get()

    // Allow re-activating the same key offline (e.g. settings screen)
    if (normalized === currentKey && currentPlan) {
      set({ isActivating: false })
      return true
    }

    const result = await validateKey(normalized)

    if (!result.ok) {
      set({ isActivating: false, activationError: result.reason ?? 'Activation failed.' })
      return false
    }

    const plan = (result.plan ?? 'yearly') as BillingPeriod

    // Persist to localStorage (fast, synchronous)
    const licenseData: LicensePersistedData = {
      tier:        'pro',
      key:         normalized,
      activatedAt: Date.now(),
      plan,
    }
    saveLocal(licenseData)

    // Persist to file so it survives localStorage clears.
    const existingFile = await readFile()
    const redeemedKeys = [...(existingFile?.redeemedKeys ?? [])]
    if (!redeemedKeys.includes(normalized)) redeemedKeys.push(normalized)
    await writeFile({ ...licenseData, redeemedKeys })

    set({ ...licenseData, isPro: true, isActivating: false })
    return true
  },

  // Activate.
  deactivate: () => {
    const deactivated: LicensePersistedData = {
      tier: 'free', key: null, activatedAt: null, plan: null,
    }
    saveLocal(deactivated)
    // Update UI immediately
    set({ ...deactivated, isPro: false })
    // Write to file in the background; keep redeemedKeys so the key cannot be reused.
    readFile().then(existingFile => {
      writeFile({ ...deactivated, redeemedKeys: existingFile?.redeemedKeys ?? [] })
    })
  },

  // Feature gating — everything unlocked while payment is disabled.
  canUse: (_feature) => true,
  withinFreeLimit: (_type, _count) => true,

  clearError: () => set({ activationError: null }),
}))
