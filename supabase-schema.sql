-- ─────────────────────────────────────────────────────────────────────────────
-- TwinMind — Supabase Schema
-- Run this once in your Supabase project's SQL editor.
-- https://supabase.com → your project → SQL editor → New query → paste & run
-- ─────────────────────────────────────────────────────────────────────────────

-- Memories table
-- Columns mirror the Electron SQLite schema.
-- `session_id` partitions data per-device (UUID stored in browser localStorage).
CREATE TABLE IF NOT EXISTS memories (
  id                TEXT        NOT NULL,
  session_id        TEXT        NOT NULL,
  content           TEXT        NOT NULL,
  type              TEXT        NOT NULL DEFAULT 'note',
  importance        REAL        NOT NULL DEFAULT 0.5,
  emotion_score     REAL        NOT NULL DEFAULT 0,
  confidence        REAL        NOT NULL DEFAULT 1.0,
  tags              TEXT        NOT NULL DEFAULT '[]',
  source            TEXT        NOT NULL DEFAULT 'manual',
  linked_memory_ids TEXT        NOT NULL DEFAULT '[]',
  metadata          TEXT        NOT NULL DEFAULT '{}',
  created_at        BIGINT      NOT NULL,
  updated_at        BIGINT      NOT NULL,
  PRIMARY KEY (id)
);

CREATE INDEX IF NOT EXISTS idx_memories_session   ON memories (session_id);
CREATE INDEX IF NOT EXISTS idx_memories_created   ON memories (session_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_memories_type      ON memories (session_id, type);

-- Settings table
-- Stores everything else: user goals, weekly digests, resolved blindspots.
-- Value is a JSON-serialised blob.
CREATE TABLE IF NOT EXISTS settings (
  session_id  TEXT  NOT NULL,
  key         TEXT  NOT NULL,
  value       TEXT  NOT NULL,
  PRIMARY KEY (session_id, key)
);

-- ── Row Level Security ────────────────────────────────────────────────────────
-- We use a simple open policy — anyone with the anon key can read/write.
-- The session_id UUID acts as the practical access control for personal data.
-- For production with real users, replace these with auth.uid()-based policies.

ALTER TABLE memories ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "memories_open"  ON memories;
DROP POLICY IF EXISTS "settings_open"  ON settings;

CREATE POLICY "memories_open" ON memories FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "settings_open" ON settings FOR ALL TO anon USING (true) WITH CHECK (true);
