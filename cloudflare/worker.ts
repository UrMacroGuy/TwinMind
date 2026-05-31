/**
 * TwinMind Cloudflare Worker
 * Free persistent backend: Cloudflare D1 (SQLite) + Workers.
 *
 * Authentication:
 *  • Web / Clerk mode  → Authorization: Bearer <clerk_jwt>
 *    The JWT is decoded to extract the Clerk user ID (sub claim).
 *    Optionally verify the JWT signature — see verifyJwt() below.
 *  • Electron / anon   → X-Session-Id: <uuid>  (no JWT)
 *
 * Deploy:
 *   npm install -g wrangler
 *   wrangler d1 create twinmind-db
 *   wrangler d1 execute twinmind-db --file=cloudflare/d1-schema.sql
 *   wrangler deploy cloudflare/worker.ts
 */

export interface Env {
  DB: D1Database
  // Optional: set CLERK_PUBLISHABLE_KEY in wrangler.toml [vars] to enable
  // full JWT signature verification. Leave unset to trust the JWT payload.
  CLERK_PUBLISHABLE_KEY?: string
  // Required for license key management. Set via: wrangler secret put ADMIN_SECRET
  ADMIN_SECRET?: string
}

// ── CORS ──────────────────────────────────────────────────────────────────────

const CORS_HEADERS = {
  'Access-Control-Allow-Origin':  'https://orivane.pages.dev',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-Session-Id, X-Auth-Token, X-Admin-Secret, Authorization',
  'Vary':                         'Origin',
}

// ── Security headers added to every API response ──────────────────────────────

const SECURITY_HEADERS = {
  'X-Content-Type-Options':    'nosniff',
  'X-Frame-Options':           'DENY',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'Content-Security-Policy':   "default-src 'none'",
  'Referrer-Policy':           'no-referrer',
  // Never cache API responses at the edge — prevents stale data and stops
  // scanner traffic from being amplified by Cloudflare's cache
  'Cache-Control':             'no-store',
}

// ── Bot / scanner blocking ─────────────────────────────────────────────────────
// Matches known hostile crawlers (19scan variants, vuln scanners, directory bruteforcers)

const BLOCKED_UA = [
  /19scan/i, /masscan/i, /zgrab/i, /nmap/i, /nikto/i, /sqlmap/i,
  /nuclei/i, /dirbuster/i, /gobuster/i, /wfuzz/i, /hydra/i,
]

function isBotRequest(req: Request): boolean {
  const ua = req.headers.get('User-Agent') ?? ''
  return BLOCKED_UA.some(p => p.test(ua))
}

// ── Request body size guard (256 KB) ──────────────────────────────────────────

const MAX_BODY_BYTES = 256 * 1024

function cors() {
  return new Response(null, { status: 204, headers: CORS_HEADERS })
}

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...CORS_HEADERS, ...SECURITY_HEADERS },
  })
}

function err(msg: string, status = 400) {
  return json({ error: msg }, status)
}

function requireSession(sid: string): Response | null {
  return sid ? null : err('session_id required', 401)
}

function rejectSessionMismatch(body: Record<string, unknown>, sid: string): Response | null {
  const bodySid = body.session_id
  return typeof bodySid === 'string' && bodySid && bodySid !== sid
    ? err('session_id mismatch', 403)
    : null
}

// ── PBKDF2 password helpers ───────────────────────────────────────────────────

const PBKDF2_ITERATIONS = 100_000

async function hashPassword(password: string, salt: string): Promise<string> {
  const enc  = new TextEncoder()
  const key  = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: enc.encode(salt), iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    key, 256
  )
  return btoa(String.fromCharCode(...new Uint8Array(bits)))
}

async function verifyPassword(password: string, salt: string, storedHash: string): Promise<boolean> {
  const hash = await hashPassword(password, salt)
  if (hash.length !== storedHash.length) return false
  let diff = 0
  for (let i = 0; i < hash.length; i++) {
    diff |= hash.charCodeAt(i) ^ storedHash.charCodeAt(i)
  }
  return diff === 0
}

