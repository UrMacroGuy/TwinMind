/**
 * Cloudflare-backed web API for TwinMind.
 *
 * HOW IT WORKS
 * ─────────────────────────────────────────────────────────────────────────────
 * • All memories and settings are stored in Cloudflare D1 (free SQLite on the edge).
 * • A session_id (UUID in localStorage) tags each user's data — no signup needed.
 * • On startup all data is fetched from the Worker and loaded into a local sql.js DB.
 *   This lets every inference/analysis feature work unchanged (they read from sql.js).
 * • Writes go to BOTH local sql.js AND the Cloudflare Worker so they stay in sync.
 * • Memories survive browser clearing, page reloads, and work across devices.
 *
 * SETUP (free, ~5 min)
 * ─────────────────────────────────────────────────────────────────────────────
 * 1. npm install -g wrangler
 * 2. wrangler login
 * 3. wrangler d1 create twinmind-db   ← copy the database_id into wrangler.toml
 * 4. wrangler d1 execute twinmind-db --file=cloudflare/d1-schema.sql
 * 5. wrangler deploy cloudflare/worker.ts
 * 6. Copy the worker URL (e.g. https://twinmind-api.YOUR-SUBDOMAIN.workers.dev)
 * 7. Add VITE_CF_WORKER_URL=<that URL> to your Vercel / Cloudflare Pages env vars
 */

import { v4 as uuid } from 'uuid'
import { initBrowserDb, persistBrowserDb } from './browserDb'
import { initSchema } from '../../../backend/database/schema'
import { MemoryRepository } from '../../../backend/repositories/MemoryRepository'
import { TwinRepository } from '../../../backend/repositories/TwinRepository'
import { TimelineRepository } from '../../../backend/repositories/TimelineRepository'
import { ProjectRepository } from '../../../backend/repositories/ProjectRepository'
import { InferenceEngine } from '../../../backend/services/InferenceEngine'
import { BlindSpotDetector } from '../../../backend/services/BlindSpotDetector'
import { TimelineService } from '../../../backend/services/TimelineService'
import { GoalAnalyzer } from '../../../backend/services/GoalAnalyzer'
import { DigestService } from '../../../backend/services/DigestService'
import { GraphBuilder } from '../../../backend/services/GraphBuilder'
import { ContentAnalyzer } from '../../../backend/services/ContentAnalyzer'
import { AIAnalyzer } from '../../../backend/services/AIAnalyzer'
import { TwinAgent } from '../../../backend/agents/TwinAgent'
import { NVIDIA_API_KEY_STORAGE_KEY } from '../../../shared/constants'
import type {
  CreateMemoryInput, MemoryFilter, UpdateMemoryInput,
  CreateProjectInput, UpdateProjectInput,
  CreateTimelineInput, CreateNodeInput, CreateEdgeInput,
  Memory, MemoryType, TwinProfile,
  ResolvedBlindSpot, WeeklyDigest, UserGoal, UserGoalUpdate
} from '../../../shared/types'
import type { TwinMindAPI } from '../../../preload/index'

// ── Session ID ────────────────────────────────────────────────────────────────
// If a Clerk userId is provided (cross-device auth), it is used as the session_id
// so the user's data follows them to any device. Otherwise falls back to a
// persistent UUID stored in localStorage (anonymous, single-device).

let _resolvedSessionId: string | null = null

function resolveSessionId(userId?: string): string {
  if (userId) {
    // Clerk user — stable across devices
    _resolvedSessionId = userId
    return userId
  }
  if (_resolvedSessionId) return _resolvedSessionId
  const key = 'tm:cf_session_id'
  let id = localStorage.getItem(key)
  if (!id) { id = uuid(); localStorage.setItem(key, id) }
  _resolvedSessionId = id
  return id
}

function getSessionId(): string {
  return _resolvedSessionId ?? resolveSessionId()
}

// ── Worker fetch helper ───────────────────────────────────────────────────────

async function cfFetch(
  baseUrl: string,
  path: string,
  options: RequestInit = {}
): Promise<unknown> {
  const sid = getSessionId()
  const url = new URL(path, baseUrl)

  const res = await fetch(url.toString(), {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'X-Session-Id': sid,
      ...(options.headers ?? {})
    }
  })

  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`CF Worker ${res.status}: ${text.slice(0, 200)}`)
  }

  return res.json()
}

// ── Row ↔ Memory conversions ──────────────────────────────────────────────────

