import { ipcMain } from 'electron'
import type { SqlDatabase } from '../../backend/database/types'
import type { ResolvedBlindSpot } from '../../shared/types'
import { IPC_CHANNELS } from '../../shared/constants'
import { persistNow } from '../../backend/database/connection'

const RESOLVED_KEY = 'resolved_blind_spots'

function getResolved(db: SqlDatabase): ResolvedBlindSpot[] {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(RESOLVED_KEY) as { value: string } | undefined
  if (!row) return []
  try { return JSON.parse(row.value) as ResolvedBlindSpot[] } catch { return [] }
}

function saveResolved(db: SqlDatabase, list: ResolvedBlindSpot[]): void {
  db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run(RESOLVED_KEY, JSON.stringify(list))
}

export function registerBlindspotHandlers(db: SqlDatabase): void {
  ipcMain.handle(IPC_CHANNELS.BLINDSPOT_GET_RESOLVED, () => {
    try {
      return getResolved(db)
    } catch (err) {
      console.error('[BLINDSPOT_GET_RESOLVED] IPC handler error:', err)
      throw err
    }
  })

  ipcMain.handle(IPC_CHANNELS.BLINDSPOT_RESOLVE, (_, spot: Pick<ResolvedBlindSpot, 'title' | 'type' | 'description'>) => {
    try {
      const current = getResolved(db)
      if (current.some(r => r.title === spot.title)) return current
      const updated: ResolvedBlindSpot[] = [...current, { ...spot, resolvedAt: Date.now() }]
      saveResolved(db, updated)
      persistNow()
      return updated
    } catch (err) {
      console.error('[BLINDSPOT_RESOLVE] IPC handler error:', err)
      throw err
    }
  })

  ipcMain.handle(IPC_CHANNELS.BLINDSPOT_UNRESOLVE, (_, title: string) => {
    try {
      const updated = getResolved(db).filter(r => r.title !== title)
      saveResolved(db, updated)
      persistNow()
      return updated
    } catch (err) {
      console.error('[BLINDSPOT_UNRESOLVE] IPC handler error:', err)
      throw err
    }
  })
}
