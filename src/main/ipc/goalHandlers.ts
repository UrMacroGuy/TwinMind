import { ipcMain } from 'electron'
import type { MemoryRepository } from '../../backend/repositories/MemoryRepository'
import { GoalAnalyzer } from '../../backend/services/GoalAnalyzer'
import { IPC_CHANNELS } from '../../shared/constants'

export function registerGoalHandlers(memRepo: MemoryRepository): void {
  const analyzer = new GoalAnalyzer()

  ipcMain.handle(IPC_CHANNELS.GOAL_ANALYZE, async () => {
    const memories = memRepo.findAll()
    return analyzer.analyze(memories)
  })
}
