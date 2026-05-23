import { v4 as uuid } from 'uuid'
import type { SqlDatabase } from '../database/types'
import type { TimelineEntry, CreateTimelineInput } from '../../shared/types'

function rowToEntry(row: Record<string, unknown>): TimelineEntry {
  return {
    id: row.id as string,
    title: row.title as string,
    description: row.description as string,
    period: row.period as string,
    type: row.type as TimelineEntry['type'],
    significance: row.significance as number,
    tags: JSON.parse(row.tags as string),
    evidenceIds: JSON.parse(row.evidence_ids as string),
    createdAt: row.created_at as number
  }
}

export class TimelineRepository {
  constructor(private db: SqlDatabase) {}

  create(input: CreateTimelineInput): TimelineEntry {
    const id = uuid()
    const now = Date.now()
    this.db.prepare(`
      INSERT INTO timeline_entries (id, title, description, period, type, significance, tags, evidence_ids, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, input.title, input.description, input.period, input.type,
      input.significance ?? 0.5,
      JSON.stringify(input.tags ?? []),
      JSON.stringify(input.evidenceIds ?? []),
      now
    )
    return this.findById(id)!
  }

  findById(id: string): TimelineEntry | null {
    const row = this.db.prepare('SELECT * FROM timeline_entries WHERE id = ?').get(id)
    return row ? rowToEntry(row) : null
  }

  findAll(): TimelineEntry[] {
    return this.db.prepare('SELECT * FROM timeline_entries ORDER BY period ASC, created_at ASC').all().map(rowToEntry)
  }

  delete(id: string): void {
    this.db.prepare('DELETE FROM timeline_entries WHERE id = ?').run(id)
  }
}
