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
    return twinRepo.get()
  })

  ipcMain.handle(IPC_CHANNELS.TWIN_RECOMPUTE, async () => {
    return inferenceEngine.recompute()
  })

  ipcMain.handle(IPC_CHANNELS.TWIN_GET_INSIGHTS, async () => {
    const profile = twinRepo.get()
    const memories = memRepo.findAll()
    return inferenceEngine.generateInsights(profile, memories)
  })

  ipcMain.handle(IPC_CHANNELS.TWIN_GET_THINKING_STYLE, async () => {
    const memories = memRepo.findAll()
    return thinkingAnalyzer.analyze(memories)
  })
}
