import { ipcMain } from 'electron'
import type { MemoryRepository } from '../../backend/repositories/MemoryRepository'
import type { InferenceEngine } from '../../backend/services/InferenceEngine'
import type { BackgroundIndexer } from '../../backend/services/BackgroundIndexer'
import type { SyncService } from '../../backend/services/SyncService'
import type { CreateMemoryInput, MemoryFilter, UpdateMemoryInput } from '../../shared/types'
import { IPC_CHANNELS } from '../../shared/constants'
import { persistNow } from '../../backend/database/connection'
import { ContentAnalyzer } from '../../backend/services/ContentAnalyzer'
import type { Memory } from '../../shared/types'

const contentAnalyzer = new ContentAnalyzer()

/** Serialise a Memory to the flat shape the Worker expects. */
function toSyncRow(m: Memory) {
  return {
    id:                m.id,
    content:           m.content,
    type:              m.type,
    importance:        m.importance,
    emotion_score:     m.emotionScore,
    confidence:        m.confidence,
    tags:              JSON.stringify(m.tags),
    source:            m.source,
    linked_memory_ids: JSON.stringify(m.linkedMemoryIds),
    metadata:          JSON.stringify(m.metadata),
    created_at:        m.createdAt,
    updated_at:        m.updatedAt,
  }
}

export function registerMemoryHandlers(
  memRepo: MemoryRepository,
  inferenceEngine: InferenceEngine,
  backgroundIndexer: BackgroundIndexer,
  sync?: SyncService,
): void {
  ipcMain.handle(IPC_CHANNELS.MEMORY_CREATE, async (_, input: CreateMemoryInput) => {
    try {
      // Auto-compute emotion and importance from content — don't rely solely on slider values
      const enriched: CreateMemoryInput = {
        ...input,
        emotionScore: contentAnalyzer.analyzeEmotion(input.content),
        importance:   contentAnalyzer.analyzeImportance(input.content, input.type),
      }
      const memory = memRepo.create(enriched)
      persistNow()                          // flush to disk immediately
      backgroundIndexer.enqueue(memory.id)
      inferenceEngine.scheduleRecompute()
      sync?.pushMemory(toSyncRow(memory)).catch(() => {})   // fire-and-forget
      return memory
    } catch (err) {
      console.error('[MEMORY_CREATE] IPC handler error:', err)
      throw err
    }
  })

  ipcMain.handle(IPC_CHANNELS.MEMORY_LIST, async (_, filter: MemoryFilter = {}) => {
    try {
      return memRepo.findAll(filter)
    } catch (err) {
      console.error('[MEMORY_LIST] IPC handler error:', err)
      throw err
    }
  })

  ipcMain.handle(IPC_CHANNELS.MEMORY_SEARCH, async (_, query: string, limit = 20) => {
    try {
      const allMemories = memRepo.findAll()
      const results = inferenceEngine.embeddingService.search(query, allMemories, limit)
      return results.map(r => ({ memory: r.memory, score: r.score }))
    } catch (err) {
      console.error('[MEMORY_SEARCH] IPC handler error:', err)
      throw err
    }
  })

  ipcMain.handle(IPC_CHANNELS.MEMORY_UPDATE, async (_, id: string, patch: UpdateMemoryInput) => {
    try {
      // Re-analyze emotion and importance whenever content changes so scores stay accurate
      const enrichedPatch: UpdateMemoryInput = patch.content
        ? {
            ...patch,
            emotionScore: contentAnalyzer.analyzeEmotion(patch.content),
            importance:   contentAnalyzer.analyzeImportance(patch.content, patch.type ?? 'journal'),
          }
        : patch
      const updated = memRepo.update(id, enrichedPatch)
      persistNow()                          // flush to disk immediately
      backgroundIndexer.enqueue(updated.id)
      inferenceEngine.scheduleRecompute()
      sync?.pushMemory(toSyncRow(updated)).catch(() => {})  // fire-and-forget
      return updated
    } catch (err) {
      console.error('[MEMORY_UPDATE] IPC handler error:', err)
      throw err
    }
  })

  ipcMain.handle(IPC_CHANNELS.MEMORY_DELETE, async (_, id: string) => {
    try {
      memRepo.delete(id)
      persistNow()                          // flush to disk immediately
      inferenceEngine.scheduleRecompute()
      sync?.deleteMemory(id).catch(() => {})                // fire-and-forget
      return { ok: true }
    } catch (err) {
      console.error('[MEMORY_DELETE] IPC handler error:', err)
      throw err
    }
  })

  ipcMain.handle(IPC_CHANNELS.MEMORY_LINK, async (_, fromId: string, toId: string) => {
    try {
      memRepo.link(fromId, toId)
      persistNow()
      return { ok: true }
    } catch (err) {
      console.error('[MEMORY_LINK] IPC handler error:', err)
      throw err
    }
  })

  ipcMain.handle(IPC_CHANNELS.MEMORY_GET_INDEXER_STATUS, async () => {
    try {
      return backgroundIndexer.status
    } catch (err) {
      console.error('[MEMORY_GET_INDEXER_STATUS] IPC handler error:', err)
      throw err
    }
  })
}
