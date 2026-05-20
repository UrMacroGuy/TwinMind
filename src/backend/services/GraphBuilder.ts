import { v4 as uuid } from 'uuid'
import type { Memory, Project, KnowledgeGraphData } from '../../shared/types'
import type { SqlDatabase } from '../database/types'

export interface BuildResult {
  nodesCreated: number
  edgesCreated: number
  graph: KnowledgeGraphData
}

interface RawNode {
  id: string
  label: string
  type: string
  weight: number
  metadata: Record<string, unknown>
  createdAt: number
}

interface RawEdge {
  id: string
  sourceId: string
  targetId: string
  relation: string
  weight: number
}

const STOP = new Set([
  'that', 'this', 'with', 'have', 'from', 'they', 'been', 'were',
  'your', 'just', 'when', 'what', 'will', 'also', 'into', 'then',
  'more', 'some', 'make', 'like', 'need', 'want', 'over', 'than'
])

export class GraphBuilder {
  constructor(private db: SqlDatabase) {}

  build(memories: Memory[], projects: Project[]): BuildResult {
    this.clearAutoNodes()

    const now = Date.now()
    let nodesCreated = 0
    let edgesCreated = 0

    const projectNodeIds = new Map<string, string>()
    const goalNodeIds = new Map<string, string>()
    const habitNodeIds = new Map<string, string>()
    const outcomeNodeIds = new Map<string, string>()

    // ── Project nodes ─────────────────────────────────────
    projects.forEach(p => {
      const id = uuid()
      this.db.prepare(
        'INSERT INTO kg_nodes (id, label, type, weight, metadata, created_at) VALUES (?, ?, ?, ?, ?, ?)'
      ).run(
        id, p.name, 'project',
        p.status === 'completed' ? 1.5 : p.status === 'active' ? 1.0 : 0.5,
        JSON.stringify({ auto: true, status: p.status, phase: p.phase, projectId: p.id }),
        now
      )
      projectNodeIds.set(p.id, id)
      nodesCreated++
    })

    // ── Goal nodes (high-importance goal memories) ─────────
    const goalMemories = memories
      .filter(m => m.type === 'goal' && m.importance >= 0.5)
      .slice(0, 20)

    goalMemories.forEach(gm => {
      const id = uuid()
      const label = gm.content.length > 50 ? gm.content.slice(0, 47) + '…' : gm.content
      this.db.prepare(
        'INSERT INTO kg_nodes (id, label, type, weight, metadata, created_at) VALUES (?, ?, ?, ?, ?, ?)'
      ).run(
        id, label, 'goal',
        gm.importance,
        JSON.stringify({ auto: true, memoryId: gm.id }),
        now
      )
      goalNodeIds.set(gm.id, id)
      nodesCreated++
    })

    // ── Habit nodes (keyword-clustered) ───────────────────
    const habitMemories = memories.filter(m => m.type === 'habit')
    const habitClusters = this.clusterByKeywords(habitMemories, 2)

    habitClusters.forEach(cluster => {
      const id = uuid()
      this.db.prepare(
        'INSERT INTO kg_nodes (id, label, type, weight, metadata, created_at) VALUES (?, ?, ?, ?, ?, ?)'
      ).run(
        id, cluster.label, 'habit',
        Math.min(cluster.members.length / 4, 1.5),
        JSON.stringify({ auto: true, memberIds: cluster.members.slice(0, 5).map(m => m.id) }),
        now
      )
      cluster.members.forEach(m => habitNodeIds.set(m.id, id))
      nodesCreated++
    })

    // ── Outcome nodes (high-importance reflections) ────────
    const outcomeMemories = memories
      .filter(m => m.type === 'reflection' && m.importance >= 0.65)
      .slice(0, 12)

    outcomeMemories.forEach(om => {
      const id = uuid()
      const label = om.content.length > 50 ? om.content.slice(0, 47) + '…' : om.content
      this.db.prepare(
        'INSERT INTO kg_nodes (id, label, type, weight, metadata, created_at) VALUES (?, ?, ?, ?, ?, ?)'
      ).run(
        id, label, 'outcome',
        om.importance,
        JSON.stringify({ auto: true, memoryId: om.id }),
        now
      )
      outcomeNodeIds.set(om.id, id)
      nodesCreated++
    })

    // ── Edges: Goals → Projects ───────────────────────────
    goalNodeIds.forEach((goalNodeId, goalMemId) => {
      const goalMem = memories.find(m => m.id === goalMemId)
      if (!goalMem) return
      const goalWords = new Set(
        (goalMem.content.toLowerCase().match(/\b[a-z]{4,}\b/g) ?? []).filter(w => !STOP.has(w))
      )

      projectNodeIds.forEach((projNodeId, projId) => {
        const proj = projects.find(p => p.id === projId)
        if (!proj) return
        const projWords = (proj.name.toLowerCase().match(/\b[a-z]{3,}\b/g) ?? []).filter(w => !STOP.has(w))
        const overlap = projWords.filter(w => goalWords.has(w)).length
        if (overlap > 0) {
          this.insertEdge(goalNodeId, projNodeId, 'leads_to', Math.min(overlap / projWords.length, 1))
          edgesCreated++
        }
      })
    })

    // ── Edges: Projects → Outcomes ────────────────────────
    projectNodeIds.forEach((projNodeId, projId) => {
      const proj = projects.find(p => p.id === projId)
      if (!proj) return
      const projWords = new Set(
        (proj.name.toLowerCase().match(/\b[a-z]{3,}\b/g) ?? []).filter(w => !STOP.has(w))
      )

      outcomeNodeIds.forEach((outcomeNodeId, outcomeMemId) => {
        const outcomeMem = memories.find(m => m.id === outcomeMemId)
        if (!outcomeMem) return
        const outcomeWords = (outcomeMem.content.toLowerCase().match(/\b[a-z]{3,}\b/g) ?? []).filter(w => !STOP.has(w))
        const overlap = outcomeWords.filter(w => projWords.has(w)).length
        if (overlap > 0) {
          this.insertEdge(projNodeId, outcomeNodeId, 'leads_to', Math.min(overlap / 3, 1))
          edgesCreated++
        }
      })
    })

    // ── Edges: Habits → Projects (keyword overlap) ────────
    const processedHabitEdges = new Set<string>()
    habitNodeIds.forEach((habitNodeId, habitMemId) => {
      const habitMem = memories.find(m => m.id === habitMemId)
      if (!habitMem) return
      const habitWords = new Set(
        (habitMem.content.toLowerCase().match(/\b[a-z]{4,}\b/g) ?? []).filter(w => !STOP.has(w))
      )

      projectNodeIds.forEach((projNodeId, projId) => {
        const edgeKey = `${habitNodeId}:${projNodeId}`
        if (processedHabitEdges.has(edgeKey)) return

        const proj = projects.find(p => p.id === projId)
        if (!proj) return
        const projWords = (proj.name.toLowerCase().match(/\b[a-z]{3,}\b/g) ?? []).filter(w => !STOP.has(w))
        const overlap = projWords.filter(w => habitWords.has(w)).length
        if (overlap > 0) {
          this.insertEdge(habitNodeId, projNodeId, 'supports', Math.min(overlap / 2, 1))
          processedHabitEdges.add(edgeKey)
          edgesCreated++
        }
      })
    })

    const graph = this.readGraph()
    return { nodesCreated, edgesCreated, graph }
  }

