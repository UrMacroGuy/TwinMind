import { app } from 'electron'
import path from 'path'
import fs from 'fs'
import initSqlJs from 'sql.js'
import type { BindParams, Database as SqlJsDb } from 'sql.js'
import type { SqlDatabase, SqlStatement } from './types'
import { initSchema } from './schema'

/**
 * Wraps sql.js (WASM SQLite) with a synchronous better-sqlite3-compatible API
 * so all repositories work unchanged.
 */
class SqlJsDatabase implements SqlDatabase {
  constructor(private db: SqlJsDb) {}

  exec(sql: string): void {
    this.db.run(sql)
  }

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
        while (stmt.step()) {
          rows.push(stmt.getAsObject() as Record<string, unknown>)
        }
        stmt.free()
        return rows
      }
    }
  }
}

let _compat: SqlJsDatabase | null = null
let _rawDb: SqlJsDb | null = null
let _dbPath = ''
let _saveTimer: ReturnType<typeof setInterval> | null = null

export async function initDb(): Promise<SqlDatabase> {
  const userDataPath = app.getPath('userData')
  _dbPath = path.join(userDataPath, 'twinmind.db')

  // sql.js needs the WASM file. Packaged builds copy it to resources so the
  // app does not depend on a development node_modules layout.
  const wasmPath = resolveSqlWasmPath()
  const SQL = await initSqlJs({
    locateFile: () => wasmPath
  })

  if (fs.existsSync(_dbPath)) {
    const buf = fs.readFileSync(_dbPath)
    _rawDb = new SQL.Database(buf)
  } else {
    _rawDb = new SQL.Database()
  }

  _compat = new SqlJsDatabase(_rawDb)

  // WAL-like: persist to disk every 3 s and on close
  _saveTimer = setInterval(_persist, 3000)

  initSchema(_compat)
  return _compat
}

export function getDb(): SqlDatabase {
  if (!_compat) throw new Error('Database not yet initialised — await initDb() first')
  return _compat
}

/** Force an immediate flush to disk — call after any write mutation. */
export function persistNow(): void {
  _persist()
}

export function closeDb(): void {
  if (_saveTimer) { clearInterval(_saveTimer); _saveTimer = null }
  _persist()
  if (_rawDb) { _rawDb.close(); _rawDb = null }
  _compat = null
}

function _persist(): void {
  if (_rawDb && _dbPath) {
    try {
      const data = _rawDb.export()
      fs.writeFileSync(_dbPath, Buffer.from(data))
    } catch { /* non-fatal */ }
  }
}

function resolveSqlWasmPath(): string {
  const packagedResourcePath = path.join(process.resourcesPath, 'sql-wasm.wasm')
  if (app.isPackaged && fs.existsSync(packagedResourcePath)) {
    return packagedResourcePath
  }

  const unpackedNodeModulePath = path.join(
    process.resourcesPath,
    'app.asar.unpacked',
    'node_modules',
    'sql.js',
    'dist',
    'sql-wasm.wasm'
  )
  if (app.isPackaged && fs.existsSync(unpackedNodeModulePath)) {
    return unpackedNodeModulePath
  }

  return path.join(__dirname, '../../node_modules/sql.js/dist/sql-wasm.wasm')
}
