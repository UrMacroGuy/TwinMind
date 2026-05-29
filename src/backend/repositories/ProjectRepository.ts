import { v4 as uuid } from 'uuid'
import type { SqlDatabase } from '../database/types'
import type { Project, CreateProjectInput, UpdateProjectInput } from '../../shared/types'

function safeJsonParse<T>(raw: unknown, fallback: T): T {
  if (raw == null) return fallback
  try { return JSON.parse(raw as string) as T } catch { return fallback }
}

function rowToProject(row: Record<string, unknown>): Project {
  return {
    id: row.id as string,
    name: row.name as string,
    description: row.description as string,
    status: row.status as Project['status'],
    phase: row.phase as Project['phase'],
    excitementScore: row.excitement_score as number,
    phaseHistory: safeJsonParse<Project['phaseHistory']>(row.phase_history, []),
    tags: safeJsonParse<string[]>(row.tags, []),
    startedAt: row.started_at as number,
    updatedAt: row.updated_at as number,
    endedAt: row.ended_at as number | undefined
  }
}

export class ProjectRepository {
  constructor(private db: SqlDatabase) {}

  create(input: CreateProjectInput): Project {
    const id = uuid()
    const now = Date.now()
    const phase = input.phase ?? 'ideation'
    this.db.prepare(`
      INSERT INTO projects (id, name, description, status, phase, excitement_score, phase_history, tags, started_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, input.name, input.description ?? '',
      input.status ?? 'active', phase,
      input.excitementScore ?? 0.5,
      JSON.stringify([{ phase, enteredAt: now }]),
      JSON.stringify(input.tags ?? []),
      now, now
    )
    return this.findById(id)!
  }

  findById(id: string): Project | null {
    const row = this.db.prepare('SELECT * FROM projects WHERE id = ?').get(id)
    return row ? rowToProject(row) : null
  }

  findAll(): Project[] {
    return this.db.prepare('SELECT * FROM projects ORDER BY updated_at DESC').all().map(rowToProject)
  }

  update(id: string, patch: UpdateProjectInput): Project {
    const existing = this.findById(id)
    if (!existing) throw new Error(`Project ${id} not found`)
    const now = Date.now()
    let phaseHistory = existing.phaseHistory

    if (patch.phase && patch.phase !== existing.phase) {
      const last = phaseHistory[phaseHistory.length - 1]
      if (last) last.exitedAt = now
      phaseHistory = [...phaseHistory, { phase: patch.phase, enteredAt: now }]
    }

    const endedAt = (patch.status === 'abandoned' || patch.status === 'completed')
      ? now : (existing.endedAt ?? null)

    this.db.prepare(`
      UPDATE projects SET
        name = ?, description = ?, status = ?, phase = ?,
        excitement_score = ?, phase_history = ?, tags = ?,
        updated_at = ?, ended_at = ?
      WHERE id = ?
    `).run(
      patch.name ?? existing.name,
      patch.description ?? existing.description,
      patch.status ?? existing.status,
      patch.phase ?? existing.phase,
      patch.excitementScore ?? existing.excitementScore,
      JSON.stringify(phaseHistory),
      JSON.stringify(patch.tags ?? existing.tags),
      now, endedAt, id
    )
    return this.findById(id)!
  }

  delete(id: string): void {
    this.db.prepare('DELETE FROM projects WHERE id = ?').run(id)
  }

  /** Upsert a raw row from the sync Worker. Only overwrites if remote is newer. */
  importFromSync(row: Record<string, unknown>): void {
    this.db.prepare(`
      INSERT INTO projects
        (id, name, description, status, phase, excitement_score,
         phase_history, tags, started_at, updated_at, ended_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        name             = excluded.name,
        description      = excluded.description,
        status           = excluded.status,
        phase            = excluded.phase,
        excitement_score = excluded.excitement_score,
        phase_history    = excluded.phase_history,
        tags             = excluded.tags,
        updated_at       = excluded.updated_at,
        ended_at         = excluded.ended_at
      WHERE excluded.updated_at > projects.updated_at
    `).run(
      row.id,
      row.name        ?? '',
      row.description ?? '',
      row.status      ?? 'active',
      row.phase       ?? 'ideation',
      row.excitement_score ?? 0.5,
      row.phase_history    ?? '[]',
      row.tags             ?? '[]',
      row.started_at       ?? Date.now(),
      row.updated_at       ?? Date.now(),
      row.ended_at         ?? null
    )
  }
}
