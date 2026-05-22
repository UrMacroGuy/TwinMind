import { ipcMain } from 'electron'
import type { MemoryRepository } from '../../backend/repositories/MemoryRepository'
import type { InferenceEngine } from '../../backend/services/InferenceEngine'
import type { BackgroundIndexer } from '../../backend/services/BackgroundIndexer'
import type { CreateMemoryInput, MemoryFilter, UpdateMemoryInput } from '../../shared/types'
import { IPC_CHANNELS } from '../../shared/constants'
import { persistNow } from '../../backend/database/connection'
import { ContentAnalyzer } from '../../backend/services/ContentAnalyzer'

const contentAnalyzer = new ContentAnalyzer()

export function registerMemoryHandlers(
  memRepo: MemoryRepository,
  inferenceEngine: InferenceEngine,
  backgroundIndexer: BackgroundIndexer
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
    } catch (err) {
      console.error('[MEMORY_DELETE] IPC handler error:', err)
      throw err
    }
  })

  ipcMain.handle(IPC_CHANNELS.MEMORY_LINK, async (_, fromId: string, toId: string) => {
    try {
      memRepo.link(fromId, toId)
      persistNow()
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
