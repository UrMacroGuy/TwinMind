/**
 * syncHandlers — IPC bridge for multi-device sync.
 *
 * Channels:
 *  sync:getConfig   → SyncConfig
 *  sync:configure   → SyncConfig  (patch)
 *  sync:test        → { ok, latencyMs?, error? }
 *  sync:pullAll     → { ok, imported, error? }
 *  sync:pushAll     → { ok, pushed, error? }
 */

import { ipcMain } from 'electron'
import type { SyncService, SyncConfig } from '../../backend/services/SyncService'
import type { MemoryRepository } from '../../backend/repositories/MemoryRepository'
import type { ProjectRepository } from '../../backend/repositories/ProjectRepository'
import type { BackgroundIndexer } from '../../backend/services/BackgroundIndexer'
import type { InferenceEngine } from '../../backend/services/InferenceEngine'
import { SyncCodeService } from '../../backend/services/SyncCodeService'
import { persistNow } from '../../backend/database/connection'

export function registerSyncHandlers(
  sync:        SyncService,
  memRepo:     MemoryRepository,
  projRepo:    ProjectRepository,
  indexer:     BackgroundIndexer,
  inference:   InferenceEngine,
  codeService: SyncCodeService,
): void {

  // ── Sync code — unique device identifier / D1 session key ──────────────────

  ipcMain.handle('sync:getCode', () => codeService.getCode())

  ipcMain.handle('sync:setCode', (_e, newCode: string) => {
    if (!SyncCodeService.isValid(newCode)) {
      return { ok: false, error: 'Invalid code format. Expected oriv-xxxx-xxxx-xxxx-xxxx' }
    }
    const normalized = newCode.trim().toLowerCase()
    codeService.setCode(normalized)
    sync.configure({ sessionId: normalized, enabled: true })
    return { ok: true }
  })

  // ── Get / set config ────────────────────────────────────────────────────────

  ipcMain.handle('sync:getConfig', () => sync.getConfig())

  ipcMain.handle('sync:configure', (_e, patch: Partial<SyncConfig>) => {
    // Normalise URL
    if (patch.workerUrl) patch.workerUrl = patch.workerUrl.trim().replace(/\/$/, '')
    // Normalise email
    if (patch.sessionId) patch.sessionId = patch.sessionId.trim().toLowerCase()
    return sync.configure(patch)
  })

  // ── Connection test ─────────────────────────────────────────────────────────

  ipcMain.handle('sync:test', () => sync.testConnection())

  // ── Pull all: cloud → local ─────────────────────────────────────────────────

  ipcMain.handle('sync:pullAll', async () => {
    if (!sync.isReady) return { ok: false, error: 'Sync not configured', imported: 0 }

    try {
      const [remoteMemories, remoteProjects] = await Promise.all([
        sync.pullMemories(),
        sync.pullProjects(),
      ])

      let imported = 0

      for (const row of remoteMemories) {
        try {
          memRepo.importFromSync(row)
          // Enqueue for embedding if the memory was genuinely new/updated
          if (typeof row.id === 'string') indexer.enqueue(row.id)
          imported++
        } catch { /* skip invalid rows */ }
      }

      for (const row of remoteProjects) {
        try {
          projRepo.importFromSync(row)
          imported++
        } catch { /* skip invalid rows */ }
      }

      if (imported > 0) persistNow()

      // Re-run inference so the twin profile reflects the newly imported memories
      if (imported > 0) inference.scheduleRecompute()

      sync.configure({ lastPulledAt: Date.now() })
      return { ok: true, imported }
    } catch (e) {
      return { ok: false, error: String(e), imported: 0 }
    }
  })

  // ── Push all: local → cloud ─────────────────────────────────────────────────

  ipcMain.handle('sync:pushAll', async () => {
    if (!sync.isReady) return { ok: false, error: 'Sync not configured', pushed: 0 }

    try {
      const memories = memRepo.findAll()
      const projects = projRepo.findAll()

      await Promise.all([
        ...memories.map(m => sync.pushMemory({
          id:               m.id,
          content:          m.content,
          type:             m.type,
          importance:       m.importance,
          emotion_score:    m.emotionScore,
          confidence:       m.confidence,
          tags:             JSON.stringify(m.tags),
          source:           m.source,
          linked_memory_ids: JSON.stringify(m.linkedMemoryIds),
          metadata:         JSON.stringify(m.metadata),
          created_at:       m.createdAt,
          updated_at:       m.updatedAt,
        })),
        ...projects.map(p => sync.pushProject({
          id:              p.id,
          name:            p.name,
          description:     p.description,
          status:          p.status,
          phase:           p.phase,
          excitement_score: p.excitementScore,
          phase_history:   JSON.stringify(p.phaseHistory),
          tags:            JSON.stringify(p.tags),
          started_at:      p.startedAt,
          updated_at:      p.updatedAt,
          ended_at:        p.endedAt ?? null,
        })),
      ])

      sync.configure({ lastPushedAt: Date.now() })
      return { ok: true, pushed: memories.length + projects.length }
    } catch (e) {
      return { ok: false, error: String(e), pushed: 0 }
    }
  })
}
