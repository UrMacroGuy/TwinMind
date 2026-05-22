import { ipcMain } from 'electron'
import type { TwinRepository } from '../../backend/repositories/TwinRepository'
import type { MemoryRepository } from '../../backend/repositories/MemoryRepository'
import type { ProjectRepository } from '../../backend/repositories/ProjectRepository'
import type { TwinAgent } from '../../backend/agents/TwinAgent'
import type { BlindSpotDetector } from '../../backend/services/BlindSpotDetector'
import type { InferenceEngine } from '../../backend/services/InferenceEngine'
import type { AIAnalyzer } from '../../backend/services/AIAnalyzer'
import { IPC_CHANNELS } from '../../shared/constants'

export function registerInferenceHandlers(
  twinRepo: TwinRepository,
  memRepo: MemoryRepository,
  projectRepo: ProjectRepository,
  twinAgent: TwinAgent,
  blindSpotDetector: BlindSpotDetector,
  inferenceEngine?: InferenceEngine,
  aiAnalyzer?: AIAnalyzer
): void {
  ipcMain.handle(IPC_CHANNELS.INFERENCE_FUTURE, async (_, scenario: string) => {
    try {
      const profile = twinRepo.get()
      const memories = memRepo.findAll()
      return await twinAgent.simulateFuture(scenario, profile, memories)
    } catch (err) {
      console.error('[INFERENCE_FUTURE] IPC handler error:', err)
      throw err
    }
  })

  ipcMain.handle(IPC_CHANNELS.INFERENCE_PAST, async (_, scenario: string, period: string) => {
    try {
      const profile = twinRepo.get()
      const memories = memRepo.findAll()
      return await twinAgent.simulatePast(scenario, period, memories, profile)
    } catch (err) {
      console.error('[INFERENCE_PAST] IPC handler error:', err)
      throw err
    }
  })

  ipcMain.handle(IPC_CHANNELS.INFERENCE_DEBATE, async (_, topic: string) => {
    try {
      const profile = twinRepo.get()
      const memories = memRepo.findAll()
      return await twinAgent.debate(topic, profile, memories)
    } catch (err) {
      console.error('[INFERENCE_DEBATE] IPC handler error:', err)
      throw err
    }
  })

  ipcMain.handle(IPC_CHANNELS.INFERENCE_BLIND_SPOTS, async () => {
    try {
      const memories = memRepo.findAll()
      const projects = projectRepo.findAll()
      return await blindSpotDetector.detectBlindSpotsWithAI(memories, projects, aiAnalyzer)
    } catch (err) {
      console.error('[INFERENCE_BLIND_SPOTS] IPC handler error:', err)
      throw err
    }
  })

  ipcMain.handle(IPC_CHANNELS.INFERENCE_PATTERNS, async () => {
    try {
      const memories = memRepo.findAll()
      const projects = projectRepo.findAll()
      return blindSpotDetector.extractBehaviorPatterns(memories, projects)
    } catch (err) {
      console.error('[INFERENCE_PATTERNS] IPC handler error:', err)
      throw err
    }
  })

  ipcMain.handle(IPC_CHANNELS.TWIN_CHAT, async (
    _,
    message: string,
    history: Array<{ role: 'user' | 'assistant'; content: string }>
  ) => {
    try {
      const profile = twinRepo.get()
      const memories = memRepo.findAll()
      return await twinAgent.chatWithTwin(message, history, profile, memories)
    } catch (err) {
      console.error('[TWIN_CHAT] IPC handler error:', err)
      return `I'm processing your memories — ask me again in a moment. (${String(err).slice(0, 80)})`
    }
  })

  // Force a fresh AI-enriched insight compute and return the results
  ipcMain.handle(IPC_CHANNELS.TWIN_REFRESH_INSIGHTS, async () => {
    try {
      const profile = twinRepo.get()
      const memories = memRepo.findAll()
      if (!inferenceEngine) {
        throw new Error('InferenceEngine not available')
      }
      return await inferenceEngine.computeInsights(profile, memories)
    } catch (err) {
      console.error('[TWIN_REFRESH_INSIGHTS] IPC handler error:', err)
      throw err
    }
  })
}
