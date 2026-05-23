/**
 * Browser-side sql.js database with IndexedDB persistence.
 * Used in the web/Vercel build where Electron IPC is unavailable.
 * Implements the same SqlDatabase interface as the Electron backend.
 */
import initSqlJs from 'sql.js'
import type { BindParams, Database as SqlJsDb } from 'sql.js'
import type { SqlDatabase, SqlStatement } from '../../../backend/database/types'

const IDB_NAME = 'twinmind'
const IDB_STORE = 'db'
const IDB_KEY   = 'twinmind_v1'

// ── SqlJsDatabase wrapper (same as Electron's connection.ts) ─────────────────

class SqlJsDatabase implements SqlDatabase {
  constructor(private db: SqlJsDb) {}

  exec(sql: string): void { this.db.run(sql) }

  prepare(sql: string): SqlStatement {
    const db = this.db
    return {
      run(...params: unknown[]): void {
        db.run(sql, params.length ? (params as BindParams) : [])
      },
      get(...params: unknown[]): Record<string, unknown> | undefined {
        const stmt = db.prepare(sql)
        stmt.bind(params.length ? (params as BindParams) : [])
        const row = stmt.step() ? (stmt.getAsObject() as Record<string, unknown>) : undefined
        stmt.free()
        return row
      },
      all(...params: unknown[]): Record<string, unknown>[] {
        const stmt = db.prepare(sql)
        stmt.bind(params.length ? (params as BindParams) : [])
        const rows: Record<string, unknown>[] = []
        while (stmt.step()) rows.push(stmt.getAsObject() as Record<string, unknown>)
        stmt.free()
        return rows
      }
    }
  }
}

// ── IndexedDB helpers ─────────────────────────────────────────────────────────

function openIDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(IDB_STORE)
    req.onsuccess = () => resolve(req.result)
    req.onerror   = () => reject(req.error)
  })
}

async function loadFromIDB(): Promise<Uint8Array | null> {
  const db = await openIDB()
  return new Promise((resolve, reject) => {
    const tx  = db.transaction(IDB_STORE, 'readonly')
    const req = tx.objectStore(IDB_STORE).get(IDB_KEY)
    req.onsuccess = () => resolve(req.result ?? null)
    req.onerror   = () => reject(req.error)
  })
}

async function saveToIDB(data: Uint8Array): Promise<void> {
  const db = await openIDB()
  return new Promise((resolve, reject) => {
    const tx  = db.transaction(IDB_STORE, 'readwrite')
    const req = tx.objectStore(IDB_STORE).put(data, IDB_KEY)
    req.onsuccess = () => resolve()
    req.onerror   = () => reject(req.error)
  })
}

// ── Public init function ───────────────────────────────────────────────────────

let _db: SqlJsDatabase | null = null
let _rawDb: SqlJsDb | null = null

export async function initBrowserDb(): Promise<SqlDatabase> {
  if (_db) return _db

  // Load sql.js WASM — in dev Vite serves from node_modules, in prod from /assets
  const SQL = await initSqlJs({
    locateFile: (file: string) => {
      // Vite dev server exposes node_modules via /@fs/ or we use the public path
      if (typeof import.meta !== 'undefined' && (import.meta as { env?: { DEV?: boolean } }).env?.DEV) {
        return `/node_modules/sql.js/dist/${file}`
      }
      return `/sql-wasm.wasm`
    }
  })

  const stored = await loadFromIDB()
  _rawDb = stored ? new SQL.Database(stored) : new SQL.Database()
  _db = new SqlJsDatabase(_rawDb)

  // Auto-persist every 4 seconds
  setInterval(() => {
    if (_rawDb) saveToIDB(_rawDb.export()).catch(() => {})
  }, 4000)

  // Persist on page hide
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && _rawDb) {
      saveToIDB(_rawDb.export()).catch(() => {})
    }
  })

  return _db
}

export function getBrowserDb(): SqlDatabase {
  if (!_db) throw new Error('Browser DB not initialised — call initBrowserDb() first')
  return _db
}

export function persistBrowserDb(): void {
  try {
    if (_rawDb) saveToIDB(_rawDb.export()).catch(() => {})
  } catch { /* ignore export errors so callers never throw */ }
}
