/**
 * Browser implementation of TwinMindAPI.
 * Mirrors what Electron's IPC handlers do but runs entirely in the browser.
 * Used when window.api is not injected (i.e. web / Vercel deployment).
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
import { v4 as uuid } from 'uuid'
import type {
  CreateMemoryInput, MemoryFilter, UpdateMemoryInput,
  CreateProjectInput, UpdateProjectInput,
  CreateTimelineInput, CreateNodeInput, CreateEdgeInput,
  ResolvedBlindSpot, WeeklyDigest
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

  const memRepo       = new MemoryRepository(db)
  const twinRepo      = new TwinRepository(db)
  const timelineRepo  = new TimelineRepository(db)
  const projectRepo   = new ProjectRepository(db)
  const inferenceEngine = new InferenceEngine(memRepo, twinRepo, projectRepo)
  const blindSpotDetector = new BlindSpotDetector()
  const timelineService   = new TimelineService(timelineRepo)
  const goalAnalyzer      = new GoalAnalyzer()
  const digestService     = new DigestService()
  const graphBuilder      = new GraphBuilder(db)

  // Warm inference engine
  try { await inferenceEngine.recompute() } catch { /**/ }

  const api: TwinMindAPI = {
    memory: {
      create: async (input: CreateMemoryInput) => {
        const m = memRepo.create(input)
        persistBrowserDb()
        // async background recompute
        inferenceEngine.recompute().catch(() => {})
        return m
      },
      list: async (filter?: MemoryFilter) => memRepo.findAll(filter),
      search: async (query: string, limit?: number) => {
        const results = await inferenceEngine.embeddingService.search(query, limit ?? 10)
        return results
      },
      update: async (id: string, patch: UpdateMemoryInput) => {
        const m = memRepo.update(id, patch)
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
      getIndexerStatus: async () => ({ indexed: 0, total: 0, running: false })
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
        return inferenceEngine.getInsights(profile)
      },
      getThinkingStyle: async () => inferenceEngine.getThinkingStyle(memRepo.findAll())
    },

    inference: {
      simulateFuture: async (scenario: string) => {
        const memories = memRepo.findAll()
        const projects = projectRepo.findAll()
        const profile  = twinRepo.get()
        return inferenceEngine.simulateFuture(scenario, memories, projects, profile)
      },
      simulatePast: async (scenario: string, period: string) => {
        const memories = memRepo.findAll()
        return inferenceEngine.simulatePast(scenario, period, memories)
      },
      debate: async (topic: string) => {
        const memories = memRepo.findAll()
        const profile  = twinRepo.get()
        return inferenceEngine.debate(topic, memories, profile)
      },
      detectBlindSpots: async () => {
        const memories = memRepo.findAll()
        const projects = projectRepo.findAll()
        return blindSpotDetector.detectBlindSpots(memories, projects)
      },
      getPatterns: async () => {
        const memories = memRepo.findAll()
        return inferenceEngine.getPatterns(memories)
      }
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
        return timelineService.autoGenerate(memories, projects)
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
      }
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
      analyze: async () => goalAnalyzer.analyze(memRepo.findAll())
    },

    digest: {
      generate: async () => {
        const memories = memRepo.findAll()
        const projects = projectRepo.findAll()
        const digest   = digestService.generate(memories)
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
    }
  }

  return api
}

// ── Detect environment ────────────────────────────────────────────────────────

export function isElectron(): boolean {
  return typeof window !== 'undefined' && typeof (window as Window & { api?: unknown }).api !== 'undefined'
}
