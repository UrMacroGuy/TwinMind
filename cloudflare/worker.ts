/**
 * TwinMind Cloudflare Worker
 * Free persistent backend: Cloudflare D1 (SQLite) + Workers.
 *
 * Free tier: 100k requests/day, 5 GB D1 storage, 25 M row reads/day.
 *
 * Deploy:
 *   npm install -g wrangler
 *   wrangler d1 create twinmind-db
 *   wrangler d1 execute twinmind-db --file=cloudflare/d1-schema.sql
 *   wrangler deploy cloudflare/worker.ts
 */

export interface Env {
  DB: D1Database
}

// ── CORS ──────────────────────────────────────────────────────────────────────

const CORS_HEADERS = {
  'Access-Control-Allow-Origin':  '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-Session-Id',
}

function cors() {
  return new Response(null, { status: 204, headers: CORS_HEADERS })
}

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...CORS_HEADERS },
  })
}

function err(msg: string, status = 400) {
  return json({ error: msg }, status)
}

// ── Session ID helper ────────────────────────────────────────────────────────

function getSession(req: Request, url: URL): string {
  return req.headers.get('X-Session-Id') ?? url.searchParams.get('session_id') ?? ''
}

// ── Router ────────────────────────────────────────────────────────────────────

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') return cors()

    const url    = new URL(request.url)
    const path   = url.pathname.replace(/\/$/, '')   // strip trailing slash
    const method = request.method
    const sid    = getSession(request, url)

    // ── Memories ─────────────────────────────────────────────────────────────

    if (path === '/api/memories') {
      if (method === 'GET') {
        if (!sid) return err('session_id required')
        const rows = await env.DB.prepare(
          'SELECT * FROM memories WHERE session_id = ? ORDER BY created_at DESC'
        ).bind(sid).all()
        return json(rows.results)
      }

      if (method === 'POST') {
        const b = await request.json() as Record<string, unknown>
        if (!b.session_id || !b.id) return err('session_id and id required')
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
        `).bind(
          b.id, b.session_id, b.content ?? '', b.type ?? 'note',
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
        const fields: string[] = []
        const vals:   unknown[] = []
        const allowed = ['content','type','importance','emotion_score','confidence',
                         'tags','linked_memory_ids','metadata','updated_at']
        for (const k of allowed) {
          if (k in b) { fields.push(`${k}=?`); vals.push(b[k]) }
        }
        if (fields.length === 0) return err('nothing to update')
        vals.push(id)
        await env.DB.prepare(
          `UPDATE memories SET ${fields.join(', ')} WHERE id=?`
        ).bind(...vals).run()
        return json({ ok: true })
      }

      if (method === 'DELETE') {
        await env.DB.prepare('DELETE FROM memories WHERE id=?').bind(id).run()
        return json({ ok: true })
      }
    }

    // POST /api/memories/link  { session_id, from_id, to_id }
    if (path === '/api/memories/link' && method === 'POST') {
      const b = await request.json() as { from_id: string; to_id: string }
      // Append to_id into linked_memory_ids JSON array
      const row = await env.DB.prepare(
        'SELECT linked_memory_ids FROM memories WHERE id=?'
      ).bind(b.from_id).first<{ linked_memory_ids: string }>()
      if (!row) return err('memory not found', 404)
      const ids: string[] = JSON.parse(row.linked_memory_ids ?? '[]')
      if (!ids.includes(b.to_id)) ids.push(b.to_id)
      await env.DB.prepare(
        'UPDATE memories SET linked_memory_ids=? WHERE id=?'
      ).bind(JSON.stringify(ids), b.from_id).run()
      return json({ ok: true })
    }

    // ── Projects ──────────────────────────────────────────────────────────────

    if (path === '/api/projects') {
      if (method === 'GET') {
        if (!sid) return err('session_id required')
        const rows = await env.DB.prepare(
          'SELECT * FROM projects WHERE session_id = ? ORDER BY updated_at DESC'
        ).bind(sid).all()
        return json(rows.results)
      }
      if (method === 'POST') {
        const b = await request.json() as Record<string, unknown>
        await env.DB.prepare(`
          INSERT INTO projects
            (id, session_id, name, description, status, phase, excitement_score,
             phase_history, tags, started_at, updated_at, ended_at)
          VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
        `).bind(
          b.id, b.session_id, b.name ?? '', b.description ?? '',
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
        const fields: string[] = []
        const vals: unknown[]  = []
        const allowed = ['name','description','status','phase','excitement_score',
                         'phase_history','tags','updated_at','ended_at']
        for (const k of allowed) {
          if (k in b) { fields.push(`${k}=?`); vals.push(b[k]) }
        }
        if (fields.length === 0) return err('nothing to update')
        vals.push(id)
        await env.DB.prepare(
          `UPDATE projects SET ${fields.join(', ')} WHERE id=?`
        ).bind(...vals).run()
        return json({ ok: true })
      }
      if (method === 'DELETE') {
        await env.DB.prepare('DELETE FROM projects WHERE id=?').bind(id).run()
        return json({ ok: true })
      }
    }

    // ── Twin Profile ──────────────────────────────────────────────────────────

    if (path === '/api/twin') {
      if (method === 'GET') {
        if (!sid) return err('session_id required')
        const row = await env.DB.prepare(
          'SELECT * FROM twin_profile WHERE session_id=?'
        ).bind(sid).first()
        return json(row ?? null)
      }
      if (method === 'PUT' || method === 'POST') {
        const b = await request.json() as Record<string, unknown>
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
          b.id ?? b.session_id, b.session_id,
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
        if (!sid) return err('session_id required')
        const rows = await env.DB.prepare(
          'SELECT * FROM timeline_entries WHERE session_id=? ORDER BY period DESC'
        ).bind(sid).all()
        return json(rows.results)
      }
      if (method === 'POST') {
        const b = await request.json() as Record<string, unknown>
        await env.DB.prepare(`
          INSERT INTO timeline_entries
            (id, session_id, title, description, period, type, significance,
             tags, evidence_ids, created_at)
          VALUES (?,?,?,?,?,?,?,?,?,?)
        `).bind(
          b.id, b.session_id, b.title ?? '', b.description ?? '',
          b.period ?? '', b.type ?? 'milestone', b.significance ?? 0.5,
          b.tags ?? '[]', b.evidence_ids ?? '[]', b.created_at ?? Date.now()
        ).run()
        return json({ ok: true })
      }
    }

    // ── Knowledge Graph ────────────────────────────────────────────────────────

    if (path === '/api/graph') {
      if (method === 'GET') {
        if (!sid) return err('session_id required')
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
      await env.DB.prepare(`
        INSERT INTO kg_nodes (id, session_id, label, type, weight, metadata, created_at)
        VALUES (?,?,?,?,?,?,?)
      `).bind(
        b.id, b.session_id, b.label ?? '', b.type ?? 'concept',
        b.weight ?? 1.0, b.metadata ?? '{}', b.created_at ?? Date.now()
      ).run()
      return json({ ok: true })
    }

    if (path === '/api/graph/edges' && method === 'POST') {
      const b = await request.json() as Record<string, unknown>
      await env.DB.prepare(`
        INSERT INTO kg_edges (id, session_id, source_id, target_id, relation, weight)
        VALUES (?,?,?,?,?,?)
      `).bind(
        b.id, b.session_id, b.source_id, b.target_id,
        b.relation ?? 'related', b.weight ?? 1.0
      ).run()
      return json({ ok: true })
    }

    const nodeId = path.match(/^\/api\/graph\/nodes\/([^/]+)$/)
    if (nodeId && method === 'DELETE') {
      const id = nodeId[1]
      await env.DB.prepare('DELETE FROM kg_nodes WHERE id=?').bind(id).run()
      await env.DB.prepare(
        'DELETE FROM kg_edges WHERE source_id=? OR target_id=?'
      ).bind(id, id).run()
      return json({ ok: true })
    }

    // ── KV Store (goals, digests, resolved spots) ─────────────────────────────

    if (path === '/api/kv') {
      if (method === 'GET') {
        if (!sid) return err('session_id required')
        const key = url.searchParams.get('key')
        if (!key) return err('key required')
        const row = await env.DB.prepare(
          'SELECT value FROM kv_store WHERE session_id=? AND key=?'
        ).bind(sid, key).first<{ value: string }>()
        return json(row ? JSON.parse(row.value) : null)
      }
      if (method === 'PUT' || method === 'POST') {
        const b = await request.json() as { session_id: string; key: string; value: unknown }
        await env.DB.prepare(`
          INSERT INTO kv_store (session_id, key, value) VALUES (?,?,?)
          ON CONFLICT(session_id, key) DO UPDATE SET value=excluded.value
        `).bind(b.session_id, b.key, JSON.stringify(b.value)).run()
        return json({ ok: true })
      }
    }

    // ── Health check ──────────────────────────────────────────────────────────

    if (path === '/api/health') {
      return json({ ok: true, ts: Date.now() })
    }

    return json({ error: 'not found' }, 404)
  },
}
