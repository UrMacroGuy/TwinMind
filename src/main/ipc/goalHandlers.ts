import { ipcMain } from 'electron'
import { v4 as uuid } from 'uuid'
import type { MemoryRepository } from '../../backend/repositories/MemoryRepository'
import type { SqlDatabase } from '../../backend/database/types'
import { GoalAnalyzer } from '../../backend/services/GoalAnalyzer'
import type { UserGoal, UserGoalUpdate } from '../../shared/types'
import { IPC_CHANNELS } from '../../shared/constants'
import { persistNow } from '../../backend/database/connection'

const USER_GOALS_KEY = 'user_goals'

function loadUserGoals(db: SqlDatabase): UserGoal[] {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(USER_GOALS_KEY) as { value: string } | undefined
  if (!row) return []
  try { return JSON.parse(row.value) as UserGoal[] } catch { return [] }
}

function saveUserGoals(db: SqlDatabase, goals: UserGoal[]): void {
  db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run(
    USER_GOALS_KEY, JSON.stringify(goals)
  )
}

export function registerGoalHandlers(memRepo: MemoryRepository, db?: SqlDatabase): void {
  const analyzer = new GoalAnalyzer()

  // ── Inferred goals (from memories) ──────────────────────────────────────
  ipcMain.handle(IPC_CHANNELS.GOAL_ANALYZE, async () => {
    try {
      const memories = memRepo.findAll()
      return analyzer.analyze(memories)
    } catch (err) {
      console.error('[GOAL_ANALYZE] IPC handler error:', err)
      throw err
    }
  })

  // ── User-defined goals ───────────────────────────────────────────────────
  if (!db) return  // DB required for user goals

  ipcMain.handle(IPC_CHANNELS.GOAL_USER_LIST, () => {
    try { return loadUserGoals(db) } catch { return [] }
  })

  ipcMain.handle(IPC_CHANNELS.GOAL_USER_CREATE, (
    _,
    input: { title: string; description: string; targetDate?: number }
  ) => {
    try {
      const goals = loadUserGoals(db)
      const now = Date.now()
      const newGoal: UserGoal = {
        id:          uuid(),
        title:       input.title.trim(),
        description: input.description?.trim() ?? '',
        targetDate:  input.targetDate,
        status:      'active',
        progress:    0,
        updates:     [],
        createdAt:   now,
        updatedAt:   now
      }
      goals.unshift(newGoal)
      saveUserGoals(db, goals)
      persistNow()
      return newGoal
    } catch (err) {
      console.error('[GOAL_USER_CREATE] IPC handler error:', err)
      throw err
    }
  })

  ipcMain.handle(IPC_CHANNELS.GOAL_USER_UPDATE, (
    _,
    id: string,
    patch: Partial<Pick<UserGoal, 'title' | 'description' | 'status' | 'progress' | 'targetDate'>>
  ) => {
    try {
      const goals = loadUserGoals(db)
      const idx = goals.findIndex(g => g.id === id)
      if (idx === -1) throw new Error(`Goal ${id} not found`)
      goals[idx] = { ...goals[idx], ...patch, updatedAt: Date.now() }
      saveUserGoals(db, goals)
      persistNow()
      return goals[idx]
    } catch (err) {
      console.error('[GOAL_USER_UPDATE] IPC handler error:', err)
      throw err
    }
  })

  ipcMain.handle(IPC_CHANNELS.GOAL_USER_DELETE, (_, id: string) => {
    try {
      const goals = loadUserGoals(db).filter(g => g.id !== id)
      saveUserGoals(db, goals)
      persistNow()
      return { ok: true }
    } catch (err) {
      console.error('[GOAL_USER_DELETE] IPC handler error:', err)
      throw err
    }
  })

  ipcMain.handle(IPC_CHANNELS.GOAL_USER_ADD_UPDATE, (
    _,
    goalId: string,
    update: { note: string; progress: number }
  ) => {
    try {
      const goals = loadUserGoals(db)
      const idx = goals.findIndex(g => g.id === goalId)
      if (idx === -1) throw new Error(`Goal ${goalId} not found`)
      const entry: UserGoalUpdate = {
        id:        uuid(),
        note:      update.note.trim(),
        progress:  Math.max(0, Math.min(100, update.progress)),
        createdAt: Date.now()
      }
      goals[idx].updates.unshift(entry)
      goals[idx].progress  = entry.progress
      goals[idx].updatedAt = Date.now()
      if (entry.progress >= 100) goals[idx].status = 'completed'
      saveUserGoals(db, goals)
      persistNow()
      return goals[idx]
    } catch (err) {
      console.error('[GOAL_USER_ADD_UPDATE] IPC handler error:', err)
      throw err
    }
  })
}
