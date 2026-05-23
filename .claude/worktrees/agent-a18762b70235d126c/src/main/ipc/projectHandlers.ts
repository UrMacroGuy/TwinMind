import { ipcMain } from 'electron'
import { persistNow } from '../../backend/database/connection'
import { v4 as uuid } from 'uuid'
import type { SqlDatabase } from '../../backend/database/types'
import type { ProjectRepository } from '../../backend/repositories/ProjectRepository'
import type { TimelineRepository } from '../../backend/repositories/TimelineRepository'
import type { TimelineService } from '../../backend/services/TimelineService'
import type { MemoryRepository } from '../../backend/repositories/MemoryRepository'
import type { GraphBuilder } from '../../backend/services/GraphBuilder'
import type { CreateProjectInput, UpdateProjectInput, CreateNodeInput, CreateEdgeInput } from '../../shared/types'
import { IPC_CHANNELS } from '../../shared/constants'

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
  graphBuilder: GraphBuilder
): void {
  ipcMain.handle(IPC_CHANNELS.PROJECT_LIST, async () => projectRepo.findAll())

  ipcMain.handle(IPC_CHANNELS.PROJECT_CREATE, async (_, input: CreateProjectInput) => {
    const p = projectRepo.create(input); persistNow(); return p
  })

  ipcMain.handle(IPC_CHANNELS.PROJECT_UPDATE, async (_, id: string, patch: UpdateProjectInput) => {
    const p = projectRepo.update(id, patch); persistNow(); return p
  })

  ipcMain.handle(IPC_CHANNELS.PROJECT_DELETE, async (_, id: string) => {
    projectRepo.delete(id); persistNow()
  })

  ipcMain.handle(IPC_CHANNELS.PROJECT_ANALYSIS, async () => {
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
      averagePhaseAtAbandon: mostCommonAbandonPhase,
      mostCommonAbandonPhase,
      patterns: []
    }
  })

  ipcMain.handle(IPC_CHANNELS.TIMELINE_LIST, async () => timelineRepo.findAll())

  ipcMain.handle(IPC_CHANNELS.TIMELINE_CREATE, async (_, input) => timelineRepo.create(input))

  ipcMain.handle(IPC_CHANNELS.TIMELINE_GROWTH, async (_, memories) =>
    timelineService.generateGrowthTrend(memories || []))

  ipcMain.handle(IPC_CHANNELS.GRAPH_DATA, async () => ({
    nodes: db.prepare('SELECT * FROM kg_nodes ORDER BY created_at DESC').all().map(rowToNode),
    edges: db.prepare('SELECT * FROM kg_edges').all().map(rowToEdge)
  }))

  ipcMain.handle(IPC_CHANNELS.GRAPH_ADD_NODE, async (_, input: CreateNodeInput) => {
    const id = uuid()
    const now = Date.now()
    db.prepare('INSERT INTO kg_nodes (id, label, type, weight, metadata, created_at) VALUES (?, ?, ?, ?, ?, ?)')
      .run(id, input.label, input.type, input.weight ?? 1.0, JSON.stringify(input.metadata ?? {}), now)
    persistNow()
    return rowToNode(db.prepare('SELECT * FROM kg_nodes WHERE id = ?').get(id)!)
  })

  ipcMain.handle(IPC_CHANNELS.GRAPH_ADD_EDGE, async (_, input: CreateEdgeInput) => {
    const id = uuid()
    db.prepare('INSERT INTO kg_edges (id, source_id, target_id, relation, weight) VALUES (?, ?, ?, ?, ?)')
      .run(id, input.sourceId, input.targetId, input.relation, input.weight ?? 1.0)
    persistNow()
    return rowToEdge(db.prepare('SELECT * FROM kg_edges WHERE id = ?').get(id)!)
  })

  ipcMain.handle(IPC_CHANNELS.GRAPH_REMOVE_NODE, async (_, id: string) => {
    db.prepare('DELETE FROM kg_edges WHERE source_id = ? OR target_id = ?').run(id, id)
    db.prepare('DELETE FROM kg_nodes WHERE id = ?').run(id)
    persistNow()
  })

  ipcMain.handle(IPC_CHANNELS.GRAPH_REBUILD, async () => ({
    nodes: db.prepare('SELECT * FROM kg_nodes ORDER BY created_at DESC').all().map(rowToNode),
    edges: db.prepare('SELECT * FROM kg_edges').all().map(rowToEdge)
  }))

  ipcMain.handle(IPC_CHANNELS.GRAPH_AUTO_BUILD, async () => {
    const memories = memRepo.findAll()
    const projects = projectRepo.findAll()
    const result = graphBuilder.build(memories, projects)
    return result
  })

  ipcMain.handle(IPC_CHANNELS.TIMELINE_AUTO_GENERATE, async () => {
    const memories = memRepo.findAll()
    const projects = projectRepo.findAll()
    return timelineService.autoGenerate(memories, projects)
  })
}