interface MemRow {
  id: string; session_id: string; content: string; type: string
  importance: number; emotion_score: number; confidence: number
  tags: string; source: string; linked_memory_ids: string
  metadata: string; created_at: number; updated_at: number
}

function rowToMemory(r: MemRow): Memory {
  return {
    id: r.id, content: r.content, type: r.type as MemoryType,
    importance: r.importance, emotionScore: r.emotion_score,
    confidence: r.confidence, tags: JSON.parse(r.tags || '[]'),
    source: r.source, linkedMemoryIds: JSON.parse(r.linked_memory_ids || '[]'),
    metadata: JSON.parse(r.metadata || '{}'),
    createdAt: r.created_at, updatedAt: r.updated_at,
  }
}

function memoryToRow(sid: string, m: CreateMemoryInput & { id?: string }): Record<string, unknown> {
  const now = Date.now()
  return {
    id: m.id ?? uuid(), session_id: sid,
    content: m.content, type: m.type,
    importance: m.importance ?? 0.5,
    emotion_score: (m as Memory).emotionScore ?? 0,
    confidence: (m as Memory).confidence ?? 1.0,
    tags: JSON.stringify((m as Memory).tags ?? []),
    source: (m as Memory).source ?? 'manual',
    linked_memory_ids: JSON.stringify((m as Memory).linkedMemoryIds ?? []),
    metadata: JSON.stringify((m as Memory).metadata ?? {}),
    created_at: (m as Memory).createdAt ?? now,
    updated_at: now,
  }
}

// ── Build API ─────────────────────────────────────────────────────────────────

