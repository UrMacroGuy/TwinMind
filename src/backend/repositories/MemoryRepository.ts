import { v4 as uuid } from 'uuid'
import type { SqlDatabase } from '../database/types'
import type { Memory, CreateMemoryInput, UpdateMemoryInput, MemoryFilter } from '../../shared/types'

function safeJsonParse<T>(raw: unknown, fallback: T): T {
  if (raw == null) return fallback
  try { return JSON.parse(raw as string) as T } catch { return fallback }
}

function rowToMemory(row: Record<string, unknown>): Memory {
  return {
    id:              row.id as string,
    content:         row.content as string,
    type:            row.type as Memory['type'],
    importance:      row.importance as number,
    emotionScore:    row.emotion_score as number,
    confidence:      row.confidence as number,
    tags:            safeJsonParse<string[]>(row.tags, []),
    source:          row.source as string,
    embedding:       row.embedding ? safeJsonParse<number[]>(row.embedding, []) : undefined,
    linkedMemoryIds: safeJsonParse<string[]>(row.linked_memory_ids, []),
    metadata:        safeJsonParse<Record<string, unknown>>(row.metadata, {}),
    createdAt:       row.created_at as number,
    updatedAt:       row.updated_at as number
  }
}

export class MemoryRepository {
  constructor(private db: SqlDatabase) {}

  create(input: CreateMemoryInput): Memory {
    const now = Date.now()
    const id = uuid()
    this.db.prepare(`
      INSERT INTO memories (id, content, type, importance, emotion_score, confidence, tags, source, metadata, linked_memory_ids, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, '[]', ?, ?)
    `).run(
      id,
      input.content,
      input.type,
      input.importance ?? 0.5,
      input.emotionScore ?? 0,
      input.confidence ?? 1.0,
      JSON.stringify(input.tags ?? []),
      input.source ?? 'manual',
      JSON.stringify(input.metadata ?? {}),
      now,
      now
    )
    const created = this.findById(id)
    if (!created) throw new Error(`Failed to create memory ${id}`)
    return created
  }

  findById(id: string): Memory | null {
    const row = this.db.prepare('SELECT * FROM memories WHERE id = ?').get(id)
    return row ? rowToMemory(row) : null
  }

  findAll(filter: MemoryFilter = {}): Memory[] {
    const conditions: string[] = []
    const params: unknown[] = []

    if (filter.type) {
      const types = Array.isArray(filter.type) ? filter.type : [filter.type]
      conditions.push(`type IN (${types.map(() => '?').join(',')})`)
      params.push(...types)
    }
    if (filter.minImportance !== undefined) {
      conditions.push('importance >= ?')
      params.push(filter.minImportance)
    }
    if (filter.minEmotionScore !== undefined) {
      conditions.push('emotion_score >= ?')
      params.push(filter.minEmotionScore)
    }
    if (filter.maxEmotionScore !== undefined) {
      conditions.push('emotion_score <= ?')
      params.push(filter.maxEmotionScore)
    }
    if (filter.fromDate !== undefined) {
      conditions.push('created_at >= ?')
      params.push(filter.fromDate)
    }
    if (filter.toDate !== undefined) {
      conditions.push('created_at <= ?')
      params.push(filter.toDate)
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
    const limit = filter.limit ?? 500
    const offset = filter.offset ?? 0

    const rows = this.db.prepare(
      `SELECT * FROM memories ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`
    ).all(...params, limit, offset)

    let memories = rows.map(rowToMemory)

    if (filter.tags && filter.tags.length > 0) {
      memories = memories.filter(m =>
        filter.tags!.some(tag => m.tags.includes(tag))
      )
    }

    return memories
  }

  update(id: string, patch: UpdateMemoryInput): Memory {
    const existing = this.findById(id)
    if (!existing) throw new Error(`Memory ${id} not found`)
    const now = Date.now()
    this.db.prepare(`
      UPDATE memories SET
        content = ?, type = ?, importance = ?, emotion_score = ?,
        tags = ?, metadata = ?, updated_at = ?
      WHERE id = ?
    `).run(
      patch.content ?? existing.content,
      patch.type ?? existing.type,
      patch.importance ?? existing.importance,
      patch.emotionScore ?? existing.emotionScore,
      JSON.stringify(patch.tags ?? existing.tags),
      JSON.stringify(patch.metadata ?? existing.metadata),
      now,
      id
    )
    return this.findById(id)!
  }

  updateEmbedding(id: string, embedding: number[]): void {
    this.db.prepare('UPDATE memories SET embedding = ? WHERE id = ?')
      .run(JSON.stringify(embedding), id)
  }

  delete(id: string): void {
    this.db.prepare('DELETE FROM memories WHERE id = ?').run(id)
  }

  link(fromId: string, toId: string): void {
    const mem = this.findById(fromId)
    if (!mem) return
    if (!mem.linkedMemoryIds.includes(toId)) {
      const updated = [...mem.linkedMemoryIds, toId]
      this.db.prepare('UPDATE memories SET linked_memory_ids = ? WHERE id = ?')
        .run(JSON.stringify(updated), fromId)
    }
  }

  getAllWithEmbeddings(): Memory[] {
    return this.db.prepare('SELECT * FROM memories WHERE embedding IS NOT NULL').all().map(rowToMemory)
  }

  count(): number {
    const row = this.db.prepare('SELECT COUNT(*) as c FROM memories').get()
    return row ? (row.c as number) : 0
  }

  findByIds(ids: string[]): Memory[] {
    if (!ids.length) return []
    const placeholders = ids.map(() => '?').join(',')
    return this.db.prepare(`SELECT * FROM memories WHERE id IN (${placeholders})`).all(...ids).map(rowToMemory)
  }

  findRecent(limit = 10): Memory[] {
    return this.db.prepare('SELECT * FROM memories ORDER BY created_at DESC LIMIT ?').all(limit).map(rowToMemory)
  }

  /** Upsert a raw row from the sync Worker. Only overwrites if remote is newer. */
  importFromSync(row: Record<string, unknown>): void {
    this.db.prepare(`
      INSERT INTO memories
        (id, content, type, importance, emotion_score, confidence,
         tags, source, linked_memory_ids, metadata, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        content          = excluded.content,
        type             = excluded.type,
        importance       = excluded.importance,
        emotion_score    = excluded.emotion_score,
        confidence       = excluded.confidence,
        tags             = excluded.tags,
        source           = excluded.source,
        linked_memory_ids = excluded.linked_memory_ids,
        metadata         = excluded.metadata,
        updated_at       = excluded.updated_at
      WHERE excluded.updated_at > memories.updated_at
    `).run(
      row.id,
      row.content ?? '',
      row.type    ?? 'journal',
      row.importance      ?? 0.5,
      row.emotion_score   ?? 0,
      row.confidence      ?? 1.0,
      row.tags            ?? '[]',
      row.source          ?? 'manual',
      row.linked_memory_ids ?? '[]',
      row.metadata        ?? '{}',
      row.created_at      ?? Date.now(),
      row.updated_at      ?? Date.now()
    )
  }
}
