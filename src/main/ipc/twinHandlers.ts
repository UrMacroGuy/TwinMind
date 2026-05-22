import { ipcMain } from 'electron'
import type { TwinRepository } from '../../backend/repositories/TwinRepository'
import type { MemoryRepository } from '../../backend/repositories/MemoryRepository'
import type { InferenceEngine } from '../../backend/services/InferenceEngine'
import { ThinkingStyleAnalyzer } from '../../backend/services/ThinkingStyleAnalyzer'
import { IPC_CHANNELS } from '../../shared/constants'

const thinkingAnalyzer = new ThinkingStyleAnalyzer()

export function registerTwinHandlers(
  twinRepo: TwinRepository,
  memRepo: MemoryRepository,
  inferenceEngine: InferenceEngine
): void {
  ipcMain.handle(IPC_CHANNELS.TWIN_GET_PROFILE, async () => {
    try {
      return twinRepo.get()
    } catch (err) {
      console.error('[TWIN_GET_PROFILE] IPC handler error:', err)
      throw err
    }
  })

  ipcMain.handle(IPC_CHANNELS.TWIN_RECOMPUTE, async () => {
    try {
      return await inferenceEngine.recompute()
    } catch (err) {
      console.error('[TWIN_RECOMPUTE] IPC handler error:', err)
      throw err
    }
  })

  ipcMain.handle(IPC_CHANNELS.TWIN_GET_INSIGHTS, async () => {
    try {
      const profile = twinRepo.get()
      const memories = memRepo.findAll()
      // Uses AI if configured, falls back to template engine
      return await inferenceEngine.generateInsightsAsync(profile, memories)
    } catch (err) {
      console.error('[TWIN_GET_INSIGHTS] IPC handler error:', err)
      throw err
    }
  })

  ipcMain.handle(IPC_CHANNELS.TWIN_GET_THINKING_STYLE, async () => {
    try {
      const memories = memRepo.findAll()
      return thinkingAnalyzer.analyze(memories)
    } catch (err) {
      console.error('[TWIN_GET_THINKING_STYLE] IPC handler error:', err)
      throw err
    }
  })
}
