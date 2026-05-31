import { ipcMain } from 'electron'
import { persistNow } from '../../backend/database/connection'
import { v4 as uuid } from 'uuid'
import type { SqlDatabase } from '../../backend/database/types'
import type { ProjectRepository } from '../../backend/repositories/ProjectRepository'
import type { TimelineRepository } from '../../backend/repositories/TimelineRepository'
import type { TimelineService } from '../../backend/services/TimelineService'
import type { MemoryRepository } from '../../backend/repositories/MemoryRepository'
import type { GraphBuilder } from '../../backend/services/GraphBuilder'
import { GraphAnalyzer } from '../../backend/services/GraphAnalyzer'
import type { SyncService } from '../../backend/services/SyncService'
import type { CreateProjectInput, UpdateProjectInput, CreateNodeInput, CreateEdgeInput, Memory, Project } from '../../shared/types'
import { IPC_CHANNELS } from '../../shared/constants'

const graphAnalyzer = new GraphAnalyzer()

function toSyncProject(p: Project) {
  return {
    id:              p.id,
    name:            p.name,
    description:     p.description,
    status:          p.status,
    phase:           p.phase,
    excitement_score: p.excitementScore,
    phase_history:   JSON.stringify(p.phaseHistory),
    tags:            JSON.stringify(p.tags),
    started_at:      p.startedAt,
    updated_at:      p.updatedAt,
    ended_at:        p.endedAt ?? null,
  }
}

function rowToNode(row: Record<string, unknown>) {
  return {
    id: row.id as string,
    label: row.label as string,
    type: row.type as string,
    weight: row.weight as number,
    metadata: JSON.parse(row.metadata as string),
    createdAt: row.created_at as number
  }
}

function rowToEdge(row: Record<string, unknown>) {
  return {
    id: row.id as string,
    sourceId: row.source_id as string,
    targetId: row.target_id as string,
    relation: row.relation as string,
    weight: row.weight as number
  }
}