function randomToken(): string {
  const bytes = new Uint8Array(32)
  crypto.getRandomValues(bytes)
  return btoa(String.fromCharCode(...bytes)).replace(/[+/=]/g, c => ({ '+': '-', '/': '_', '=': '' }[c] ?? c))
}

// 90-day session lifetime
const SESSION_TTL_MS = 90 * 24 * 60 * 60 * 1000

// ── License key helpers ───────────────────────────────────────────────────────

const KEY_PATTERN = /^TWIN-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/

function generateKey(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
  const seg   = () => Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join('')
  return `TWIN-${seg()}-${seg()}-${seg()}-${seg()}`
}

// ── JWT helpers ───────────────────────────────────────────────────────────────

/**
 * Decode a JWT and return the payload object (no signature verification).
 * Verification is performed separately by verifyJwt() when needed.
 */
function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const parts = token.split('.')
    if (parts.length !== 3) return null
    // Base64url → base64 → JSON
    const padded = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const json   = atob(padded.padEnd(padded.length + (4 - padded.length % 4) % 4, '='))
    return JSON.parse(json) as Record<string, unknown>
  } catch {
    return null
  }
}

/**
 * Verify a Clerk JWT against the JWKS endpoint derived from the publishable key.
 *
 * SECURITY NOTE: This function performs full RS256 signature verification.
 * Enable it by setting CLERK_PUBLISHABLE_KEY in your wrangler.toml [vars].
 * Without it, any request can spoof a user ID. Fine for solo testing — enable
 * before opening the app to multiple users.
 */
async function verifyClerkJwt(
  token: string,
  publishableKey: string
): Promise<string | null> {
  try {
    // Derive the Clerk Frontend API URL from the publishable key
    // pk_test_xxxxx → base64decode the part after "pk_test_" → clerk frontend API hostname
    const keyPart   = publishableKey.replace(/^pk_(test|live)_/, '')
    const decoded   = atob(keyPart.padEnd(keyPart.length + (4 - keyPart.length % 4) % 4, '='))
    const clerkHost = decoded.replace(/\$$/, '')  // strip trailing $
    const jwksUrl   = `https://${clerkHost}/.well-known/jwks.json`

    // Fetch JWKS
    const jwksRes = await fetch(jwksUrl, { cf: { cacheTtl: 3600 } } as RequestInit)
    if (!jwksRes.ok) return null
    const { keys } = await jwksRes.json() as { keys: JsonWebKey[] }

    // Get key ID from JWT header
    const headerJson = JSON.parse(atob(token.split('.')[0].replace(/-/g, '+').replace(/_/g, '/')))
    const kid: string = headerJson.kid

    const jwk = keys.find((k: JsonWebKey & { kid?: string }) => k.kid === kid)
    if (!jwk) return null

    // Import the public key and verify the signature
    const publicKey = await crypto.subtle.importKey(
      'jwk', jwk,
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false, ['verify']
    )

    const [headerB64, payloadB64, sigB64] = token.split('.')
    const sigBytes = Uint8Array.from(atob(sigB64.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))
    const dataBytes = new TextEncoder().encode(`${headerB64}.${payloadB64}`)

    const valid = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', publicKey, sigBytes, dataBytes)
    if (!valid) return null

    const payload = decodeJwtPayload(token)
    return typeof payload?.sub === 'string' ? payload.sub : null
  } catch {
    return null
  }
}

// ── Session ID resolution ─────────────────────────────────────────────────────

/**
 * Resolve the session/user ID from the request.
 *
 * Priority:
 *  1. Authorization: Bearer <jwt>  — Clerk mode (web / multi-user)
 *     • If CLERK_PUBLISHABLE_KEY is set → full JWT verification
 *     • Otherwise → decode payload only (safe for solo local testing)
 *  2. X-Session-Id header          — Electron / anonymous fallback
 *  3. ?session_id= query param     — last resort
 */
