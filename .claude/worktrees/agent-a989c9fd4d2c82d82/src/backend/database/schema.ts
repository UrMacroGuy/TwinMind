import type { SqlDatabase } from './types'

export function initSchema(db: SqlDatabase): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS memories (
      id TEXT PRIMARY KEY,
      content TEXT NOT NULL,
      type TEXT NOT NULL,
      importance REAL NOT NULL DEFAULT 0.5,
      emotion_score REAL NOT NULL DEFAULT 0,
      confidence REAL NOT NULL DEFAULT 1.0,
      tags TEXT NOT NULL DEFAULT '[]',
      source TEXT NOT NULL DEFAULT 'manual',
      embedding TEXT,
      linked_memory_ids TEXT NOT NULL DEFAULT '[]',
      metadata TEXT NOT NULL DEFAULT '{}',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    )
  `)

  db.exec(`CREATE INDEX IF NOT EXISTS idx_memories_type ON memories(type)`)
  db.exec(`CREATE INDEX IF NOT EXISTS idx_memories_created ON memories(created_at)`)
  db.exec(`CREATE INDEX IF NOT EXISTS idx_memories_importance ON memories(importance)`)

  db.exec(`
    CREATE TABLE IF NOT EXISTS twin_profile (
      id TEXT PRIMARY KEY,
      personality_traits TEXT NOT NULL DEFAULT '{}',
      behavior_patterns TEXT NOT NULL DEFAULT '[]',
      motivation_drivers TEXT NOT NULL DEFAULT '[]',
      blind_spots TEXT NOT NULL DEFAULT '[]',
      growth_score REAL NOT NULL DEFAULT 0,
      evidence_count INTEGER NOT NULL DEFAULT 0,
      confidence REAL NOT NULL DEFAULT 0,
      updated_at INTEGER NOT NULL
    )
  `)

  db.exec(`
    CREATE TABLE IF NOT EXISTS timeline_entries (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      period TEXT NOT NULL,
      type TEXT NOT NULL,
      significance REAL NOT NULL DEFAULT 0.5,
      tags TEXT NOT NULL DEFAULT '[]',
      evidence_ids TEXT NOT NULL DEFAULT '[]',
      created_at INTEGER NOT NULL
    )
  `)

  db.exec(`CREATE INDEX IF NOT EXISTS idx_timeline_period ON timeline_entries(period)`)

  db.exec(`
    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'active',
      phase TEXT NOT NULL DEFAULT 'ideation',
      excitement_score REAL NOT NULL DEFAULT 0.5,
      phase_history TEXT NOT NULL DEFAULT '[]',
      tags TEXT NOT NULL DEFAULT '[]',
      started_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      ended_at INTEGER
    )
  `)

  db.exec(`CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status)`)

  db.exec(`
    CREATE TABLE IF NOT EXISTS kg_nodes (
      id TEXT PRIMARY KEY,
      label TEXT NOT NULL,
      type TEXT NOT NULL,
      weight REAL NOT NULL DEFAULT 1.0,
      metadata TEXT NOT NULL DEFAULT '{}',
      created_at INTEGER NOT NULL
    )
  `)

  db.exec(`
    CREATE TABLE IF NOT EXISTS kg_edges (
      id TEXT PRIMARY KEY,
      source_id TEXT NOT NULL,
      target_id TEXT NOT NULL,
      relation TEXT NOT NULL,
      weight REAL NOT NULL DEFAULT 1.0
    )
  `)

  db.exec(`CREATE INDEX IF NOT EXISTS idx_kg_edges_source ON kg_edges(source_id)`)
  db.exec(`CREATE INDEX IF NOT EXISTS idx_kg_edges_target ON kg_edges(target_id)`)

  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    )
  `)

  // Seed default twin profile if absent
  const existing = db.prepare('SELECT id FROM twin_profile WHERE id = ?').get('default')
  if (!existing) {
    db.prepare(`
      INSERT INTO twin_profile (id, personality_traits, behavior_patterns, motivation_drivers, blind_spots, growth_score, evidence_count, confidence, updated_at)
      VALUES (?, '{}', '[]', '[]', '[]', 0, 0, 0, ?)
    `).run('default', Date.now())
  }
}
