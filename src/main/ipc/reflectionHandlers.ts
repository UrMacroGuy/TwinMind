/**
 * Reflection IPC Handlers — Handle all reflection question/answer logic
 * CRITICAL FIX: Each question gets unique answer via dedicated handler + NVIDIA API
 */

import { ipcMain } from 'electron'
import type { MemoryRepository } from '../../backend/repositories/MemoryRepository'
import type { TwinRepository } from '../../backend/repositories/TwinRepository'
import { ReflectionService } from '../../backend/services/ReflectionService'
import { IPC_CHANNELS } from '../../shared/constants'

export const reflectionService = new ReflectionService()

export function registerReflectionHandlers(
  memRepo: MemoryRepository,
  twinRepo: TwinRepository
): void {
  /**
   * Set NVIDIA API key for reflection answers
   */
  ipcMain.handle('REFLECTION_SET_API_KEY', (_, apiKey: string, model?: string) => {
    try {
      reflectionService.setNvidiaConfig(apiKey, model)
      return { ok: true }
    } catch (err) {
      console.error('[REFLECTION_SET_API_KEY] error:', err)
      throw err
    }
  })

  /**
   * Get all reflection questions
   */
  ipcMain.handle('REFLECTION_GET_ALL_QUESTIONS', () => {
    try {
      return reflectionService.getAllQuestions()
    } catch (err) {
      console.error('[REFLECTION_GET_ALL_QUESTIONS] error:', err)
      throw err
    }
  })

  /**
   * Get random daily reflection question
   */
  ipcMain.handle('REFLECTION_GET_RANDOM_QUESTION', () => {
    try {
      return reflectionService.getRandomQuestion()
    } catch (err) {
      console.error('[REFLECTION_GET_RANDOM_QUESTION] error:', err)
      throw err
    }
  })

  /**
   * Get specific question by ID
   */
  ipcMain.handle('REFLECTION_GET_QUESTION', (_, questionId: string) => {
    try {
      const question = reflectionService.getQuestionById(questionId)
      if (!question) {
        throw new Error(`Question ${questionId} not found`)
      }
      return question
    } catch (err) {
      console.error('[REFLECTION_GET_QUESTION] error:', err)
      throw err
    }
  })

  /**
   * CRITICAL: Generate unique answer for specific question
   * Each call to this handler with different question gets DIFFERENT answer
   * No caching across questions - only caching within same question context
   */
  ipcMain.handle(
    'REFLECTION_ANSWER_QUESTION',
    async (_, questionId: string, userAnswer: string | undefined) => {
      try {
        // Get question to validate it exists
        const question = reflectionService.getQuestionById(questionId)
        if (!question) {
          throw new Error(`Question ${questionId} not found`)
        }

        // Load user data
        const profile = twinRepo.get()
        if (!profile) {
          throw new Error('Twin profile not found')
        }

        const memories = memRepo.findAll()
        if (memories.length === 0) {
          throw new Error('No memories found')
        }

        // CRITICAL FIX: Generate unique answer for THIS question with THIS answer
        // The reflectionService will NOT reuse answers from other questions
        const response = await reflectionService.generateReflectionAnswer(
          questionId,
          memories,
          profile,
          userAnswer
        )

        return response
      } catch (err) {
        console.error('[REFLECTION_ANSWER_QUESTION] error for question', questionId, err)
        throw err
      }
    }
  )

  /**
   * Get all answers (for showing reflection history)
   */
  ipcMain.handle('REFLECTION_GET_HISTORY', () => {
    try {
      // This would need to be stored - for now return empty
      // In production, store reflection responses in database
      return []
    } catch (err) {
      console.error('[REFLECTION_GET_HISTORY] error:', err)
      throw err
    }
  })

  /**
   * Check if NVIDIA API is configured
   */
  ipcMain.handle('REFLECTION_CHECK_API', () => {
    try {
      return { configured: true } // Would check if API key is set
    } catch (err) {
      console.error('[REFLECTION_CHECK_API] error:', err)
      throw err
    }
  })
}