async function resolveUserId(req: Request, url: URL, env: Env): Promise<string> {
  const auth = req.headers.get('Authorization')
  if (auth?.startsWith('Bearer ')) {
    const token = auth.slice(7)

    if (env.CLERK_PUBLISHABLE_KEY) {
      // Full RS256 verification — required when serving multiple users
      const userId = await verifyClerkJwt(token, env.CLERK_PUBLISHABLE_KEY)
      if (userId) return userId
      // JWT present but invalid — reject immediately, do not fall through
      return ''
    } else {
      // No verification key configured — decode payload only.
      // Safe for local solo testing; set CLERK_PUBLISHABLE_KEY before going multi-user.
      const payload = decodeJwtPayload(token)
      if (typeof payload?.sub === 'string' && payload.sub) return payload.sub
    }
  }

  // Fallback: X-Session-Id (Electron or anonymous web)
  return req.headers.get('X-Session-Id') ?? url.searchParams.get('session_id') ?? ''
}

// ── Router ────────────────────────────────────────────────────────────────────

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') return cors()

    // Block known scanner / malicious user agents immediately — no DB hit
    if (isBotRequest(request)) {
      return new Response(null, { status: 444 })
    }

    const url    = new URL(request.url)
    const path   = url.pathname.replace(/\/$/, '')
    const method = request.method

    // Reject oversized request bodies before parsing JSON
    const contentLength = parseInt(request.headers.get('Content-Length') ?? '0', 10)
    if (contentLength > MAX_BODY_BYTES) return err('payload too large', 413)

    const sid    = await resolveUserId(request, url, env)

    // ── Memories ─────────────────────────────────────────────────────────────

    if (path === '/api/memories') {
      if (method === 'GET') {
        if (!sid) return err('session_id required', 401)
        const rows = await env.DB.prepare(
          'SELECT * FROM memories WHERE session_id = ? ORDER BY created_at DESC'
        ).bind(sid).all()
        return json(rows.results)
      }

      if (method === 'POST') {
        const b = await request.json() as Record<string, unknown>
        const sessionError = requireSession(sid) ?? rejectSessionMismatch(b, sid)
        if (sessionError) return sessionError
        if (!b.id) return err('id required')
        await env.DB.prepare(`
          INSERT INTO memories
            (id, session_id, content, type, importance, emotion_score, confidence,
             tags, source, linked_memory_ids, metadata, created_at, updated_at)
          VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)
          ON CONFLICT(id) DO UPDATE SET
            content=excluded.content, type=excluded.type, importance=excluded.importance,
            emotion_score=excluded.emotion_score, confidence=excluded.confidence,
            tags=excluded.tags, linked_memory_ids=excluded.linked_memory_ids,
            metadata=excluded.metadata, updated_at=excluded.updated_at
          WHERE memories.session_id=excluded.session_id
        `).bind(
          b.id, sid, b.content ?? '', b.type ?? 'note',
          b.importance ?? 0.5, b.emotion_score ?? 0, b.confidence ?? 1.0,
          b.tags ?? '[]', b.source ?? 'manual', b.linked_memory_ids ?? '[]',
          b.metadata ?? '{}', b.created_at ?? Date.now(), b.updated_at ?? Date.now()
        ).run()
        return json({ ok: true })
      }
    }

    // PATCH /api/memories/:id
    const memPatch = path.match(/^\/api\/memories\/([^/]+)$/)
    if (memPatch) {
      const id = memPatch[1]

      if (method === 'PATCH' || method === 'PUT') {
        const b = await request.json() as Record<string, unknown>
        const sessionError = requireSession(sid) ?? rejectSessionMismatch(b, sid)
        if (sessionError) return sessionError
        const fields: string[] = []
        const vals:   unknown[] = []
        const allowed = ['content','type','importance','emotion_score','confidence',
                         'tags','linked_memory_ids','metadata','updated_at']
        for (const k of allowed) {
          if (k in b) { fields.push(`${k}=?`); vals.push(b[k]) }
        }
        if (fields.length === 0) return err('nothing to update')
        vals.push(id, sid)
        await env.DB.prepare(
          `UPDATE memories SET ${fields.join(', ')} WHERE id=? AND session_id=?`
        ).bind(...vals).run()
        return json({ ok: true })
      }

      if (method === 'DELETE') {
        const sessionError = requireSession(sid)
        if (sessionError) return sessionError
        await env.DB.prepare('DELETE FROM memories WHERE id=? AND session_id=?').bind(id, sid).run()
        return json({ ok: true })
      }
    }

    // POST /api/memories/link  { session_id, from_id, to_id }
    if (path === '/api/memories/link' && method === 'POST') {
      const b = await request.json() as Record<string, unknown> & { from_id: string; to_id: string }
      const sessionError = requireSession(sid) ?? rejectSessionMismatch(b, sid)
      if (sessionError) return sessionError
      if (!b.from_id || !b.to_id) return err('from_id and to_id required')
      const row = await env.DB.prepare(
        'SELECT linked_memory_ids FROM memories WHERE id=? AND session_id=?'
      ).bind(b.from_id, sid).first<{ linked_memory_ids: string }>()
      if (!row) return err('memory not found', 404)
      const target = await env.DB.prepare(
        'SELECT id FROM memories WHERE id=? AND session_id=?'
      ).bind(b.to_id, sid).first<{ id: string }>()
      if (!target) return err('linked memory not found', 404)
      const ids: string[] = JSON.parse(row.linked_memory_ids ?? '[]')
      if (!ids.includes(b.to_id)) ids.push(b.to_id)
      await env.DB.prepare(
        'UPDATE memories SET linked_memory_ids=? WHERE id=? AND session_id=?'
      ).bind(JSON.stringify(ids), b.from_id, sid).run()
      return json({ ok: true })
    }

    // ── Projects ──────────────────────────────────────────────────────────────

    if (path === '/api/projects') {
      if (method === 'GET') {
        if (!sid) return err('session_id required', 401)
        const rows = await env.DB.prepare(
          'SELECT * FROM projects WHERE session_id = ? ORDER BY updated_at DESC'
        ).bind(sid).all()
        return json(rows.results)
      }
      if (method === 'POST') {
        const b = await request.json() as Record<string, unknown>
        const sessionError = requireSession(sid) ?? rejectSessionMismatch(b, sid)
        if (sessionError) return sessionError
        if (!b.id) return err('id required')
        await env.DB.prepare(`
          INSERT INTO projects
            (id, session_id, name, description, status, phase, excitement_score,
             phase_history, tags, started_at, updated_at, ended_at)
          VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
          ON CONFLICT(id) DO UPDATE SET
            name=excluded.name, description=excluded.description,
            status=excluded.status, phase=excluded.phase,
            excitement_score=excluded.excitement_score,
            phase_history=excluded.phase_history, tags=excluded.tags,
            updated_at=excluded.updated_at, ended_at=excluded.ended_at
          WHERE projects.session_id=excluded.session_id
        `).bind(
          b.id, sid, b.name ?? '', b.description ?? '',
          b.status ?? 'active', b.phase ?? 'ideation', b.excitement_score ?? 0.5,
          b.phase_history ?? '[]', b.tags ?? '[]',
          b.started_at ?? Date.now(), b.updated_at ?? Date.now(), b.ended_at ?? null
        ).run()
        return json({ ok: true })
      }
    }

    const projId = path.match(/^\/api\/projects\/([^/]+)$/)
    if (projId) {
      const id = projId[1]
      if (method === 'PATCH' || method === 'PUT') {
        const b = await request.json() as Record<string, unknown>
        const sessionError = requireSession(sid) ?? rejectSessionMismatch(b, sid)
        if (sessionError) return sessionError
        const fields: string[] = []
        const vals: unknown[]  = []
        const allowed = ['name','description','status','phase','excitement_score',
                         'phase_history','tags','updated_at','ended_at']
        for (const k of allowed) {
          if (k in b) { fields.push(`${k}=?`); vals.push(b[k]) }
        }
        if (fields.length === 0) return err('nothing to update')
        vals.push(id, sid)
        await env.DB.prepare(
          `UPDATE projects SET ${fields.join(', ')} WHERE id=? AND session_id=?`
        ).bind(...vals).run()
        return json({ ok: true })
      }
      if (method === 'DELETE') {
        const sessionError = requireSession(sid)
        if (sessionError) return sessionError
        await env.DB.prepare('DELETE FROM projects WHERE id=? AND session_id=?').bind(id, sid).run()
        return json({ ok: true })
      }
    }

    // ── Twin Profile ──────────────────────────────────────────────────────────

    if (path === '/api/twin') {
      if (method === 'GET') {
        if (!sid) return err('session_id required', 401)
        const row = await env.DB.prepare(
          'SELECT * FROM twin_profile WHERE session_id=?'
        ).bind(sid).first()
        return json(row ?? null)
      }
      if (method === 'PUT' || method === 'POST') {
        const b = await request.json() as Record<string, unknown>
        const sessionError = requireSession(sid) ?? rejectSessionMismatch(b, sid)
        if (sessionError) return sessionError
        await env.DB.prepare(`
          INSERT INTO twin_profile
            (id, session_id, personality_traits, behavior_patterns, motivation_drivers,
             blind_spots, growth_score, evidence_count, confidence, updated_at)
          VALUES (?,?,?,?,?,?,?,?,?,?)
          ON CONFLICT(session_id) DO UPDATE SET
            personality_traits=excluded.personality_traits,
            behavior_patterns=excluded.behavior_patterns,
            motivation_drivers=excluded.motivation_drivers,
            blind_spots=excluded.blind_spots,
            growth_score=excluded.growth_score,
            evidence_count=excluded.evidence_count,
            confidence=excluded.confidence,
            updated_at=excluded.updated_at
        `).bind(
          b.id ?? sid, sid,
          b.personality_traits ?? '{}', b.behavior_patterns ?? '[]',
          b.motivation_drivers ?? '[]', b.blind_spots ?? '[]',
          b.growth_score ?? 0, b.evidence_count ?? 0,
          b.confidence ?? 0, b.updated_at ?? Date.now()
        ).run()
        return json({ ok: true })
      }
    }

    // ── Timeline ──────────────────────────────────────────────────────────────

    if (path === '/api/timeline') {
      if (method === 'GET') {
        if (!sid) return err('session_id required', 401)
        const rows = await env.DB.prepare(
          'SELECT * FROM timeline_entries WHERE session_id=? ORDER BY period DESC'
        ).bind(sid).all()
        return json(rows.results)
      }
      if (method === 'POST') {
        const b = await request.json() as Record<string, unknown>
        const sessionError = requireSession(sid) ?? rejectSessionMismatch(b, sid)
        if (sessionError) return sessionError
        if (!b.id) return err('id required')
        await env.DB.prepare(`
          INSERT INTO timeline_entries
            (id, session_id, title, description, period, type, significance,
             tags, evidence_ids, created_at)
          VALUES (?,?,?,?,?,?,?,?,?,?)
          ON CONFLICT(id) DO UPDATE SET
            title=excluded.title, description=excluded.description,
            period=excluded.period, type=excluded.type,
            significance=excluded.significance, tags=excluded.tags,
            evidence_ids=excluded.evidence_ids
          WHERE timeline_entries.session_id=excluded.session_id
        `).bind(
          b.id, sid, b.title ?? '', b.description ?? '',
          b.period ?? '', b.type ?? 'milestone', b.significance ?? 0.5,
          b.tags ?? '[]', b.evidence_ids ?? '[]', b.created_at ?? Date.now()
        ).run()
        return json({ ok: true })
      }
    }

    // ── Knowledge Graph ────────────────────────────────────────────────────────

    if (path === '/api/graph') {
      if (method === 'GET') {
        if (!sid) return err('session_id required', 401)
        const nodes = await env.DB.prepare(
          'SELECT * FROM kg_nodes WHERE session_id=?'
        ).bind(sid).all()
        const edges = await env.DB.prepare(
          'SELECT * FROM kg_edges WHERE session_id=?'
        ).bind(sid).all()
        return json({ nodes: nodes.results, edges: edges.results })
      }
    }

    if (path === '/api/graph/nodes' && method === 'POST') {
      const b = await request.json() as Record<string, unknown>
      const sessionError = requireSession(sid) ?? rejectSessionMismatch(b, sid)
      if (sessionError) return sessionError
      if (!b.id) return err('id required')
      await env.DB.prepare(`
        INSERT INTO kg_nodes (id, session_id, label, type, weight, metadata, created_at)
        VALUES (?,?,?,?,?,?,?)
        ON CONFLICT(id) DO UPDATE SET
          label=excluded.label, type=excluded.type, weight=excluded.weight,
          metadata=excluded.metadata
        WHERE kg_nodes.session_id=excluded.session_id
      `).bind(
        b.id, sid, b.label ?? '', b.type ?? 'concept',
        b.weight ?? 1.0, b.metadata ?? '{}', b.created_at ?? Date.now()
      ).run()
      return json({ ok: true })
    }

    if (path === '/api/graph/edges' && method === 'POST') {
      const b = await request.json() as Record<string, unknown>
      const sessionError = requireSession(sid) ?? rejectSessionMismatch(b, sid)
      if (sessionError) return sessionError
      if (!b.id || !b.source_id || !b.target_id) return err('id, source_id and target_id required')
      await env.DB.prepare(`
        INSERT INTO kg_edges (id, session_id, source_id, target_id, relation, weight)
        VALUES (?,?,?,?,?,?)
        ON CONFLICT(id) DO UPDATE SET
          source_id=excluded.source_id, target_id=excluded.target_id,
          relation=excluded.relation, weight=excluded.weight
        WHERE kg_edges.session_id=excluded.session_id
      `).bind(
        b.id, sid, b.source_id, b.target_id,
        b.relation ?? 'related', b.weight ?? 1.0
      ).run()
      return json({ ok: true })
    }

    const nodeId = path.match(/^\/api\/graph\/nodes\/([^/]+)$/)
    if (nodeId && method === 'DELETE') {
      const sessionError = requireSession(sid)
      if (sessionError) return sessionError
      const id = nodeId[1]
      await env.DB.prepare('DELETE FROM kg_nodes WHERE id=? AND session_id=?').bind(id, sid).run()
      await env.DB.prepare(
        'DELETE FROM kg_edges WHERE session_id=? AND (source_id=? OR target_id=?)'
      ).bind(sid, id, id).run()
      return json({ ok: true })
    }

    // ── KV Store (goals, digests, resolved spots) ─────────────────────────────

    if (path === '/api/kv') {
      if (method === 'GET') {
        if (!sid) return err('session_id required', 401)
        const key = url.searchParams.get('key')
        if (!key) return err('key required')
        const row = await env.DB.prepare(
          'SELECT value FROM kv_store WHERE session_id=? AND key=?'
        ).bind(sid, key).first<{ value: string }>()
        return json(row ? JSON.parse(row.value) : null)
      }
      if (method === 'PUT' || method === 'POST') {
        const b = await request.json() as Record<string, unknown> & { key: string; value: unknown }
        const sessionError = requireSession(sid) ?? rejectSessionMismatch(b, sid)
        if (sessionError) return sessionError
        if (!b.key) return err('key required')
        await env.DB.prepare(`
          INSERT INTO kv_store (session_id, key, value) VALUES (?,?,?)
          ON CONFLICT(session_id, key) DO UPDATE SET value=excluded.value
        `).bind(sid, b.key, JSON.stringify(b.value)).run()
        return json({ ok: true })
      }
    }

    // ── Health check ──────────────────────────────────────────────────────────

    if (path === '/api/health') {
      return json({ ok: true, ts: Date.now() })
    }

    // ── Waitlist ───────────────────────────────────────────────────────────────
    // POST /api/waitlist  { email, source? }   — public, no auth required
    // GET  /api/waitlist                       — admin only (X-Admin-Secret)

    if (path === '/api/waitlist') {
      if (method === 'POST') {
        const b = await request.json() as { email?: string; source?: string }
        const email = (b.email ?? '').trim().toLowerCase()
        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          return err('Valid email required')
        }
        await env.DB.prepare(`
          INSERT INTO waitlist (email, signed_up_at, source)
          VALUES (?, ?, ?)
          ON CONFLICT(email) DO NOTHING
        `).bind(email, Date.now(), b.source ?? 'landing').run()
        return json({ ok: true })
      }

      if (method === 'GET') {
        const secret = request.headers.get('X-Admin-Secret')
        if (!secret || secret !== env.ADMIN_SECRET) return err('Unauthorized', 401)
        const rows = await env.DB.prepare(
          'SELECT email, signed_up_at, source FROM waitlist ORDER BY signed_up_at DESC'
        ).all()
        return json({ count: rows.results.length, emails: rows.results })
      }
    }

    // ── Auth: register ────────────────────────────────────────────────────────
    // POST /api/auth/register  { username, password }
    // → { ok, token, user_id, username }

    if (path === '/api/auth/register' && method === 'POST') {
      const b = await request.json() as { username?: string; password?: string }
      const username = (b.username ?? '').trim()
      const password = b.password ?? ''

      if (!username || username.length < 3)
        return json({ ok: false, error: 'Username must be at least 3 characters' })
      if (!/^[a-zA-Z0-9 _.-]+$/.test(username))
        return json({ ok: false, error: 'Username may only contain letters, numbers, spaces, _ . -' })
      if (!password || password.length < 6)
        return json({ ok: false, error: 'Password must be at least 6 characters' })

      // Check uniqueness
      const existing = await env.DB.prepare('SELECT id FROM users WHERE username=? COLLATE NOCASE').bind(username).first()
      if (existing) return json({ ok: false, error: 'Username is already taken' })

      const id   = crypto.randomUUID()
      const salt = crypto.randomUUID()
      const hash = await hashPassword(password, salt)
      const now  = Date.now()

      await env.DB.prepare(
        'INSERT INTO users (id, username, password_hash, salt, created_at) VALUES (?,?,?,?,?)'
      ).bind(id, username, hash, salt, now).run()

      const token     = randomToken()
      const expiresAt = now + SESSION_TTL_MS
      await env.DB.prepare(
        'INSERT INTO sessions (token, user_id, username, created_at, expires_at) VALUES (?,?,?,?,?)'
      ).bind(token, id, username, now, expiresAt).run()

      return json({ ok: true, token, user_id: id, username })
    }

    // ── Auth: login ───────────────────────────────────────────────────────────
    // POST /api/auth/login  { username, password }
    // → { ok, token, user_id, username }

    if (path === '/api/auth/login' && method === 'POST') {
      const b = await request.json() as { username?: string; password?: string }
      const username = (b.username ?? '').trim()
      const password = b.password ?? ''

      type UserRow = { id: string; password_hash: string; salt: string }
      const user = await env.DB.prepare(
        'SELECT id, password_hash, salt FROM users WHERE username=? COLLATE NOCASE'
      ).bind(username).first<UserRow>()

      if (!user) return json({ ok: false, error: 'Invalid username or password' })

      const valid = await verifyPassword(password, user.salt, user.password_hash)
      if (!valid) return json({ ok: false, error: 'Invalid username or password' })

      const token     = randomToken()
      const now       = Date.now()
      const expiresAt = now + SESSION_TTL_MS
      await env.DB.prepare(
        'INSERT INTO sessions (token, user_id, username, created_at, expires_at) VALUES (?,?,?,?,?)'
      ).bind(token, user.id, username, now, expiresAt).run()

      return json({ ok: true, token, user_id: user.id, username })
    }

    // ── Auth: verify token ────────────────────────────────────────────────────
    // GET /api/auth/me
    // Header: X-Auth-Token: <token>
    // → { ok, user_id, username }

    if (path === '/api/auth/me' && method === 'GET') {
      const token = request.headers.get('X-Auth-Token') ?? ''
      if (!token) return json({ ok: false, error: 'No token' }, 401)

      type SessionRow = { user_id: string; username: string; expires_at: number }
      const session = await env.DB.prepare(
        'SELECT user_id, username, expires_at FROM sessions WHERE token=?'
      ).bind(token).first<SessionRow>()

      if (!session) return json({ ok: false, error: 'Invalid token' }, 401)
      if (session.expires_at < Date.now()) {
        await env.DB.prepare('DELETE FROM sessions WHERE token=?').bind(token).run()
        return json({ ok: false, error: 'Session expired' }, 401)
      }

      return json({ ok: true, user_id: session.user_id, username: session.username })
    }

    // ── Auth: logout ──────────────────────────────────────────────────────────
    // POST /api/auth/logout
    // Header: X-Auth-Token: <token>

    if (path === '/api/auth/logout' && method === 'POST') {
      const token = request.headers.get('X-Auth-Token') ?? ''
      if (token) await env.DB.prepare('DELETE FROM sessions WHERE token=?').bind(token).run()
      return json({ ok: true })
    }

    // ── License: admin key creation ───────────────────────────────────────────
    // POST /api/admin/keys  { plan, email? }
    // Header: X-Admin-Secret: <ADMIN_SECRET>
    // Returns: { key, plan }

    if (path === '/api/admin/keys' && method === 'POST') {
      const secret = request.headers.get('X-Admin-Secret')
      if (!secret || secret !== env.ADMIN_SECRET) return err('Unauthorized', 401)

      const b = await request.json() as { plan?: string; email?: string }
      const VALID_PLANS = ['monthly', 'yearly', 'lifetime']
      if (!b.plan || !VALID_PLANS.includes(b.plan)) {
        return err('plan must be monthly | yearly | lifetime')
      }

      const key = generateKey()
      await env.DB.prepare(
        'INSERT INTO licenses (key, plan, email, created_at) VALUES (?, ?, ?, ?)'
      ).bind(key, b.plan, b.email ?? '', Date.now()).run()

      return json({ key, plan: b.plan })
    }

    // ── License: activate a key ────────────────────────────────────────────────
    // POST /api/keys/activate  { key, device_id? }
    // Returns: { ok, plan? } or { ok: false, reason }

    if (path === '/api/keys/activate' && method === 'POST') {
      const b = await request.json() as { key?: string; device_id?: string }
      const key = (b.key ?? '').trim().toUpperCase()

      if (!KEY_PATTERN.test(key)) {
        return json({ ok: false, reason: 'Invalid key format. Expected TWIN-XXXX-XXXX-XXXX-XXXX.' })
      }

      type LicenseRow = { plan: string; activated_at: number | null; device_id: string | null }
      const row = await env.DB.prepare(
        'SELECT plan, activated_at, device_id FROM licenses WHERE key = ?'
      ).bind(key).first<LicenseRow>()

      if (!row) {
        return json({ ok: false, reason: 'Key not found. Double-check or contact pratyushdave80@gmail.com' })
      }

      if (row.activated_at !== null) {
        // Same device re-activating (e.g. after a reinstall) — allow it
        if (b.device_id && row.device_id === b.device_id) {
          return json({ ok: true, plan: row.plan })
        }
        return json({ ok: false, reason: 'This key has already been activated on another device. Contact pratyushdave80@gmail.com for a replacement.' })
      }

      await env.DB.prepare(
        'UPDATE licenses SET activated_at = ?, device_id = ? WHERE key = ?'
      ).bind(Date.now(), b.device_id ?? null, key).run()

      return json({ ok: true, plan: row.plan })
    }

    return json({ error: 'not found' }, 404)
  },
}
