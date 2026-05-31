/**
 * AuthService — stores the session token + user info on disk and communicates
 * with the /api/auth/* endpoints on orivane.pages.dev.
 *
 * Token is stored in userData/orivane-auth.json (plain JSON is fine here;
 * the token's value has no meaning without the server-side session row).
 */

import { readFileSync, writeFileSync, existsSync } from 'fs'
import { join } from 'path'

const API_BASE = 'https://orivane.pages.dev'

export interface AuthSession {
  token:    string
  userId:   string
  username: string
}

export class AuthService {
  private session: AuthSession | null = null
  private readonly path: string

  constructor(userData: string) {
    this.path = join(userData, 'orivane-auth.json')
    this.load()
  }

  // ── Persistence ──────────────────────────────────────────────────────────────

  private load(): void {
    try {
      if (existsSync(this.path)) {
        this.session = JSON.parse(readFileSync(this.path, 'utf-8')) as AuthSession
      }
    } catch { this.session = null }
  }

  private persist(): void {
    try {
      if (this.session) writeFileSync(this.path, JSON.stringify(this.session), 'utf-8')
      else if (existsSync(this.path)) writeFileSync(this.path, 'null', 'utf-8')
    } catch { /* ignore */ }
  }

  getSession(): AuthSession | null { return this.session }
  isLoggedIn(): boolean { return this.session !== null }

  // ── API calls ────────────────────────────────────────────────────────────────

  async register(username: string, password: string): Promise<{ ok: boolean; session?: AuthSession; error?: string }> {
    try {
      const res  = await fetch(`${API_BASE}/api/auth/register`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ username, password }),
        signal:  AbortSignal.timeout(10_000),
      })
      const data = await res.json() as { ok: boolean; token?: string; user_id?: string; username?: string; error?: string }
      if (!data.ok) return { ok: false, error: data.error }
      const session: AuthSession = { token: data.token!, userId: data.user_id!, username: data.username! }
      this.session = session
      this.persist()
      return { ok: true, session }
    } catch (e) {
      return { ok: false, error: 'Could not reach the server. Check your connection.' }
    }
  }

  async login(username: string, password: string): Promise<{ ok: boolean; session?: AuthSession; error?: string }> {
    try {
      const res  = await fetch(`${API_BASE}/api/auth/login`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ username, password }),
        signal:  AbortSignal.timeout(10_000),
      })
      const data = await res.json() as { ok: boolean; token?: string; user_id?: string; username?: string; error?: string }
      if (!data.ok) return { ok: false, error: data.error }
      const session: AuthSession = { token: data.token!, userId: data.user_id!, username: data.username! }
      this.session = session
      this.persist()
      return { ok: true, session }
    } catch (e) {
      return { ok: false, error: 'Could not reach the server. Check your connection.' }
    }
  }

  async verify(): Promise<{ ok: boolean; session?: AuthSession }> {
    if (!this.session) return { ok: false }
    try {
      const res  = await fetch(`${API_BASE}/api/auth/me`, {
        headers: { 'X-Auth-Token': this.session.token },
        signal:  AbortSignal.timeout(8_000),
      })
      const data = await res.json() as { ok: boolean; user_id?: string; username?: string }
      if (!data.ok) { this.session = null; this.persist(); return { ok: false } }
      // Refresh username in case it changed
      this.session.username = data.username ?? this.session.username
      this.persist()
      const session = this.session
      return session ? { ok: true, session } : { ok: false }
    } catch {
      // Network error — trust the stored session rather than force logout
      const session = this.session
      return session ? { ok: true, session } : { ok: false }
    }
  }

  async logout(): Promise<void> {
    if (this.session) {
      try {
        await fetch(`${API_BASE}/api/auth/logout`, {
          method:  'POST',
          headers: { 'X-Auth-Token': this.session.token },
          signal:  AbortSignal.timeout(5_000),
        })
      } catch { /* ignore — session will expire server-side */ }
    }
    this.session = null
    this.persist()
  }
}
