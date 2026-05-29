/**
 * SyncCodeService — generates and persists a unique sync code for this device.
 *
 * The code acts as the session_id in Cloudflare D1. Any device that shares
 * the same code reads/writes to the same data bucket — no login required.
 *
 * Format:  oriv-xxxx-xxxx-xxxx-xxxx  (4 × 4 lowercase hex chars = 64-bit entropy)
 */

import { readFileSync, writeFileSync, existsSync } from 'fs'
import { join } from 'path'
import { randomBytes } from 'crypto'

const CODE_RE = /^oriv-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}$/

export class SyncCodeService {
  private code: string
  private readonly filePath: string

  constructor(userData: string) {
    this.filePath = join(userData, 'orivane-sync-code.json')
    this.code = this.loadOrGenerate()
  }

  private generate(): string {
    const hex = randomBytes(8).toString('hex')
    return `oriv-${hex.slice(0, 4)}-${hex.slice(4, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}`
  }

  private save(code: string): void {
    try { writeFileSync(this.filePath, JSON.stringify({ code }), 'utf-8') } catch { /* ignore */ }
  }

  private loadOrGenerate(): string {
    try {
      if (existsSync(this.filePath)) {
        const data = JSON.parse(readFileSync(this.filePath, 'utf-8')) as { code?: string }
        if (data?.code && CODE_RE.test(data.code)) return data.code
      }
    } catch { /* ignore */ }
    const code = this.generate()
    this.save(code)
    return code
  }

  /** Current sync code (lowercase, e.g. oriv-a1b2-c3d4-e5f6-f7a8). */
  getCode(): string { return this.code }

  /** Switch to a different sync code (e.g. when adopting another device's code). */
  setCode(newCode: string): void {
    const normalized = newCode.trim().toLowerCase()
    this.code = normalized
    this.save(normalized)
  }

  /** Validate an externally-entered code string. */
  static isValid(code: string): boolean {
    return CODE_RE.test(code.trim().toLowerCase())
  }
}
