import { ipcMain } from 'electron'
import type { SqlDatabase } from '../../backend/database/types'
import type { MemoryRepository } from '../../backend/repositories/MemoryRepository'
import type { BlindSpotDetector } from '../../backend/services/BlindSpotDetector'
import type { ProjectRepository } from '../../backend/repositories/ProjectRepository'
import type { AIAnalyzer } from '../../backend/services/AIAnalyzer'
import { DigestService } from '../../backend/services/DigestService'
import { IPC_CHANNELS } from '../../shared/constants'
import type { WeeklyDigest } from '../../shared/types'
import { persistNow } from '../../backend/database/connection'

const DIGESTS_KEY = 'weekly_digests'
const MAX_STORED  = 12  // keep ~3 months

function getDigests(db: SqlDatabase): WeeklyDigest[] {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(DIGESTS_KEY) as { value: string } | undefined
  if (!row) return []
  try { return JSON.parse(row.value) as WeeklyDigest[] } catch { return [] }
}

function saveDigests(db: SqlDatabase, list: WeeklyDigest[]): void {
  // newest first, capped at MAX_STORED
  const sorted = list.sort((a, b) => b.generatedAt - a.generatedAt).slice(0, MAX_STORED)
  db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run(DIGESTS_KEY, JSON.stringify(sorted))
}

export function registerDigestHandlers(
  db: SqlDatabase,
  memRepo: MemoryRepository,
  projectRepo: ProjectRepository,
  blindSpotDetector: BlindSpotDetector,
  aiAnalyzer?: AIAnalyzer
): void {
  const service = new DigestService()

  ipcMain.handle(IPC_CHANNELS.DIGEST_LIST, () => {
    try {
      return getDigests(db)
    } catch (err) {
      console.error('[DIGEST_LIST] IPC handler error:', err)
      throw err
    }
  })

  ipcMain.handle(IPC_CHANNELS.DIGEST_GENERATE, async () => {
    try {
      const memories = memRepo.findAll()
      const projects = projectRepo.findAll()

      // Use AI-enhanced digest when available, template fallback otherwise
      const digest = await service.generateWithAI(memories, aiAnalyzer)

      // Enrich with live blind spot count
      const blindSpots = blindSpotDetector.detectBlindSpots(memories, projects)
      digest.newBlindSpotsCount = blindSpots.length

      // Upsert: replace existing digest for same week if present
      const existing = getDigests(db).filter(d => d.weekStart !== digest.weekStart)
      saveDigests(db, [digest, ...existing])
      persistNow()

      return digest
    } catch (err) {
      console.error('[DIGEST_GENERATE] IPC handler error:', err)
      throw err
    }
  })
}
