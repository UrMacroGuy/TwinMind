import { ipcMain } from 'electron'
import type { TwinRepository } from '../../backend/repositories/TwinRepository'
import type { MemoryRepository } from '../../backend/repositories/MemoryRepository'
import type { ProjectRepository } from '../../backend/repositories/ProjectRepository'
import type { TwinAgent } from '../../backend/agents/TwinAgent'
import type { BlindSpotDetector } from '../../backend/services/BlindSpotDetector'
import { IPC_CHANNELS } from '../../shared/constants'

export function registerInferenceHandlers(
  twinRepo: TwinRepository,
  memRepo: MemoryRepository,
  projectRepo: ProjectRepository,
  twinAgent: TwinAgent,
  blindSpotDetector: BlindSpotDetector
): void {
  ipcMain.handle(IPC_CHANNELS.INFERENCE_FUTURE, async (_, scenario: string) => {
    const profile = twinRepo.get()
    const memories = memRepo.findAll()
    return twinAgent.simulateFuture(scenario, profile, memories)
  })

  ipcMain.handle(IPC_CHANNELS.INFERENCE_PAST, async (_, scenario: string, period: string) => {
    const profile = twinRepo.get()
    const memories = memRepo.findAll()
    return twinAgent.simulatePast(scenario, period, memories, profile)
  })

  ipcMain.handle(IPC_CHANNELS.INFERENCE_DEBATE, async (_, topic: string) => {
    const profile = twinRepo.get()
    const memories = memRepo.findAll()
    return twinAgent.debate(topic, profile, memories)
  })

  ipcMain.handle(IPC_CHANNELS.INFERENCE_BLIND_SPOTS, async () => {
    const memories = memRepo.findAll()
    const projects = projectRepo.findAll()
    return blindSpotDetector.detectBlindSpots(memories, projects)
  })

  ipcMain.handle(IPC_CHANNELS.INFERENCE_PATTERNS, async () => {
    const memories = memRepo.findAll()
    const projects = projectRepo.findAll()
    return blindSpotDetector.extractBehaviorPatterns(memories, projects)
  })
}