export function registerProjectHandlers(
  projectRepo: ProjectRepository,
  timelineRepo: TimelineRepository,
  timelineService: TimelineService,
  db: SqlDatabase,
  memRepo: MemoryRepository,
  graphBuilder: GraphBuilder,
  sync?: SyncService
): void {
  ipcMain.handle(IPC_CHANNELS.PROJECT_LIST, async () => {
    try {
      return projectRepo.findAll()
    } catch (err) {
      console.error('[PROJECT_LIST] IPC handler error:', err)
      throw err
    }
  })

  ipcMain.handle(IPC_CHANNELS.PROJECT_CREATE, async (_, input: CreateProjectInput) => {
    try {
      const p = projectRepo.create(input)
      persistNow()
      sync?.pushProject(toSyncProject(p)).catch(() => {})
      return p
    } catch (err) {
      console.error('[PROJECT_CREATE] IPC handler error:', err)
      throw err
    }
  })

  ipcMain.handle(IPC_CHANNELS.PROJECT_UPDATE, async (_, id: string, patch: UpdateProjectInput) => {
    try {
      const p = projectRepo.update(id, patch)
      persistNow()
      sync?.pushProject(toSyncProject(p)).catch(() => {})
      return p
    } catch (err) {
      console.error('[PROJECT_UPDATE] IPC handler error:', err)
      throw err
    }
  })

  ipcMain.handle(IPC_CHANNELS.PROJECT_DELETE, async (_, id: string) => {
    try {
      projectRepo.delete(id)
      persistNow()
      sync?.deleteProject(id).catch(() => {})
      return { ok: true }
    } catch (err) {
      console.error('[PROJECT_DELETE] IPC handler error:', err)
      throw err
    }
  })

  ipcMain.handle(IPC_CHANNELS.PROJECT_ANALYSIS, async () => {
    try {
      const projects = projectRepo.findAll()
      const abandoned = projects.filter(p => p.status === 'abandoned')
      const completed = projects.filter(p => p.status === 'completed')
      const phaseCount: Record<string, number> = {}
      abandoned.forEach(p => { phaseCount[p.phase] = (phaseCount[p.phase] || 0) + 1 })
      const mostCommonAbandonPhase = Object.entries(phaseCount).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null
      return {
        totalProjects: projects.length,
        abandonedCount: abandoned.length,
        completedCount: completed.length,
        mostCommonAbandonPhase,
        patterns: []
      }
    } catch (err) {
      console.error('[PROJECT_ANALYSIS] IPC handler error:', err)
      throw err
    }
  })

  ipcMain.handle(IPC_CHANNELS.TIMELINE_LIST, async () => {
    try {
      return timelineRepo.findAll()
    } catch (err) {
      console.error('[TIMELINE_LIST] IPC handler error:', err)
      throw err
    }
  })

  ipcMain.handle(IPC_CHANNELS.TIMELINE_CREATE, async (_, input) => {
    try {
      const entry = timelineRepo.create(input)
      persistNow()
      return entry
    } catch (err) {
      console.error('[TIMELINE_CREATE] IPC handler error:', err)
      throw err
    }
  })

  ipcMain.handle(IPC_CHANNELS.TIMELINE_GROWTH, async (_, memories) => {
    try {
      return timelineService.generateGrowthTrend(memories || [])
    } catch (err) {
      console.error('[TIMELINE_GROWTH] IPC handler error:', err)
      throw err
    }
  })

  ipcMain.handle(IPC_CHANNELS.GRAPH_DATA, async () => {
    try {
      return {
        nodes: db.prepare('SELECT * FROM kg_nodes ORDER BY created_at DESC').all().map(rowToNode),
        edges: db.prepare('SELECT * FROM kg_edges').all().map(rowToEdge)
      }
    } catch (err) {
      console.error('[GRAPH_DATA] IPC handler error:', err)
      throw err
    }
  })

  ipcMain.handle(IPC_CHANNELS.GRAPH_ADD_NODE, async (_, input: CreateNodeInput) => {
    try {
      const id = uuid()
      const now = Date.now()
      db.prepare('INSERT INTO kg_nodes (id, label, type, weight, metadata, created_at) VALUES (?, ?, ?, ?, ?, ?)')
        .run(id, input.label, input.type, input.weight ?? 1.0, JSON.stringify(input.metadata ?? {}), now)
      persistNow()
      const node = db.prepare('SELECT * FROM kg_nodes WHERE id = ?').get(id)
      if (!node) throw new Error('node missing after insert')
      return rowToNode(node)
    } catch (err) {
      console.error('[GRAPH_ADD_NODE] IPC handler error:', err)
      throw err
    }
  })

  ipcMain.handle(IPC_CHANNELS.GRAPH_ADD_EDGE, async (_, input: CreateEdgeInput) => {
    try {
      const id = uuid()
      db.prepare('INSERT INTO kg_edges (id, source_id, target_id, relation, weight) VALUES (?, ?, ?, ?, ?)')
        .run(id, input.sourceId, input.targetId, input.relation, input.weight ?? 1.0)
      persistNow()
      const edge = db.prepare('SELECT * FROM kg_edges WHERE id = ?').get(id)
      if (!edge) throw new Error('edge missing after insert')
      return rowToEdge(edge)
    } catch (err) {
      console.error('[GRAPH_ADD_EDGE] IPC handler error:', err)
      throw err
    }
  })

  ipcMain.handle(IPC_CHANNELS.GRAPH_REMOVE_NODE, async (_, id: string) => {
    try {
      db.prepare('DELETE FROM kg_edges WHERE source_id = ? OR target_id = ?').run(id, id)
      db.prepare('DELETE FROM kg_nodes WHERE id = ?').run(id)
      persistNow()
      return { ok: true }
    } catch (err) {
      console.error('[GRAPH_REMOVE_NODE] IPC handler error:', err)
      throw err
    }
  })

  ipcMain.handle(IPC_CHANNELS.GRAPH_REBUILD, async () => {
    try {
      return {
        nodes: db.prepare('SELECT * FROM kg_nodes ORDER BY created_at DESC').all().map(rowToNode),
        edges: db.prepare('SELECT * FROM kg_edges').all().map(rowToEdge)
      }
    } catch (err) {
      console.error('[GRAPH_REBUILD] IPC handler error:', err)
      throw err
    }
  })

  ipcMain.handle(IPC_CHANNELS.GRAPH_AUTO_BUILD, async () => {
    try {
      const memories = memRepo.findAll()
      const projects = projectRepo.findAll()
      const result   = graphBuilder.build(memories, projects)
      persistNow()
      // Run AI analysis immediately after build and attach it to the result
      try {
        const analysis = await graphAnalyzer.analyze(result.graph, memories)
        return { ...result, analysis }
      } catch {
        return result
      }
    } catch (err) {
      console.error('[GRAPH_AUTO_BUILD] IPC handler error:', err)
      throw err
    }
  })

  // Re-analyze an existing graph without rebuilding
  ipcMain.handle(IPC_CHANNELS.GRAPH_ANALYZE, async () => {
    try {
      const memories = memRepo.findAll()
      const graph = graphBuilder.readGraph()
      return await graphAnalyzer.analyze(graph, memories)
    } catch (err) {
      console.error('[GRAPH_ANALYZE] IPC handler error:', err)
      throw err
    }
  })

  // Explain a single node in context
  ipcMain.handle(IPC_CHANNELS.GRAPH_EXPLAIN_NODE, async (
    _,
    nodeLabel: string,
    nodeType: string,
    connectedLabels: string[],
    sourceMemoryIds: string[]
  ) => {
    try {
      const allMems   = memRepo.findAll()
      const sourceMems: Memory[] = allMems.filter(m => sourceMemoryIds.includes(m.id))
      return await graphAnalyzer.explainNode(nodeLabel, nodeType, connectedLabels, sourceMems)
    } catch (err) {
      console.error('[GRAPH_EXPLAIN_NODE] IPC handler error:', err)
      throw err
    }
  })

  ipcMain.handle(IPC_CHANNELS.TIMELINE_AUTO_GENERATE, async () => {
    try {
      const memories = memRepo.findAll()
      const projects = projectRepo.findAll()
      const entries = timelineService.autoGenerate(memories, projects)
      persistNow()
      return entries
    } catch (err) {
      console.error('[TIMELINE_AUTO_GENERATE] IPC handler error:', err)
      throw err
    }
  })
}
