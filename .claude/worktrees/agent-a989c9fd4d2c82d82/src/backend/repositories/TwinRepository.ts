import type { SqlDatabase } from '../database/types'
import type { TwinProfile } from '../../shared/types'
import { TWIN_PROFILE_ID } from '../../shared/constants'

function rowToProfile(row: Record<string, unknown>): TwinProfile {
  return {
    id: row.id as string,
    personalityTraits: JSON.parse(row.personality_traits as string),
    behaviorPatterns: JSON.parse(row.behavior_patterns as string),
    motivationDrivers: JSON.parse(row.motivation_drivers as string),
    blindSpots: JSON.parse(row.blind_spots as string),
    growthScore: row.growth_score as number,
    evidenceCount: row.evidence_count as number,
    confidence: row.confidence as number,
    updatedAt: row.updated_at as number
  }
}

export class TwinRepository {
  constructor(private db: SqlDatabase) {}

  get(): TwinProfile {
    const row = this.db.prepare('SELECT * FROM twin_profile WHERE id = ?').get(TWIN_PROFILE_ID)
    if (!row) throw new Error('Twin profile not found — schema may not have seeded correctly')
    return rowToProfile(row)
  }

  save(profile: Omit<TwinProfile, 'id'>): TwinProfile {
    const now = Date.now()
    this.db.prepare(`
      UPDATE twin_profile SET
        personality_traits = ?,
        behavior_patterns = ?,
        motivation_drivers = ?,
        blind_spots = ?,
        growth_score = ?,
        evidence_count = ?,
        confidence = ?,
        updated_at = ?
      WHERE id = ?
    `).run(
      JSON.stringify(profile.personalityTraits),
      JSON.stringify(profile.behaviorPatterns),
      JSON.stringify(profile.motivationDrivers),
      JSON.stringify(profile.blindSpots),
      profile.growthScore,
      profile.evidenceCount,
      profile.confidence,
      now,
      TWIN_PROFILE_ID
    )
    return this.get()
  }
}
