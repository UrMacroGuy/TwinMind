/**
 * SyncService — bidirectional sync between local SQLite and Cloudflare D1.
 *
 * Strategy:
 *  • Push: after every local write, push the record to the Worker (fire-and-forget).
 *  • Pull: on startup and on manual trigger, fetch all records for this email from the
 *    Worker and upsert them into the local DB (last-write-wins by updated_at).
 *
 * Identity: the user's UUID (from auth) is used as the `session_id` in the Worker.
 * Two devices signed into the same account will share the same data.
 */

import { readFileSync, writeFileSync, existsSync } from 'fs'
import { join } from 'path'

// ── Config ────────────────────────────────────────────────────────────────────

export interface SyncConfig {
  enabled:      boolean
  workerUrl:    string   // e.g. https://orivane.<sub>.workers.dev
  sessionId:    string   // user UUID — used as Worker session_id
  lastPushedAt: number
  lastPulledAt: number
}

const DEFAULTS: SyncConfig = {
  enabled:      false,
  workerUrl:    'https://orivane.pages.dev',
  sessionId:    '',
  lastPushedAt: 0,
  lastPulledAt: 0,
}

// ── SyncService ───────────────────────────────────────────────────────────────

export class SyncService {
  private config: SyncConfig = { ...DEFAULTS }
  private readonly configPath: string

  constructor(userData: string) {
    this.configPath = join(userData, 'orivane-sync.json')
    this.load()
  }

  // ── Persistence ─────────────────────────────────────────────────────────────

  private load(): void {
    try {
      if (existsSync(this.configPath)) {
        this.config = { ...DEFAULTS, ...JSON.parse(readFileSync(this.configPath, 'utf-8')) }
      }
    } catch (e) {
      console.error('[SyncService] Failed to load config:', e)
    }
  }

  private save(): void {
    try {
      writeFileSync(this.configPath, JSON.stringify(this.config, null, 2), 'utf-8')
    } catch (e) {
      console.error('[SyncService] Failed to save config:', e)
    }
  }

  getConfig(): SyncConfig { return { ...this.config } }

  configure(patch: Partial<SyncConfig>): SyncConfig {
    this.config = { ...this.config, ...patch }
    this.save()
    return this.getConfig()
  }

  // ── Guards ───────────────────────────────────────────────────────────────────

  get isReady(): boolean {
    return this.config.enabled && this.config.sessionId.length > 0
  }

  // ── HTTP helpers ─────────────────────────────────────────────────────────────

  private get headers(): Record<string, string> {
    return {
      'Content-Type': 'application/json',
      'X-Session-Id': this.config.sessionId,
    }
  }

  private url(path: string): string {
    return `${this.config.workerUrl.replace(/\/$/, '')}${path}`
  }

  // ── Push (local → cloud) ─────────────────────────────────────────────────────

  async pushMemory(m: {
    id: string; content: string; type: string; importance: number;
    emotion_score: number; confidence: number; tags: string;
    source: string; linked_memory_ids: string; metadata: string;
    created_at: number; updated_at: number;
  }): Promise<void> {
    if (!this.isReady) return
    try {
      await fetch(this.url('/api/memories'), {
        method: 'POST',
        headers: this.headers,
        body: JSON.stringify({ ...m, session_id: this.config.sessionId }),
      })
    } catch { /* network error — non-fatal */ }
  }

  async deleteMemory(id: string): Promise<void> {
    if (!this.isReady) return
    try {
      await fetch(this.url(`/api/memories/${id}`), {
        method: 'DELETE',
        headers: this.headers,
      })
    } catch { /* non-fatal */ }
  }

  async pushProject(p: {
    id: string; name: string; description: string; status: string; phase: string;
    excitement_score: number; phase_history: string; tags: string;
    started_at: number; updated_at: number; ended_at?: number | null;
  }): Promise<void> {
    if (!this.isReady) return
    try {
      await fetch(this.url('/api/projects'), {
        method: 'POST',
        headers: this.headers,
        body: JSON.stringify({ ...p, session_id: this.config.sessionId }),
      })
    } catch { /* non-fatal */ }
  }

  async deleteProject(id: string): Promise<void> {
    if (!this.isReady) return
    try {
      await fetch(this.url(`/api/projects/${id}`), {
        method: 'DELETE',
        headers: this.headers,
      })
    } catch { /* non-fatal */ }
  }

  // ── Pull (cloud → local, returns raw rows) ───────────────────────────────────

  async pullMemories(): Promise<Record<string, unknown>[]> {
    if (!this.isReady) return []
    try {
      const res = await fetch(this.url('/api/memories'), { headers: this.headers })
      if (!res.ok) return []
      return await res.json() as Record<string, unknown>[]
    } catch { return [] }
  }

  async pullProjects(): Promise<Record<string, unknown>[]> {
    if (!this.isReady) return []
    try {
      const res = await fetch(this.url('/api/projects'), { headers: this.headers })
      if (!res.ok) return []
      return await res.json() as Record<string, unknown>[]
    } catch { return [] }
  }

  // ── Health check ─────────────────────────────────────────────────────────────

  async testConnection(): Promise<{ ok: boolean; latencyMs?: number; error?: string }> {
    const workerUrl = this.config.workerUrl.replace(/\/$/, '')
    if (!workerUrl.startsWith('http')) {
      return { ok: false, error: 'Invalid Worker URL' }
    }
    const t0 = Date.now()
    try {
      const res = await fetch(`${workerUrl}/api/health`, {
        headers: this.headers,
        signal: AbortSignal.timeout(8000),
      })
      if (!res.ok) return { ok: false, error: `HTTP ${res.status}` }
      return { ok: true, latencyMs: Date.now() - t0 }
    } catch (e) {
      return { ok: false, error: String(e) }
    }
  }
}