export async function buildCloudflareApi(workerUrl: string, userId?: string): Promise<TwinMindAPI> {
  const sid = resolveSessionId(userId)

  // 1. Init local sql.js as inference cache (same as webApi.ts)
  const db = await initBrowserDb()
  initSchema(db)

  const memRepo      = new MemoryRepository(db)
  const twinRepo     = new TwinRepository(db)
  const timelineRepo = new TimelineRepository(db)
  const projectRepo  = new ProjectRepository(db)

  const contentAnalyzer = new ContentAnalyzer()
  const aiAnalyzer      = new AIAnalyzer()

  const envKey       = (import.meta as unknown as { env: Record<string,string> }).env?.VITE_NVIDIA_KEY ?? ''
  const webStoredKey = envKey || (localStorage.getItem(NVIDIA_API_KEY_STORAGE_KEY) ?? '')
  if (webStoredKey) aiAnalyzer.configure(webStoredKey)

  const inferenceEngine   = new InferenceEngine(memRepo, twinRepo, projectRepo, aiAnalyzer)
  const blindSpotDetector = new BlindSpotDetector()
  const timelineService   = new TimelineService(timelineRepo)
  const goalAnalyzer      = new GoalAnalyzer()
  const digestService     = new DigestService()
  const graphBuilder      = new GraphBuilder(db)
  const twinAgent         = new TwinAgent(inferenceEngine.embeddingService)
  if (webStoredKey) twinAgent.setNvidiaConfig({ apiKey: webStoredKey, enabled: true })

  // 2. Bootstrap: pull all data from Cloudflare into local sql.js
  const cf = (path: string, opts?: RequestInit) => cfFetch(workerUrl, path, opts)

  try {
    const [remoteMems, remoteProjs, remoteTwin, remoteTl, remoteGraph] = await Promise.allSettled([
      cf(`/api/memories?session_id=${sid}`),
      cf(`/api/projects?session_id=${sid}`),
      cf(`/api/twin?session_id=${sid}`),
      cf(`/api/timeline?session_id=${sid}`),
      cf(`/api/graph?session_id=${sid}`),
    ])

    // Load memories — use the CF row id directly so we never re-duplicate on reload
    if (remoteMems.status === 'fulfilled' && Array.isArray(remoteMems.value)) {
      for (const row of remoteMems.value as MemRow[]) {
        try {
          db.prepare(`
            INSERT OR IGNORE INTO memories
              (id, content, type, importance, emotion_score, confidence,
               tags, source, linked_memory_ids, metadata, created_at, updated_at)
            VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
          `).run(
            row.id, row.content ?? '', row.type ?? 'note',
            row.importance ?? 0.5, row.emotion_score ?? 0, row.confidence ?? 1.0,
            row.tags ?? '[]', row.source ?? 'manual',
            row.linked_memory_ids ?? '[]', row.metadata ?? '{}',
            row.created_at ?? Date.now(), row.updated_at ?? Date.now()
          )
        } catch { /* skip rows that fail (e.g. schema mismatch) */ }
      }
    }

    // Load projects
    if (remoteProjs.status === 'fulfilled' && Array.isArray(remoteProjs.value)) {
      for (const p of remoteProjs.value as Record<string, unknown>[]) {
        const existing = db.prepare('SELECT id FROM projects WHERE id=?').get(p.id as string)
        if (!existing) {
          projectRepo.create({
            name: p.name as string, description: (p.description as string) ?? '',
            status: p.status as 'active' | 'completed' | 'abandoned',
            phase: p.phase as string, excitementScore: p.excitement_score as number,
            tags: JSON.parse(p.tags as string || '[]'),
          } as CreateProjectInput)
        }
      }
    }

    // Load twin profile
    if (remoteTwin.status === 'fulfilled' && remoteTwin.value && typeof remoteTwin.value === 'object') {
      const t = remoteTwin.value as Record<string, unknown>
      const existing = db.prepare('SELECT id FROM twin_profile WHERE id=?').get('default')
      if (existing && t.evidence_count) {
        const profile: Partial<TwinProfile> = {
          personalityTraits: JSON.parse(t.personality_traits as string || '{}'),
          behaviorPatterns: JSON.parse(t.behavior_patterns as string || '[]'),
          motivationDrivers: JSON.parse(t.motivation_drivers as string || '[]'),
          blindSpots: JSON.parse(t.blind_spots as string || '[]'),
          growthScore: t.growth_score as number ?? 0,
          evidenceCount: t.evidence_count as number ?? 0,
          confidence: t.confidence as number ?? 0,
        }
        twinRepo.update(profile)
      }
    }

    // Load timeline
    if (remoteTl.status === 'fulfilled' && Array.isArray(remoteTl.value)) {
      for (const e of remoteTl.value as Record<string, unknown>[]) {
        const existing = db.prepare('SELECT id FROM timeline_entries WHERE id=?').get(e.id as string)
        if (!existing) {
          timelineRepo.create({
            title: e.title as string, description: e.description as string,
            period: e.period as string, type: e.type as string,
            significance: e.significance as number,
            tags: JSON.parse(e.tags as string || '[]'),
            evidenceIds: JSON.parse(e.evidence_ids as string || '[]'),
          } as CreateTimelineInput)
        }
      }
    }

    // Load graph
    if (remoteGraph.status === 'fulfilled' && remoteGraph.value && typeof remoteGraph.value === 'object') {
      const g = remoteGraph.value as { nodes?: unknown[]; edges?: unknown[] }
      if (Array.isArray(g.nodes)) {
        for (const n of g.nodes as Record<string,unknown>[]) {
          const exists = db.prepare('SELECT id FROM kg_nodes WHERE id=?').get(n.id as string)
          if (!exists) {
            db.prepare('INSERT INTO kg_nodes (id,label,type,weight,metadata,created_at) VALUES (?,?,?,?,?,?)')
              .run(n.id, n.label, n.type, n.weight ?? 1, n.metadata ?? '{}', n.created_at ?? Date.now())
          }
        }
      }
      if (Array.isArray(g.edges)) {
        for (const e of g.edges as Record<string,unknown>[]) {
          const exists = db.prepare('SELECT id FROM kg_edges WHERE id=?').get(e.id as string)
          if (!exists) {
            db.prepare('INSERT INTO kg_edges (id,source_id,target_id,relation,weight) VALUES (?,?,?,?,?)')
              .run(e.id, e.source_id, e.target_id, e.relation, e.weight ?? 1)
          }
        }
      }
    }

    console.info('[TwinMind] Cloudflare bootstrap complete')
  } catch (e) {
    console.warn('[TwinMind] CF bootstrap error (will use local fallback):', e)
  }

  // Warm inference
  try { await inferenceEngine.recompute() } catch { /**/ }

  // ── Helper: fire-and-forget sync to Cloudflare D1 ────────────────────────
  // Never awaited by callers — CF errors must NOT surface as "Failed to save"
  function syncMemory(m: Memory): Promise<void> {
    return Promise.resolve().then(() => {
      const row = memoryToRow(sid, m as unknown as CreateMemoryInput & { id: string })
      return cf('/api/memories', {
        method: 'POST',
        body: JSON.stringify(row)
      })
    }).catch(e => console.warn('[CF sync memory]', e)).then(() => undefined)
  }

  async function kvGet<T>(key: string): Promise<T | null> {
    try {
      return await cf(`/api/kv?session_id=${sid}&key=${encodeURIComponent(key)}`) as T | null
    } catch { return null }
  }

  async function kvSet(key: string, value: unknown): Promise<void> {
    await cf('/api/kv', {
      method: 'PUT',
      body: JSON.stringify({ session_id: sid, key, value })
    }).catch(e => console.warn('[CF kv set]', e))
  }

  // ── API object ────────────────────────────────────────────────────────────

  const api: TwinMindAPI = {
    memory: {
      create: async (input: CreateMemoryInput) => {
        const enriched: CreateMemoryInput = {
          ...input,
          emotionScore: contentAnalyzer.analyzeEmotion(input.content),
          importance:   contentAnalyzer.analyzeImportance(input.content, input.type),
        }
        const m = memRepo.create(enriched)
        persistBrowserDb()
        syncMemory(m)  // fire-and-forget — CF errors must not fail the local save
        inferenceEngine.recompute().catch(() => {})
        return m
      },
      list: async (filter?: MemoryFilter) => memRepo.findAll(filter),
      search: async (query: string, limit?: number) =>
        inferenceEngine.embeddingService.search(query, memRepo.findAll(), limit ?? 10),
      update: async (id: string, patch: UpdateMemoryInput) => {
        const enrichedPatch = patch.content ? {
          ...patch,
          emotionScore: contentAnalyzer.analyzeEmotion(patch.content),
          importance:   contentAnalyzer.analyzeImportance(patch.content, patch.type ?? 'journal'),
        } : patch
        const m = memRepo.update(id, enrichedPatch)
        persistBrowserDb()
        await cf(`/api/memories/${id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            content: m.content, type: m.type,
            importance: m.importance, emotion_score: m.emotionScore,
            tags: JSON.stringify(m.tags), updated_at: m.updatedAt,
          })
        }).catch(() => {})
        return m
      },
      remove: async (id: string) => {
        memRepo.delete(id)
        persistBrowserDb()
        await cf(`/api/memories/${id}`, { method: 'DELETE' }).catch(() => {})
      },
      link: async (fromId: string, toId: string) => {
        memRepo.link(fromId, toId)
        persistBrowserDb()
        await cf('/api/memories/link', {
          method: 'POST',
          body: JSON.stringify({ session_id: sid, from_id: fromId, to_id: toId })
        }).catch(() => {})
      },
      getIndexerStatus: async () => ({ indexed: 0, total: 0, running: false })
    },

    twin: {
      getProfile: async () => twinRepo.get(),
      recompute: async () => {
        const profile = await inferenceEngine.recompute()
        persistBrowserDb()
        // Sync twin profile to Cloudflare
        await cf('/api/twin', {
          method: 'PUT',
          body: JSON.stringify({
            id: sid, session_id: sid,
            personality_traits: JSON.stringify(profile.personalityTraits),
            behavior_patterns: JSON.stringify(profile.behaviorPatterns),
            motivation_drivers: JSON.stringify(profile.motivationDrivers),
            blind_spots: JSON.stringify(profile.blindSpots),
            growth_score: profile.growthScore,
            evidence_count: profile.evidenceCount,
            confidence: profile.confidence,
            updated_at: Date.now(),
          })
        }).catch(() => {})
        return profile
      },
      getInsights: async () => {
        const profile = await inferenceEngine.recompute()
        return inferenceEngine.generateInsightsAsync(profile, memRepo.findAll())
      },
      refreshInsights: async () => {
        const profile = await inferenceEngine.recompute()
        return inferenceEngine.generateInsightsAsync(profile, memRepo.findAll())
      },
      getThinkingStyle: async () => null,
      chat: async (message, history) =>
        twinAgent.chatWithTwin(message, history, twinRepo.get(), memRepo.findAll())
    },

    inference: {
      simulateFuture: async (scenario) => {
        const profile  = twinRepo.get()
        const memories = memRepo.findAll()
        return twinAgent.simulateFuture(scenario, profile, memories)
      },
      simulatePast: async (scenario, period) => {
        const profile  = twinRepo.get()
        const memories = memRepo.findAll()
        return twinAgent.simulatePast(scenario, period, memories, profile)
      },
      debate: async (topic) => {
        const profile  = twinRepo.get()
        const memories = memRepo.findAll()
        return twinAgent.debate(topic, profile, memories)
      },
      detectBlindSpots: async () => {
        const memories = memRepo.findAll()
        const projects = projectRepo.findAll()
        return blindSpotDetector.detectBlindSpotsWithAI(memories, projects, aiAnalyzer)
      },
      getPatterns: async () => [],
      configureNvidia: async (config) => {
        aiAnalyzer.configure(config.apiKey)
        twinAgent.setNvidiaConfig(config)
        if (config.apiKey) localStorage.setItem(NVIDIA_API_KEY_STORAGE_KEY, config.apiKey)
        return true
      },
    },

    projects: {
      list: async () => projectRepo.findAll(),
      create: async (input: CreateProjectInput) => {
        const p = projectRepo.create(input)
        persistBrowserDb()
        await cf('/api/projects', {
          method: 'POST',
          body: JSON.stringify({
            id: p.id, session_id: sid, name: p.name, description: p.description,
            status: p.status, phase: p.phase, excitement_score: p.excitementScore,
            phase_history: JSON.stringify(p.phaseHistory), tags: JSON.stringify(p.tags),
            started_at: p.startedAt, updated_at: p.updatedAt, ended_at: p.endedAt ?? null,
          })
        }).catch(() => {})
        return p
      },
      update: async (id, patch: UpdateProjectInput) => {
        const p = projectRepo.update(id, patch)
        persistBrowserDb()
        await cf(`/api/projects/${id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            name: p.name, description: p.description, status: p.status,
            phase: p.phase, excitement_score: p.excitementScore,
            phase_history: JSON.stringify(p.phaseHistory),
            tags: JSON.stringify(p.tags), updated_at: p.updatedAt,
            ended_at: p.endedAt ?? null,
          })
        }).catch(() => {})
        return p
      },
      remove: async (id) => {
        projectRepo.delete(id)
        persistBrowserDb()
        await cf(`/api/projects/${id}`, { method: 'DELETE' }).catch(() => {})
      },
      getAnalysis: async () => {
        const projects = projectRepo.findAll()
        const abandoned = projects.filter(p => p.status === 'abandoned')
        const completed = projects.filter(p => p.status === 'completed')
        return {
          totalProjects: projects.length, abandonedCount: abandoned.length,
          completedCount: completed.length, averagePhaseAtAbandon: null,
          mostCommonAbandonPhase: null, patterns: []
        }
      }
    },

    timeline: {
      list: async () => timelineRepo.findAll(),
      create: async (input: CreateTimelineInput) => {
        const t = timelineRepo.create(input)
        persistBrowserDb()
        await cf('/api/timeline', {
          method: 'POST',
          body: JSON.stringify({
            id: t.id, session_id: sid, title: t.title, description: t.description,
            period: t.period, type: t.type, significance: t.significance,
            tags: JSON.stringify(t.tags), evidence_ids: JSON.stringify(t.evidenceIds),
            created_at: t.createdAt,
          })
        }).catch(() => {})
        return t
      },
      getGrowthTrend: async (memories) =>
        timelineService.generateGrowthTrend((memories as Parameters<typeof timelineService.generateGrowthTrend>[0]) || []),
      autoGenerate: async () => {
        const memories = memRepo.findAll()
        const projects = projectRepo.findAll()
        return timelineService.autoGenerate(memories, projects)
      }
    },

    graph: {
      getData: async () => graphBuilder.readGraph(),
      addNode: async (node: CreateNodeInput) => {
        const data = graphBuilder.addManualNode(node.label, node.type)
        persistBrowserDb()
        const n = data.nodes.find(n => n.label === node.label && n.type === node.type)!
        await cf('/api/graph/nodes', {
          method: 'POST',
          body: JSON.stringify({
            id: n.id, session_id: sid, label: n.label, type: n.type,
            weight: n.weight ?? 1, metadata: JSON.stringify(n.metadata ?? {}),
            created_at: Date.now(),
          })
        }).catch(() => {})
        return n
      },
      addEdge: async (edge: CreateEdgeInput) => {
        const id = uuid()
        db.prepare(
          'INSERT INTO kg_edges (id,source_id,target_id,relation,weight) VALUES (?,?,?,?,?)'
        ).run(id, edge.sourceId, edge.targetId, edge.relation, edge.weight ?? 1.0)
        persistBrowserDb()
        await cf('/api/graph/edges', {
          method: 'POST',
          body: JSON.stringify({
            id, session_id: sid, source_id: edge.sourceId, target_id: edge.targetId,
            relation: edge.relation, weight: edge.weight ?? 1.0,
          })
        }).catch(() => {})
        return { id, sourceId: edge.sourceId, targetId: edge.targetId, relation: edge.relation, weight: edge.weight ?? 1.0 }
      },
      removeNode: async (id) => {
        graphBuilder.removeNode(id)
        persistBrowserDb()
        await cf(`/api/graph/nodes/${id}`, { method: 'DELETE' }).catch(() => {})
      },
      rebuild: async () => graphBuilder.readGraph(),
      autoBuild: async () => {
        const memories = memRepo.findAll()
        const projects = projectRepo.findAll()
        const result = graphBuilder.build(memories, projects)
        persistBrowserDb()
        return result
      },
      analyze: async () => ({
        summary: 'AI analysis requires the desktop app.',
        insights: [], dominantTheme: '', orphanedGoals: [], generatedAt: Date.now()
      }),
      explainNode: async (label, type, connected) =>
        `"${label}" is a ${type} node connected to ${connected.length} other elements.`
    },

    blindspots: {
      getResolved: async () => await kvGet<ResolvedBlindSpot[]>('resolved_blind_spots') ?? [],
      resolve: async (spot) => {
        const current = await kvGet<ResolvedBlindSpot[]>('resolved_blind_spots') ?? []
        if (current.some(r => r.title === spot.title)) return current
        const updated = [...current, { ...spot, resolvedAt: Date.now() }] as ResolvedBlindSpot[]
        await kvSet('resolved_blind_spots', updated)
        return updated
      },
      unresolve: async (title) => {
        const current = await kvGet<ResolvedBlindSpot[]>('resolved_blind_spots') ?? []
        const updated = current.filter(r => r.title !== title)
        await kvSet('resolved_blind_spots', updated)
        return updated
      }
    },

    goals: {
      analyze: async () => goalAnalyzer.analyze(memRepo.findAll()),
      userList: async () => await kvGet<UserGoal[]>('user_goals') ?? [],
      userCreate: async (input) => {
        const goals = await kvGet<UserGoal[]>('user_goals') ?? []
        const now = Date.now()
        const g: UserGoal = {
          id: uuid(), title: input.title.trim(), description: input.description?.trim() ?? '',
          targetDate: input.targetDate, status: 'active', progress: 0, updates: [],
          createdAt: now, updatedAt: now
        }
        await kvSet('user_goals', [g, ...goals])
        return g
      },
      userUpdate: async (id, patch) => {
        const goals = await kvGet<UserGoal[]>('user_goals') ?? []
        const idx = goals.findIndex(g => g.id === id)
        if (idx === -1) throw new Error(`Goal ${id} not found`)
        goals[idx] = { ...goals[idx], ...patch, updatedAt: Date.now() } as UserGoal
        await kvSet('user_goals', goals)
        return goals[idx]
      },
      userDelete: async (id) => {
        const goals = ((await kvGet<UserGoal[]>('user_goals')) ?? []).filter(g => g.id !== id)
        await kvSet('user_goals', goals)
        return true
      },
      userAddUpdate: async (goalId, update) => {
        const goals = await kvGet<UserGoal[]>('user_goals') ?? []
        const idx = goals.findIndex(g => g.id === goalId)
        if (idx === -1) throw new Error(`Goal ${goalId} not found`)
        const entry: UserGoalUpdate = {
          id: uuid(), note: update.note.trim(),
          progress: Math.max(0, Math.min(100, update.progress)), createdAt: Date.now()
        }
        goals[idx].updates.unshift(entry)
        goals[idx].progress  = entry.progress
        goals[idx].updatedAt = Date.now()
        if (entry.progress >= 100) goals[idx].status = 'completed'
        await kvSet('user_goals', goals)
        return goals[idx]
      }
    },

    digest: {
      generate: async () => {
        const memories = memRepo.findAll()
        const projects = projectRepo.findAll()
        const digest   = await digestService.generateWithAI(memories, aiAnalyzer)
        const spots    = blindSpotDetector.detectBlindSpots(memories, projects)
        digest.newBlindSpotsCount = spots.length
        const stored  = await kvGet<WeeklyDigest[]>('weekly_digests') ?? []
        const updated = [digest, ...stored.filter(d => d.weekStart !== digest.weekStart)]
          .sort((a, b) => b.generatedAt - a.generatedAt).slice(0, 12)
        await kvSet('weekly_digests', updated)
        return digest
      },
      list: async () => await kvGet<WeeklyDigest[]>('weekly_digests') ?? []
    }
  }

  return api
}
