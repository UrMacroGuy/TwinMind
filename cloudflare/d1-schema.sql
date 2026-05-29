-- TwinMind D1 Schema
-- Run once: wrangler d1 execute twinmind-db --file=cloudflare/d1-schema.sql
-- Each row is tagged with session_id so multiple users share the same DB safely.

CREATE TABLE IF NOT EXISTS memories (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  content TEXT NOT NULL,
  type TEXT NOT NULL,
  importance REAL NOT NULL DEFAULT 0.5,
  emotion_score REAL NOT NULL DEFAULT 0,
  confidence REAL NOT NULL DEFAULT 1.0,
  tags TEXT NOT NULL DEFAULT '[]',
  source TEXT NOT NULL DEFAULT 'manual',
  linked_memory_ids TEXT NOT NULL DEFAULT '[]',
  metadata TEXT NOT NULL DEFAULT '{}',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_mem_session  ON memories(session_id);
CREATE INDEX IF NOT EXISTS idx_mem_type     ON memories(session_id, type);
CREATE INDEX IF NOT EXISTS idx_mem_created  ON memories(session_id, created_at);
CREATE INDEX IF NOT EXISTS idx_mem_imp      ON memories(session_id, importance);

CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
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
);
CREATE INDEX IF NOT EXISTS idx_proj_session ON projects(session_id);
CREATE INDEX IF NOT EXISTS idx_proj_status  ON projects(session_id, status);

CREATE TABLE IF NOT EXISTS twin_profile (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  personality_traits TEXT NOT NULL DEFAULT '{}',
  behavior_patterns TEXT NOT NULL DEFAULT '[]',
  motivation_drivers TEXT NOT NULL DEFAULT '[]',
  blind_spots TEXT NOT NULL DEFAULT '[]',
  growth_score REAL NOT NULL DEFAULT 0,
  evidence_count INTEGER NOT NULL DEFAULT 0,
  confidence REAL NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_twin_session ON twin_profile(session_id);

CREATE TABLE IF NOT EXISTS timeline_entries (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  period TEXT NOT NULL,
  type TEXT NOT NULL,
  significance REAL NOT NULL DEFAULT 0.5,
  tags TEXT NOT NULL DEFAULT '[]',
  evidence_ids TEXT NOT NULL DEFAULT '[]',
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_tl_session ON timeline_entries(session_id);

CREATE TABLE IF NOT EXISTS kg_nodes (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  label TEXT NOT NULL,
  type TEXT NOT NULL,
  weight REAL NOT NULL DEFAULT 1.0,
  metadata TEXT NOT NULL DEFAULT '{}',
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_kgn_session ON kg_nodes(session_id);

CREATE TABLE IF NOT EXISTS kg_edges (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  source_id TEXT NOT NULL,
  target_id TEXT NOT NULL,
  relation TEXT NOT NULL,
  weight REAL NOT NULL DEFAULT 1.0
);
CREATE INDEX IF NOT EXISTS idx_kge_session ON kg_edges(session_id);

-- Generic key-value store (goals, digests, resolved blind spots)
CREATE TABLE IF NOT EXISTS kv_store (
  session_id TEXT NOT NULL,
  key TEXT NOT NULL,
  value TEXT NOT NULL,
  PRIMARY KEY (session_id, key)
);

-- ── Accounts ──────────────────────────────────────────────────────────────────
-- Users: username + PBKDF2-hashed password.
-- user.id becomes the session_id for all data tables.
CREATE TABLE IF NOT EXISTS users (
  id            TEXT PRIMARY KEY,          -- UUID, used as session_id in data tables
  username      TEXT UNIQUE NOT NULL COLLATE NOCASE,
  password_hash TEXT NOT NULL,             -- PBKDF2-SHA256, base64
  salt          TEXT NOT NULL,             -- random UUID, base64
  created_at    INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username COLLATE NOCASE);

-- Sessions: opaque tokens that map back to a user.
CREATE TABLE IF NOT EXISTS sessions (
  token      TEXT    PRIMARY KEY,
  user_id    TEXT    NOT NULL REFERENCES users(id),
  username   TEXT    NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL              -- epoch ms; 90-day lifetime
);
CREATE INDEX IF NOT EXISTS idx_sess_user_id ON sessions(user_id);

-- ── Waitlist ──────────────────────────────────────────────────────────────────
-- Emails collected from the landing page "Join Waitlist" form.
-- View: Cloudflare Dashboard → D1 → twinmind-db → Console
--   SELECT * FROM waitlist ORDER BY signed_up_at DESC;
CREATE TABLE IF NOT EXISTS waitlist (
  email        TEXT    PRIMARY KEY COLLATE NOCASE,
  signed_up_at INTEGER NOT NULL,
  source       TEXT    NOT NULL DEFAULT 'landing'   -- landing | other
);
CREATE INDEX IF NOT EXISTS idx_waitlist_ts ON waitlist(signed_up_at DESC);

-- License keys issued to buyers
-- Run: wrangler d1 execute twinmind-db --command "$(cat cloudflare/d1-schema.sql | grep -A20 'CREATE TABLE IF NOT EXISTS licenses')"
CREATE TABLE IF NOT EXISTS licenses (
  key          TEXT    PRIMARY KEY,  -- TWIN-XXXX-XXXX-XXXX-XXXX
  plan         TEXT    NOT NULL,     -- monthly | yearly | lifetime
  email        TEXT    NOT NULL DEFAULT '',
  created_at   INTEGER NOT NULL,
  activated_at INTEGER,              -- null = not yet used
  device_id    TEXT                  -- set on first activation for re-install detection
);