  private clearAutoNodes(): void {
    const rows = this.db
      .prepare("SELECT id FROM kg_nodes WHERE metadata LIKE '%\"auto\":true%'")
      .all() as Array<Record<string, unknown>>

    rows.forEach(row => {
      const id = row.id as string
      this.db.prepare('DELETE FROM kg_edges WHERE source_id = ? OR target_id = ?').run(id, id)
      this.db.prepare('DELETE FROM kg_nodes WHERE id = ?').run(id)
    })
  }

  private insertEdge(sourceId: string, targetId: string, relation: string, weight: number): void {
    const existing = this.db
      .prepare('SELECT id FROM kg_edges WHERE source_id = ? AND target_id = ? AND relation = ?')
      .get(sourceId, targetId, relation)
    if (existing) return

    this.db.prepare(
      'INSERT INTO kg_edges (id, source_id, target_id, relation, weight) VALUES (?, ?, ?, ?, ?)'
    ).run(uuid(), sourceId, targetId, relation, weight)
  }

  private readGraph(): KnowledgeGraphData {
    const nodes = (this.db.prepare('SELECT * FROM kg_nodes ORDER BY created_at DESC').all() as Array<Record<string, unknown>>).map(
      row => ({
        id: row.id as string,
        label: row.label as string,
        type: row.type as string,
        weight: row.weight as number,
        metadata: JSON.parse(row.metadata as string),
        createdAt: row.created_at as number
      })
    )
    const edges = (this.db.prepare('SELECT * FROM kg_edges').all() as Array<Record<string, unknown>>).map(
      row => ({
        id: row.id as string,
        sourceId: row.source_id as string,
        targetId: row.target_id as string,
        relation: row.relation as string,
        weight: row.weight as number
      })
    )
    return { nodes, edges } as unknown as KnowledgeGraphData
  }

  private clusterByKeywords(memories: Memory[], minSize: number): Array<{ label: string; members: Memory[] }> {
    const freq: Record<string, Memory[]> = {}

    memories.forEach(m => {
      const tokens = (m.content.toLowerCase().match(/\b[a-z]{4,}\b/g) ?? []).filter(t => !STOP.has(t))
      const unique = new Set(tokens)
      unique.forEach(token => {
        if (!freq[token]) freq[token] = []
        freq[token].push(m)
      })
    })

    return Object.entries(freq)
      .filter(([, mems]) => mems.length >= minSize)
      .sort((a, b) => b[1].length - a[1].length)
      .slice(0, 8)
      .map(([token, mems]) => ({
        label: token.charAt(0).toUpperCase() + token.slice(1) + ' practice',
        members: mems
      }))
  }
}
