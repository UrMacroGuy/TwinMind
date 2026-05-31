/**
 * Browser implementation of TwinMindAPI.
 * Mirrors what Electron's IPC handlers do but runs entirely in the browser.
 * Used as a local-only fallback when no Cloudflare Worker URL is configured (dev mode).
 */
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
import { v4 as uuid } from 'uuid'
import type {
  CreateMemoryInput, MemoryFilter, UpdateMemoryInput,
  CreateProjectInput, UpdateProjectInput,
  CreateTimelineInput, CreateNodeInput, CreateEdgeInput,
  ResolvedBlindSpot, WeeklyDigest, UserGoal, UserGoalUpdate
} from '../../../shared/types'
import type { TwinMindAPI } from '../../../preload/index'

// ── Settings helpers (localStorage in web) ─────────────────────────────────────

function getSetting<T>(key: string): T | null {
  try {
    const v = localStorage.getItem(`tm:${key}`)
    return v ? JSON.parse(v) : null
  } catch { return null }
}
function setSetting<T>(key: string, val: T): void {
  try { localStorage.setItem(`tm:${key}`, JSON.stringify(val)) } catch { /**/ }
}

// ── Build web API ─────────────────────────────────────────────────────────────

export async function buildWebApi(): Promise<TwinMindAPI> {
  const db = await initBrowserDb()
  initSchema(db)

  const memRepo      = new MemoryRepository(db)
  const twinRepo     = new TwinRepository(db)
  const timelineRepo = new TimelineRepository(db)
  const projectRepo  = new ProjectRepository(db)

  // ── AI services must be created BEFORE InferenceEngine ──────────────────
  const contentAnalyzer = new ContentAnalyzer()
  const aiAnalyzer      = new AIAnalyzer()

  const webStoredKey = localStorage.getItem(NVIDIA_API_KEY_STORAGE_KEY) ?? ''
  if (webStoredKey) aiAnalyzer.configure(webStoredKey)

  const inferenceEngine   = new InferenceEngine(memRepo, twinRepo, projectRepo, aiAnalyzer)
  const blindSpotDetector = new BlindSpotDetector()
  const timelineService   = new TimelineService(timelineRepo)
  const goalAnalyzer      = new GoalAnalyzer()
  const digestService     = new DigestService()
  const graphBuilder      = new GraphBuilder(db)

  // Shared TwinAgent for simulations + chat (reuse embedding service)
  const twinAgent = new TwinAgent(inferenceEngine.embeddingService)
  if (webStoredKey) twinAgent.setNvidiaConfig({ apiKey: webStoredKey, enabled: true })

  // Warm inference engine
  try { await inferenceEngine.recompute() } catch { /**/ }

  const api: TwinMindAPI = {
    memory: {
      create: async (input: CreateMemoryInput) => {
        // Auto-compute emotion and importance from content
        const enriched: CreateMemoryInput = {
          ...input,
          emotionScore: contentAnalyzer.analyzeEmotion(input.content),
          importance:   contentAnalyzer.analyzeImportance(input.content, input.type),
        }
        const m = memRepo.create(enriched)
        persistBrowserDb()
        inferenceEngine.recompute().catch(() => {})
        return m
      },
      list: async (filter?: MemoryFilter) => memRepo.findAll(filter),
      search: async (query: string, limit?: number) => {
        const results = inferenceEngine.embeddingService.search(query, memRepo.findAll(), limit ?? 10)
        return results
      },
      update: async (id: string, patch: UpdateMemoryInput) => {
        // Re-analyze emotion/importance if content changed, same as Electron handler
        const enrichedPatch: UpdateMemoryInput = patch.content
          ? {
              ...patch,
              emotionScore: contentAnalyzer.analyzeEmotion(patch.content),
              importance:   contentAnalyzer.analyzeImportance(patch.content, patch.type ?? 'journal'),
            }
          : patch
        const m = memRepo.update(id, enrichedPatch)
        persistBrowserDb()
        return m
      },
      remove: async (id: string) => {
        memRepo.delete(id)
        persistBrowserDb()
      },
      link: async (fromId: string, toId: string) => {
        memRepo.link(fromId, toId)
        persistBrowserDb()
      },
      getIndexerStatus: async () => ({ queued: 0, processed: 0, running: false, lastRun: Date.now() })
    },

    twin: {
      getProfile: async () => twinRepo.get(),
      recompute: async () => {
        const profile = await inferenceEngine.recompute()
        persistBrowserDb()
        return profile
      },
      getInsights: async () => {
        const profile = await inferenceEngine.recompute()
        const memories = memRepo.findAll()
        return inferenceEngine.generateInsightsAsync(profile, memories)
      },
      refreshInsights: async () => {
        const profile = await inferenceEngine.recompute()
        const memories = memRepo.findAll()
        return inferenceEngine.generateInsightsAsync(profile, memories)
      },
      getThinkingStyle: async () => null, // not implemented in browser
      chat: async (message: string, history: Array<{ role: 'user' | 'assistant'; content: string }>) => {
        const profile     = twinRepo.get()
        const memories    = memRepo.findAll()
        const userContext = localStorage.getItem('orivane_psych_profile_v1') ?? ''
        return twinAgent.chatWithTwin(message, history, profile, memories, userContext)
      }
    },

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
      detectBlindSpots: async () => {
        const memories = memRepo.findAll()
        const projects = projectRepo.findAll()
        return blindSpotDetector.detectBlindSpotsWithAI(memories, projects, aiAnalyzer)
      },
      getPatterns: async () => {
        const memories = memRepo.findAll()
        const projects = projectRepo.findAll()
        return blindSpotDetector.extractBehaviorPatterns(memories, projects)
      },
      configureNvidia: async (config: { apiKey: string; enabled: boolean }) => {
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
        return p
      },
      update: async (id: string, patch: UpdateProjectInput) => {
        const p = projectRepo.update(id, patch)
        persistBrowserDb()
        return p
      },
      remove: async (id: string) => {
        projectRepo.delete(id)
        persistBrowserDb()
      },
      getAnalysis: async () => {
        const projects = projectRepo.findAll()
        const abandoned = projects.filter(p => p.status === 'abandoned')
        const completed = projects.filter(p => p.status === 'completed')
        return {
          totalProjects: projects.length,
          abandonedCount: abandoned.length,
          completedCount: completed.length,
          averagePhaseAtAbandon: null,
          mostCommonAbandonPhase: null,
          patterns: []
        }
      }
    },

    timeline: {
      list: async () => timelineRepo.findAll(),
      create: async (input: CreateTimelineInput) => {
        const t = timelineRepo.create(input)
        persistBrowserDb()
        return t
      },
      getGrowthTrend: async (memories?: unknown[]) =>
        timelineService.generateGrowthTrend((memories as Parameters<typeof timelineService.generateGrowthTrend>[0]) || []),
      autoGenerate: async () => {
        const memories = memRepo.findAll()
        const projects = projectRepo.findAll()
        const entries = timelineService.autoGenerate(memories, projects)
        persistBrowserDb()
        return entries
      }
    },

    graph: {
      getData: async () => graphBuilder.readGraph(),
      addNode: async (node: CreateNodeInput) => {
        const data = graphBuilder.addManualNode(node.label, node.type)
        persistBrowserDb()
        return data.nodes.find(n => n.label === node.label && n.type === node.type)!
      },
      addEdge: async (edge: CreateEdgeInput) => {
        const id = uuid()
        db.prepare(
          'INSERT INTO kg_edges (id, source_id, target_id, relation, weight) VALUES (?, ?, ?, ?, ?)'
        ).run(id, edge.sourceId, edge.targetId, edge.relation, edge.weight ?? 1.0)
        persistBrowserDb()
        return { id, sourceId: edge.sourceId, targetId: edge.targetId, relation: edge.relation, weight: edge.weight ?? 1.0 }
      },
      removeNode: async (id: string) => {
        graphBuilder.removeNode(id)
        persistBrowserDb()
      },
      rebuild: async () => graphBuilder.readGraph(),
      autoBuild: async () => {
        const memories = memRepo.findAll()
        const projects = projectRepo.findAll()
        const result = graphBuilder.build(memories, projects)
        persistBrowserDb()
        return result
      },
      // Browser stubs — GraphAnalyzer requires Node.js https module (Electron only)
      analyze: async () => ({
        summary: 'Graph analysis requires the desktop app.',
        insights: [],
        dominantTheme: '',
        orphanedGoals: [],
        generatedAt: Date.now()
      }),
      explainNode: async (label: string, type: string, connected: string[]) =>
        `"${label}" is a ${type} node connected to ${connected.length} other elements.`
    },

    blindspots: {
      getResolved: async () => getSetting<ResolvedBlindSpot[]>('resolved_blind_spots') ?? [],
      resolve: async (spot: { title: string; type: string; description: string }) => {
        const current = getSetting<ResolvedBlindSpot[]>('resolved_blind_spots') ?? []
        if (current.some(r => r.title === spot.title)) return current
        const updated = [...current, { ...spot, resolvedAt: Date.now() }] as ResolvedBlindSpot[]
        setSetting('resolved_blind_spots', updated)
        return updated
      },
      unresolve: async (title: string) => {
        const current = getSetting<ResolvedBlindSpot[]>('resolved_blind_spots') ?? []
        const updated = current.filter(r => r.title !== title)
        setSetting('resolved_blind_spots', updated)
        return updated
      }
    },

    goals: {
      analyze:       async () => goalAnalyzer.analyze(memRepo.findAll()),
      userList:      async () => getSetting<UserGoal[]>('user_goals') ?? [],
      userCreate:    async (input: { title: string; description: string; targetDate?: number }) => {
        const goals = getSetting<UserGoal[]>('user_goals') ?? []
        const now = Date.now()
        const g: UserGoal = {
          id: uuid(), title: input.title.trim(), description: input.description?.trim() ?? '',
          targetDate: input.targetDate, status: 'active', progress: 0, updates: [],
          createdAt: now, updatedAt: now
        }
        setSetting('user_goals', [g, ...goals])
        return g
      },
      userUpdate:    async (id: string, patch: Record<string, unknown>) => {
        const goals = getSetting<UserGoal[]>('user_goals') ?? []
        const idx = goals.findIndex(g => g.id === id)
        if (idx === -1) throw new Error(`Goal ${id} not found`)
        goals[idx] = { ...goals[idx], ...patch, updatedAt: Date.now() } as UserGoal
        setSetting('user_goals', goals)
        return goals[idx]
      },
      userDelete:    async (id: string) => {
        const goals = (getSetting<UserGoal[]>('user_goals') ?? []).filter(g => g.id !== id)
        setSetting('user_goals', goals)
        return true
      },
      userAddUpdate: async (goalId: string, update: { note: string; progress: number }) => {
        const goals = getSetting<UserGoal[]>('user_goals') ?? []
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
        setSetting('user_goals', goals)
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

        const stored  = getSetting<WeeklyDigest[]>('weekly_digests') ?? []
        const updated = [digest, ...stored.filter(d => d.weekStart !== digest.weekStart)]
          .sort((a, b) => b.generatedAt - a.generatedAt)
          .slice(0, 12)
        setSetting('weekly_digests', updated)
        return digest
      },
      list: async () => getSetting<WeeklyDigest[]>('weekly_digests') ?? []
    },

    twinTalk: {
      chat: async () => 'Twin Talk file chat is available in the desktop app.',
      openFile: async () => null
    }
  }

  return api
}

// ── Detect environment ────────────────────────────────────────────────────────

export function isElectron(): boolean {
  return typeof window !== 'undefined' && typeof (window as Window & { api?: unknown }).api !== 'undefined'
}
