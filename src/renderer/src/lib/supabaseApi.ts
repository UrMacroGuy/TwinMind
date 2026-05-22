/**
 * Supabase-backed web API for TwinMind.
 *
 * HOW IT WORKS
 * ─────────────────────────────────────────────────────────────────────────────
 * • All memories and settings (goals, digests, blindspots) are stored in a
 *   free Supabase project (PostgreSQL).
 * • A session_id (UUID in localStorage) identifies the user's data.
 *   No sign-up or login required.
 * • On startup all memories are loaded from Supabase into a local sql.js DB.
 *   This lets every inference / analysis feature work unchanged (they all
 *   read from the local sql.js instance).
 * • Writes go to BOTH the local sql.js db AND Supabase so they stay in sync.
 *
 * SETUP (one-time, free)
 * ─────────────────────────────────────────────────────────────────────────────
 * 1. Create a free project at https://supabase.com
 * 2. In the SQL editor, run the contents of supabase-schema.sql
 * 3. Copy the Project URL and anon key from Settings → API
 * 4. Add to Vercel env vars:
 *      VITE_SUPABASE_URL   = https://xxx.supabase.co
 *      VITE_SUPABASE_ANON_KEY = eyJ...
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js'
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
  ResolvedBlindSpot, WeeklyDigest, Memory, MemoryType,
  UserGoal, UserGoalUpdate
} from '../../../shared/types'
import type { TwinMindAPI } from '../../../preload/index'

// ── Session ID ────────────────────────────────────────────────────────────────
// One UUID per browser / device, stored in localStorage.
// All Supabase rows are tagged with this ID so users don't see each other's data.

function getSessionId(): string {
  const key = 'tm:session_id'
  let id = localStorage.getItem(key)
  if (!id) { id = uuid(); localStorage.setItem(key, id) }
  return id
}

// ── Supabase row ↔ Memory conversions ────────────────────────────────────────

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

function memoryToRow(m: Memory, sessionId: string): MemRow {
  return {
    id: m.id, session_id: sessionId, content: m.content, type: m.type,
    importance: m.importance, emotion_score: m.emotionScore,
    confidence: m.confidence, tags: JSON.stringify(m.tags || []),
    source: m.source || 'manual',
    linked_memory_ids: JSON.stringify(m.linkedMemoryIds || []),
    metadata: JSON.stringify(m.metadata || {}),
    created_at: m.createdAt, updated_at: m.updatedAt,
  }
}

// ── Settings helpers (Supabase) ───────────────────────────────────────────────

async function getSupaSetting<T>(
  sb: SupabaseClient, sessionId: string, key: string
): Promise<T | null> {
  const { data } = await sb.from('settings')
    .select('value').eq('session_id', sessionId).eq('key', key).single()
  if (!data) return null
  try { return JSON.parse(data.value) as T } catch { return null }
}

async function setSupaSetting<T>(
  sb: SupabaseClient, sessionId: string, key: string, val: T
): Promise<void> {
  await sb.from('settings').upsert({
    session_id: sessionId, key, value: JSON.stringify(val)
  }, { onConflict: 'session_id,key' })
}

// ── Insert memory into local sql.js preserving the remote ID ─────────────────

function insertLocalMemory(db: import('../../../backend/database/types').SqlDatabase, m: Memory) {
  db.prepare(`
    INSERT OR IGNORE INTO memories
      (id, content, type, importance, emotion_score, confidence, tags,
       source, linked_memory_ids, metadata, created_at, updated_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
  `).run(
    m.id, m.content, m.type, m.importance, m.emotionScore,
    m.confidence, JSON.stringify(m.tags || []),
    m.source || 'manual',
    JSON.stringify(m.linkedMemoryIds || []),
    JSON.stringify(m.metadata || {}),
    m.createdAt, m.updatedAt
  )
}

// ── Main builder ──────────────────────────────────────────────────────────────

export async function buildSupabaseWebApi(): Promise<TwinMindAPI> {
  const SUPABASE_URL      = (import.meta as unknown as { env: Record<string,string> }).env.VITE_SUPABASE_URL
  const SUPABASE_ANON_KEY = (import.meta as unknown as { env: Record<string,string> }).env.VITE_SUPABASE_ANON_KEY

  const sb        = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  const sessionId = getSessionId()

  // ── 1. Init local sql.js ─────────────────────────────────────────────────
  const db = await initBrowserDb()
  initSchema(db)

  // ── 2. Sync memories from Supabase → local sql.js ────────────────────────
  const { data: remoteRows } = await sb
    .from('memories')
    .select('*')
    .eq('session_id', sessionId)
    .order('created_at', { ascending: false })
    .limit(5000)

  for (const row of (remoteRows ?? []) as MemRow[]) {
    insertLocalMemory(db, rowToMemory(row))
  }

  // ── 3. Init in-browser services (same as webApi.ts) ──────────────────────
  const contentAnalyzer = new ContentAnalyzer()
  const aiAnalyzer      = new AIAnalyzer()

  const webKey = localStorage.getItem(NVIDIA_API_KEY_STORAGE_KEY) ?? ''
  if (webKey) aiAnalyzer.configure(webKey)

  const memRepo      = new MemoryRepository(db)
  const twinRepo     = new TwinRepository(db)
  const timelineRepo = new TimelineRepository(db)
  const projectRepo  = new ProjectRepository(db)

  const inferenceEngine   = new InferenceEngine(memRepo, twinRepo, projectRepo, aiAnalyzer)
  const blindSpotDetector = new BlindSpotDetector()
  const timelineService   = new TimelineService(timelineRepo)
  const goalAnalyzer      = new GoalAnalyzer()
  const digestService     = new DigestService()
  const graphBuilder      = new GraphBuilder(db)

  const twinAgent = new TwinAgent(inferenceEngine.embeddingService)
  if (webKey) twinAgent.setNvidiaConfig({ apiKey: webKey, enabled: true })

  try { await inferenceEngine.recompute() } catch { /* no-op */ }

  // ── 4. Build the API ──────────────────────────────────────────────────────

  const api: TwinMindAPI = {

    // ── Memory — writes go to both sql.js AND Supabase ─────────────────────
    memory: {
      create: async (input: CreateMemoryInput) => {
        const enriched: CreateMemoryInput = {
          ...input,
          emotionScore: contentAnalyzer.analyzeEmotion(input.content),
          importance:   contentAnalyzer.analyzeImportance(input.content, input.type),
        }
        const m = memRepo.create(enriched)
        persistBrowserDb()
        inferenceEngine.recompute().catch(() => {})
        // Async Supabase write — don't block the UI
        void sb.from('memories').upsert(memoryToRow(m, sessionId)).then(null, console.warn)
        return m
      },

      list: async (filter?: MemoryFilter) => memRepo.findAll(filter),

      search: async (query: string, limit?: number) => {
        const results = inferenceEngine.embeddingService.search(
          query, memRepo.findAll(), limit ?? 10
        )
        return results
      },

      update: async (id: string, patch: UpdateMemoryInput) => {
        const enrichedPatch: UpdateMemoryInput = patch.content ? {
          ...patch,
          emotionScore: contentAnalyzer.analyzeEmotion(patch.content),
          importance:   contentAnalyzer.analyzeImportance(patch.content, patch.type ?? 'note'),
        } : patch
        const updated = memRepo.update(id, enrichedPatch)
        persistBrowserDb()
        void sb.from('memories').upsert(memoryToRow(updated, sessionId)).then(null, console.warn)
        return updated
      },

      remove: async (id: string) => {
        memRepo.delete(id)
        persistBrowserDb()
        void sb.from('memories').delete().eq('id', id).eq('session_id', sessionId).then(null, console.warn)
        return true
      },

      link: async (fromId: string, toId: string) => {
        memRepo.link(fromId, toId)
        persistBrowserDb()
        const updated = memRepo.findById(fromId)
        if (updated) void sb.from('memories').upsert(memoryToRow(updated, sessionId)).then(null, console.warn)
        return true
      },

      getIndexerStatus: async () => ({ total: memRepo.findAll().length, indexed: 0, pending: 0 }),
    },

    // ── Twin — runs entirely in-browser ────────────────────────────────────
    twin: {
      getProfile: async () => twinRepo.get(),
      recompute:  async () => { const p = await inferenceEngine.recompute(); persistBrowserDb(); return p },
      getInsights: async () => {
        const profile  = await inferenceEngine.recompute()
        const memories = memRepo.findAll()
        return inferenceEngine.generateInsightsAsync(profile, memories)
      },
      refreshInsights: async () => {
        const profile  = await inferenceEngine.recompute()
        const memories = memRepo.findAll()
        return inferenceEngine.generateInsightsAsync(profile, memories)
      },
      getThinkingStyle: async () => null, // not implemented in browser
      chat: async (message: string, history: Array<{ role: 'user' | 'assistant'; content: string }>) => {
        const profile  = twinRepo.get()
        const memories = memRepo.findAll()
        return twinAgent.chatWithTwin(message, history, profile, memories)
      },
    },

    // ── Inference ──────────────────────────────────────────────────────────
    inference: {
      simulateFuture: async (scenario: string) => {
        const profile  = twinRepo.get()
        const memories = memRepo.findAll()
        return twinAgent.simulateFuture(scenario, profile, memories)
      },
      simulatePast: async (scenario: string, period: string) => {
        const profile  = twinRepo.get()
        const memories = memRepo.findAll()
        return twinAgent.simulatePast(scenario, period, memories, profile)
      },
      debate: async (topic: string) => {
        const profile  = twinRepo.get()
        const memories = memRepo.findAll()
        return twinAgent.debate(topic, profile, memories)
      },
      detectBlindSpots: async () => blindSpotDetector.detectBlindSpotsWithAI(memRepo.findAll(), projectRepo.findAll(), aiAnalyzer),
      getPatterns:      async () => [],
      configureNvidia:  async (config: { apiKey: string; enabled: boolean }) => {
        aiAnalyzer.configure(config.apiKey)
        twinAgent.setNvidiaConfig(config)
        if (config.apiKey) localStorage.setItem(NVIDIA_API_KEY_STORAGE_KEY, config.apiKey)
        return true
      },
    },

    // ── Projects ───────────────────────────────────────────────────────────
    projects: {
      list:        async () => projectRepo.findAll(),
      create:      async (input: CreateProjectInput) => { const p = projectRepo.create(input); persistBrowserDb(); return p },
      update:      async (id: string, patch: UpdateProjectInput) => { const p = projectRepo.update(id, patch); persistBrowserDb(); return p },
      remove:      async (id: string) => { projectRepo.delete(id); persistBrowserDb(); return true },
      getAnalysis: async () => ({
        totalProjects: projectRepo.findAll().length,
        abandonedCount: projectRepo.findAll().filter(p => p.status === 'abandoned').length,
        completedCount: projectRepo.findAll().filter(p => p.status === 'completed').length,
        averagePhaseAtAbandon: null, mostCommonAbandonPhase: null, patterns: []
      }),
    },

    // ── Timeline ───────────────────────────────────────────────────────────
    timeline: {
      list:           async () => timelineRepo.findAll(),
      create:         async (input: CreateTimelineInput) => { const e = timelineRepo.create(input); persistBrowserDb(); return e },
      getGrowthTrend: async (memories?: unknown[]) =>
        timelineService.generateGrowthTrend((memories ?? memRepo.findAll()) as Memory[]),
      autoGenerate:   async () => {
        const entries = timelineService.autoGenerate(memRepo.findAll(), projectRepo.findAll())
        persistBrowserDb()
        return entries
      },
    },

    // ── Graph ──────────────────────────────────────────────────────────────
    graph: {
      getData:    async () => graphBuilder.readGraph(),
      addNode:    async (node: CreateNodeInput) => {
        const data = graphBuilder.addManualNode(node.label, node.type)
        persistBrowserDb()
        return data.nodes.find(n => n.label === node.label && n.type === node.type)!
      },
      addEdge:    async (edge: CreateEdgeInput) => {
        const id = uuid()
        db.prepare(
          'INSERT INTO kg_edges (id, source_id, target_id, relation, weight) VALUES (?, ?, ?, ?, ?)'
        ).run(id, edge.sourceId, edge.targetId, edge.relation, edge.weight ?? 1.0)
        persistBrowserDb()
        return { id, sourceId: edge.sourceId, targetId: edge.targetId, relation: edge.relation, weight: edge.weight ?? 1.0 }
      },
      removeNode: async (id: string) => { graphBuilder.removeNode(id); persistBrowserDb(); return true },
      rebuild:    async () => {
        const result = graphBuilder.build(memRepo.findAll(), projectRepo.findAll())
        persistBrowserDb()
        return result
      },
      autoBuild:  async () => {
        const result = graphBuilder.build(memRepo.findAll(), projectRepo.findAll())
        persistBrowserDb()
        return result
      },
      analyze:     async () => ({ summary: 'AI graph analysis requires the desktop app.', insights: [], dominantTheme: '', orphanedGoals: [], generatedAt: Date.now() }),
      explainNode: async (label: string, type: string, connected: string[]) =>
        `"${label}" is a ${type} node connected to ${connected.length} elements.`,
    },

    // ── Blind spots ────────────────────────────────────────────────────────
    blindspots: {
      getResolved: async () => {
        return await getSupaSetting<ResolvedBlindSpot[]>(sb, sessionId, 'resolved_blind_spots') ?? []
      },
      resolve: async (spot: { title: string; type: string; description: string }) => {
        const current = await getSupaSetting<ResolvedBlindSpot[]>(sb, sessionId, 'resolved_blind_spots') ?? []
        if (current.some(r => r.title === spot.title)) return current
        const updated = [...current, { ...spot, resolvedAt: Date.now() }] as ResolvedBlindSpot[]
        await setSupaSetting(sb, sessionId, 'resolved_blind_spots', updated)
        return updated
      },
      unresolve: async (title: string) => {
        const current = await getSupaSetting<ResolvedBlindSpot[]>(sb, sessionId, 'resolved_blind_spots') ?? []
        const updated = current.filter(r => r.title !== title)
        await setSupaSetting(sb, sessionId, 'resolved_blind_spots', updated)
        return updated
      },
    },

    // ── Goals — Supabase-backed ────────────────────────────────────────────
    goals: {
      analyze: async () => goalAnalyzer.analyze(memRepo.findAll()),

      userList: async () =>
        await getSupaSetting<UserGoal[]>(sb, sessionId, 'user_goals') ?? [],

      userCreate: async (input: { title: string; description: string; targetDate?: number }) => {
        const goals = await getSupaSetting<UserGoal[]>(sb, sessionId, 'user_goals') ?? []
        const now = Date.now()
        const g: UserGoal = {
          id: uuid(), title: input.title.trim(),
          description: input.description?.trim() ?? '',
          targetDate: input.targetDate, status: 'active',
          progress: 0, updates: [], createdAt: now, updatedAt: now,
        }
        await setSupaSetting(sb, sessionId, 'user_goals', [g, ...goals])
        return g
      },

      userUpdate: async (id: string, patch: Record<string, unknown>) => {
        const goals = await getSupaSetting<UserGoal[]>(sb, sessionId, 'user_goals') ?? []
        const idx = goals.findIndex(g => g.id === id)
        if (idx === -1) throw new Error(`Goal ${id} not found`)
        goals[idx] = { ...goals[idx], ...patch, updatedAt: Date.now() } as UserGoal
        await setSupaSetting(sb, sessionId, 'user_goals', goals)
        return goals[idx]
      },

      userDelete: async (id: string) => {
        const goals = (await getSupaSetting<UserGoal[]>(sb, sessionId, 'user_goals') ?? [])
          .filter(g => g.id !== id)
        await setSupaSetting(sb, sessionId, 'user_goals', goals)
        return true
      },

      userAddUpdate: async (goalId: string, update: { note: string; progress: number }) => {
        const goals = await getSupaSetting<UserGoal[]>(sb, sessionId, 'user_goals') ?? []
        const idx = goals.findIndex(g => g.id === goalId)
        if (idx === -1) throw new Error(`Goal ${goalId} not found`)
        const entry: UserGoalUpdate = {
          id: uuid(), note: update.note.trim(),
          progress: Math.max(0, Math.min(100, update.progress)),
          createdAt: Date.now(),
        }
        goals[idx].updates.unshift(entry)
        goals[idx].progress  = entry.progress
        goals[idx].updatedAt = Date.now()
        if (entry.progress >= 100) goals[idx].status = 'completed'
        await setSupaSetting(sb, sessionId, 'user_goals', goals)
        return goals[idx]
      },
    },

    // ── Digest — Supabase-backed ───────────────────────────────────────────
    digest: {
      generate: async () => {
        const memories = memRepo.findAll()
        const projects = projectRepo.findAll()
        const digest   = await digestService.generateWithAI(memories, aiAnalyzer)
        const spots    = blindSpotDetector.detectBlindSpots(memories, projects)
        digest.newBlindSpotsCount = spots.length

        const stored  = await getSupaSetting<WeeklyDigest[]>(sb, sessionId, 'weekly_digests') ?? []
        const updated = [digest, ...stored.filter(d => d.weekStart !== digest.weekStart)]
          .sort((a, b) => b.generatedAt - a.generatedAt)
          .slice(0, 12)
        await setSupaSetting(sb, sessionId, 'weekly_digests', updated)
        return digest
      },
      list: async () =>
        await getSupaSetting<WeeklyDigest[]>(sb, sessionId, 'weekly_digests') ?? [],
    },
  }

  return api
}
