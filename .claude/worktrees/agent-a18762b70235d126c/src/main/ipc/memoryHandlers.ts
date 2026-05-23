import { ipcMain } from 'electron'
import type { MemoryRepository } from '../../backend/repositories/MemoryRepository'
import type { InferenceEngine } from '../../backend/services/InferenceEngine'
import type { BackgroundIndexer } from '../../backend/services/BackgroundIndexer'
import type { CreateMemoryInput, MemoryFilter, UpdateMemoryInput } from '../../shared/types'
import { IPC_CHANNELS } from '../../shared/constants'
import { persistNow } from '../../backend/database/connection'

export function registerMemoryHandlers(
  memRepo: MemoryRepository,
  inferenceEngine: InferenceEngine,
  backgroundIndexer: BackgroundIndexer
): void {
  ipcMain.handle(IPC_CHANNELS.MEMORY_CREATE, async (_, input: CreateMemoryInput) => {
    const memory = memRepo.create(input)
    persistNow()                          // flush to disk immediately
    backgroundIndexer.enqueue(memory.id)
    inferenceEngine.scheduleRecompute()
    return memory
  })

  ipcMain.handle(IPC_CHANNELS.MEMORY_LIST, async (_, filter: MemoryFilter = {}) => {
    return memRepo.findAll(filter)
  })

  ipcMain.handle(IPC_CHANNELS.MEMORY_SEARCH, async (_, query: string, limit = 20) => {
    const allMemories = memRepo.findAll()
    const results = inferenceEngine.embeddingService.search(query, allMemories, limit)
    return results.map(r => ({ memory: r.memory, score: r.score }))
  })

  ipcMain.handle(IPC_CHANNELS.MEMORY_UPDATE, async (_, id: string, patch: UpdateMemoryInput) => {
    const updated = memRepo.update(id, patch)
    persistNow()                          // flush to disk immediately
    backgroundIndexer.enqueue(updated.id)
    inferenceEngine.scheduleRecompute()
    return updated
  })

  ipcMain.handle(IPC_CHANNELS.MEMORY_DELETE, async (_, id: string) => {
    memRepo.delete(id)
    persistNow()                          // flush to disk immediately
    inferenceEngine.scheduleRecompute()
  })

  ipcMain.handle(IPC_CHANNELS.MEMORY_LINK, async (_, fromId: string, toId: string) => {
    memRepo.link(fromId, toId)
    persistNow()
  })

  ipcMain.handle(IPC_CHANNELS.MEMORY_GET_INDEXER_STATUS, async () => {
    return backgroundIndexer.status
  })
}
