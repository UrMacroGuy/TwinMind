import { v4 as uuid } from 'uuid'
import type { Memory, Project, KnowledgeGraphData, KnowledgeEdge } from '../../shared/types'
import type { SqlDatabase } from '../database/types'

export interface BuildResult {
  nodesCreated: number
  edgesCreated: number
  graph: KnowledgeGraphData
}

// ── Stop words ───────────────────────────────────────────────────────────────

const STOP = new Set([
  'the','this','that','with','have','from','they','been','were','your','just',
  'when','what','will','also','into','then','more','some','make','like','need',
  'want','over','than','had','has','and','for','not','but','are','was','you',
  'can','its','their','there','which','about','would','could','should','doing',
  'very','much','still','even','back','good','know','think','feel','going',
  'really','things','time','today','week','month','year','always','never',
  'every','something','anything','nothing','everything','being','getting',
  'making','taking','using','having','trying','working','looking','feeling',
  'thinking','starting','keeping','putting','saying','told','said','come',
  'came','went','done','actually','maybe','might','probably','definitely',
  'basically','recently','often','little','around','again','before','after',
  'each','both','here','them','then','these','those','because','through','while',
  'during','since','until','though','although','however','therefore','moreover',
  'furthermore','nevertheless','nonetheless','meanwhile','consequently','thus',
  'hence','whereas','whereby','wherein','whereof','thereof','hereof','herein'
])

// ── Preamble phrases stripped from goal labels ───────────────────────────────

const PREAMBLE_RE = /^(?:i want to|my goal is to|i'?m trying to|i need to|i should|i will|i am going to|i plan to|goal:\s*|trying to|want to|need to|plan to|working on|focus on|objective:|target:)\s+/i

// ── Skill dictionary ─────────────────────────────────────────────────────────

const SKILL_DICT: { label: string; keywords: string[] }[] = [
  { label: 'Programming',      keywords: ['code','coding','programming','develop','developer','software','frontend','backend','typescript','javascript','python','react','api','github','deploy','debug','refactor'] },
  { label: 'Writing',          keywords: ['write','writing','blog','blogging','article','essay','newsletter','content','draft','publish','copy','prose','author'] },
  { label: 'Reading',          keywords: ['read','reading','book','books','literature','chapter','pages','novel','nonfiction'] },
  { label: 'Fitness',          keywords: ['exercise','workout','gym','running','run','lift','training','fitness','cardio','yoga','stretch','weights','hiit','jog'] },
  { label: 'Meditation',       keywords: ['meditate','meditation','mindful','mindfulness','breathe','breathing','calm','stillness','journaling practice','morning routine'] },
  { label: 'Design',           keywords: ['design','ui','ux','figma','visual','prototype','wireframe','interface','aesthetic','branding','typography','layout'] },
  { label: 'Networking',       keywords: ['network','networking','connect','connection','linkedin','community','social','event','conference','meeting','introductions'] },
  { label: 'Finance',          keywords: ['money','invest','investing','finance','budget','revenue','income','savings','capital','runway','profit','spending','expense'] },
  { label: 'Learning',         keywords: ['learn','learning','study','studying','course','tutorial','research','understand','knowledge','education','skill','certificate'] },
  { label: 'Sleep & Recovery', keywords: ['sleep','rest','recover','recovery','tired','fatigue','nap','recharge','rest day','burnout'] },
  { label: 'Nutrition',        keywords: ['eat','eating','food','diet','nutrition','meal','cook','cooking','healthy','calories','fasting','protein'] },
  { label: 'Leadership',       keywords: ['lead','leadership','manage','management','team','delegate','strategy','vision','direction','mentor','coach'] },
  { label: 'Public Speaking',  keywords: ['speak','speaking','present','presentation','audience','talk','speech','stage','pitch','demo'] },
  { label: 'Marketing',        keywords: ['market','marketing','growth','acquire','acquisition','brand','launch','campaign','seo','ads','analytics'] },
  { label: 'Sales',            keywords: ['sell','selling','sale','sales','close','customer','client','deal','convert','prospect','outreach'] },
  { label: 'Creativity',       keywords: ['creative','creativity','art','artist','music','draw','sketch','brainstorm','ideate','design thinking','innovation'] },
  { label: 'Systems Thinking', keywords: ['system','process','framework','workflow','automation','pipeline','architecture','structure','optimize','efficiency'] },
]

// ── Belief signal words ──────────────────────────────────────────────────────

const BELIEF_SIGNALS = [
  'realize','realized','believe','belief','convinced','principle','truth',
  'value','lesson','learned','understand','understood','insight','clarity',
  'accept','accepted','know now','turns out','discovered','epiphany'
]

// ── Person extraction patterns ───────────────────────────────────────────────

const PERSON_PATTERNS = [
  /(?:with|met|talked?(?:\s+to)?|called|emailed?|messaged?|spoke\s+with|chatted?\s+with)\s+([A-Z][a-z]{2,20}(?:\s+[A-Z][a-z]{2,20})?)/g,
  /([A-Z][a-z]{2,20})\s+(?:said|told|mentioned|suggested|helped|showed|asked|thinks?|believes?|recommended)/g,
  /@([A-Z][a-z]{2,20})/g,
]

// ── Relation-word patterns ───────────────────────────────────────────────────

const CAUSAL_RE  = /(?:led\s+to|leads?\s+to|because\s+of|caused\s+by|resulted?\s+in|which\s+caused|due\s+to|enabled|made\s+possible)/i
const SUPPORT_RE = /(?:helps?|supports?|allows?\s+me\s+to|enables?|makes?\s+it\s+easier|reinforces?|builds?\s+on)/i
const BLOCK_RE   = /(?:blocked?\s+by|blocking|struggling\s+with|can'?t\s+because|prevented?\s+by|held\s+back|obstacle)/i
const CONTRA_RE  = /(?:contradicts?|conflicts?\s+with|inconsistent|but\s+then|despite|yet\s+i|however\s+i)/i

// ── Helpers ───────────────────────────────────────────────────────────────────

function tokenize(text: string): string[] {
  return (text.toLowerCase().match(/\b[a-z]{4,}\b/g) ?? []).filter(w => !STOP.has(w))
}

function classifyRelation(content: string): KnowledgeEdge['relation'] {
  if (CAUSAL_RE.test(content))  return 'leads_to'
  if (SUPPORT_RE.test(content)) return 'supports'
  if (BLOCK_RE.test(content))   return 'blocks'
  if (CONTRA_RE.test(content))  return 'contradicts'
  return 'related_to'
}

// ── GraphBuilder ─────────────────────────────────────────────────────────────

export class GraphBuilder {
  constructor(private db: SqlDatabase) {}

  build(memories: Memory[], projects: Project[]): BuildResult {
    this.clearAutoNodes()
    const now = Date.now()
    let nodesCreated = 0
    let edgesCreated = 0

    // nodeId → Set of source memoryIds (for co-occurrence edge detection)
    const nodeSourceMap = new Map<string, Set<string>>()
    // memoryId → Set of nodeIds derived from it (reverse index)
    const memToNodes    = new Map<string, Set<string>>()

    const track = (nodeId: string, memIds: string[]) => {
      const existing = nodeSourceMap.get(nodeId) ?? new Set()
      memIds.forEach(id => {
        existing.add(id)
        const rev = memToNodes.get(id) ?? new Set()
        rev.add(nodeId)
        memToNodes.set(id, rev)
      })
      nodeSourceMap.set(nodeId, existing)
    }

    // ── Project nodes ─────────────────────────────────────────────────────

    const projectNodeIds = new Map<string, string>() // projectId → nodeId
    projects.forEach(p => {
      const weight = p.status === 'completed' ? 1.8 : p.status === 'active' ? 1.3 : p.status === 'paused' ? 0.9 : 0.5
      const { id, wasCreated } = this.upsertNode(p.name, 'project', weight,
        { auto: true, status: p.status, phase: p.phase, projectId: p.id }, now)
      projectNodeIds.set(p.id, id)
      track(id, [])
      if (wasCreated) nodesCreated++
    })

    // ── Goal nodes ────────────────────────────────────────────────────────

    const goalNodeIds = new Map<string, string>() // memId → nodeId
    memories
      .filter(m => m.type === 'goal' && m.importance >= 0.4)
      .sort((a, b) => b.importance - a.importance)
      .slice(0, 25)
      .forEach(gm => {
        const label = this.cleanGoalLabel(gm.content)
        if (label.length < 5) return
        const { id, wasCreated } = this.upsertNode(label, 'goal', gm.importance,
          { auto: true, memoryId: gm.id }, now)
        goalNodeIds.set(gm.id, id)
        track(id, [gm.id])
        if (wasCreated) nodesCreated++
      })

    // ── Habit nodes ───────────────────────────────────────────────────────

    const habitNodeIds = new Map<string, string>() // memId → nodeId
    this.clusterHabits(memories.filter(m => m.type === 'habit')).forEach(cluster => {
      const weight = Math.min(0.6 + cluster.members.length * 0.15, 2.0)
      const { id, wasCreated } = this.upsertNode(cluster.label, 'habit', weight,
        { auto: true, memberIds: cluster.members.slice(0, 8).map(m => m.id), memberCount: cluster.members.length }, now)
      cluster.members.forEach(m => habitNodeIds.set(m.id, id))
      track(id, cluster.members.map(m => m.id))
      if (wasCreated) nodesCreated++
    })

    // ── Skill nodes ───────────────────────────────────────────────────────

    const skillNodeIds = new Map<string, string>() // skill label → nodeId
    SKILL_DICT.forEach(skill => {
      const matched = memories.filter(m =>
        skill.keywords.some(kw => m.content.toLowerCase().includes(kw))
      )
      if (matched.length < 2) return
      const weight = Math.min(0.5 + matched.length * 0.12, 1.8)
      const { id, wasCreated } = this.upsertNode(skill.label, 'skill', weight,
        { auto: true, memberCount: matched.length }, now)
      skillNodeIds.set(skill.label, id)
      track(id, matched.map(m => m.id))
      if (wasCreated) nodesCreated++
    })

    // ── Belief nodes ──────────────────────────────────────────────────────

    const beliefNodeIds = new Map<string, string>()
    memories
      .filter(m =>
        (m.type === 'reflection' || m.type === 'journal') &&
        m.importance >= 0.5 &&
        BELIEF_SIGNALS.some(sig => m.content.toLowerCase().includes(sig))
      )
      .slice(0, 10)
      .forEach(bm => {
        const label = this.extractBeliefLabel(bm.content)
        if (label.length < 8) return
        const { id, wasCreated } = this.upsertNode(label, 'belief', bm.importance,
          { auto: true, memoryId: bm.id }, now)
        beliefNodeIds.set(bm.id, id)
        track(id, [bm.id])
        if (wasCreated) nodesCreated++
      })

    // ── Person nodes ──────────────────────────────────────────────────────

    const personFreq = new Map<string, string[]>() // name → memoryIds
    memories.forEach(m => {
      const seen = new Set<string>()
      PERSON_PATTERNS.forEach(pat => {
        const re = new RegExp(pat.source, pat.flags)
        let match
        while ((match = re.exec(m.content)) !== null) {
          const name = match[1]?.trim()
          if (!name || name.length < 3 || STOP.has(name.toLowerCase())) continue
          if (seen.has(name)) continue
          seen.add(name)
          const arr = personFreq.get(name) ?? []
          arr.push(m.id)
          personFreq.set(name, arr)
        }
      })
    })

    personFreq.forEach((memIds, name) => {
      if (memIds.length < 2) return
      const weight = Math.min(0.5 + memIds.length * 0.2, 1.8)
      const { id, wasCreated } = this.upsertNode(name, 'person', weight,
        { auto: true, mentionCount: memIds.length }, now)
      track(id, memIds)
      if (wasCreated) nodesCreated++
    })

    // ── Outcome nodes (high-importance reflections without belief signal) ─

    memories
      .filter(m =>
        m.type === 'reflection' && m.importance >= 0.65 &&
        !BELIEF_SIGNALS.some(sig => m.content.toLowerCase().includes(sig))
      )
      .slice(0, 8)
      .forEach(om => {
        const label = om.content.length > 50 ? om.content.slice(0, 47) + '…' : om.content
        const { id, wasCreated } = this.upsertNode(label, 'outcome', om.importance,
          { auto: true, memoryId: om.id }, now)
        track(id, [om.id])
        if (wasCreated) nodesCreated++
      })

    // ── Edges ─────────────────────────────────────────────────────────────

    // 1. Co-occurrence: nodes sharing a source memory → related_to
    memToNodes.forEach(nodeIds => {
      const arr = Array.from(nodeIds)
      for (let i = 0; i < arr.length; i++) {
        for (let j = i + 1; j < arr.length; j++) {
          if (this.insertEdge(arr[i], arr[j], 'related_to', 0.6)) edgesCreated++
        }
      }
    })

    // 2. Explicit relation words in memory content → typed edges
    memories.forEach(m => {
      const relatedNodes = Array.from(memToNodes.get(m.id) ?? [])
      if (relatedNodes.length < 2) return
      const rel = classifyRelation(m.content)
      if (rel === 'related_to') return // already handled by co-occurrence
      for (let i = 0; i < relatedNodes.length; i++) {
        for (let j = i + 1; j < relatedNodes.length; j++) {
          if (this.insertEdge(relatedNodes[i], relatedNodes[j], rel, 0.8)) edgesCreated++
        }
      }
    })

    // 3. Project ↔ Goal: keyword overlap on full memory content (not truncated label)
    goalNodeIds.forEach((goalNodeId, goalMemId) => {
      const goalMem = memories.find(m => m.id === goalMemId)
      if (!goalMem) return
      const goalWords = new Set(tokenize(goalMem.content))

      projectNodeIds.forEach((projNodeId, projId) => {
        const proj = projects.find(p => p.id === projId)
        if (!proj) return
        const projText = `${proj.name} ${proj.description} ${proj.tags.join(' ')}`
        const projWords = tokenize(projText)
        const overlap = projWords.filter(w => goalWords.has(w)).length
        if (overlap >= 1) {
          if (this.insertEdge(goalNodeId, projNodeId, 'leads_to', Math.min(0.3 + overlap * 0.2, 1))) edgesCreated++
        }
      })
    })

    // 4. Skill → Goals / Projects / Habits (keyword overlap)
    skillNodeIds.forEach((skillNodeId, skillLabel) => {
      const skillDef = SKILL_DICT.find(s => s.label === skillLabel)
      if (!skillDef) return
      const skillKws = new Set(skillDef.keywords)

      const checkConnect = (otherNodeId: string, rel: KnowledgeEdge['relation']) => {
        if (skillNodeId === otherNodeId) return
        const srcIds = nodeSourceMap.get(otherNodeId)
        if (!srcIds) return
        const hasOverlap = Array.from(srcIds).some(memId => {
          const m = memories.find(x => x.id === memId)
          return m ? m.content.toLowerCase().split(/\W+/).some(w => skillKws.has(w)) : false
        })
        if (hasOverlap) {
          if (this.insertEdge(skillNodeId, otherNodeId, rel, 0.55)) edgesCreated++
        }
      }

      goalNodeIds.forEach(gId => checkConnect(gId, 'supports'))
      projectNodeIds.forEach(pId => checkConnect(pId, 'supports'))
      habitNodeIds.forEach(hId => {
        const uniqueHabitNodes = new Set(Array.from(habitNodeIds.values()))
        uniqueHabitNodes.forEach(hNodeId => checkConnect(hNodeId, 'related_to'))
      })
    })

    // 5. Habit → Project via project_update memories
    const projUpdateMems = memories.filter(m => m.type === 'project_update')
    const processedHabitProjEdges = new Set<string>()
    habitNodeIds.forEach(habitNodeId => {
      projectNodeIds.forEach((projNodeId) => {
        const key = `${habitNodeId}:${projNodeId}`
        if (processedHabitProjEdges.has(key)) return
        const habitSrcs = nodeSourceMap.get(habitNodeId)
        if (!habitSrcs) return
        const habitWords = new Set<string>()
        habitSrcs.forEach(memId => {
          const m = memories.find(x => x.id === memId)
          if (m) tokenize(m.content).forEach(w => habitWords.add(w))
        })
        const hasOverlap = projUpdateMems.some(m =>
          tokenize(m.content).some(w => habitWords.has(w))
        )
        if (hasOverlap) {
          if (this.insertEdge(habitNodeId, projNodeId, 'supports', 0.45)) edgesCreated++
          processedHabitProjEdges.add(key)
        }
      })
    })

    // 6. Person → Project / Goal (person appears in memory, memory generated a node)
    // Already handled by co-occurrence — person nodes track their source memIds
    // which are shared with goal/habit nodes from same memories.

    return { nodesCreated, edgesCreated, graph: this.readGraph() }
  }

  // ── Private helpers ──────────────────────────────────────────────────────

  /** Upsert by normalized label + type. Returns id and whether it was newly created. */
  private upsertNode(
    label: string, type: string, weight: number,
    metadata: Record<string, unknown>, now: number
  ): { id: string; wasCreated: boolean } {
    const existing = this.db
      .prepare('SELECT id, weight FROM kg_nodes WHERE lower(label) = lower(?) AND type = ?')
      .get(label, type) as { id: string; weight: number } | undefined

    if (existing) {
      if (weight > existing.weight) {
        this.db.prepare('UPDATE kg_nodes SET weight = ? WHERE id = ?').run(weight, existing.id)
      }
      return { id: existing.id, wasCreated: false }
    }

    const id = uuid()
    this.db.prepare(
      'INSERT INTO kg_nodes (id, label, type, weight, metadata, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(id, label, type, weight, JSON.stringify(metadata), now)
    return { id, wasCreated: true }
  }

  /** Insert edge, deduplicating bidirectionally. Returns true if inserted. */
  private insertEdge(
    sourceId: string, targetId: string,
    relation: string, weight: number
  ): boolean {
    if (sourceId === targetId) return false
    const existing = this.db.prepare(
      `SELECT id FROM kg_edges
       WHERE ((source_id = ? AND target_id = ?) OR (source_id = ? AND target_id = ?))
         AND relation = ?`
    ).get(sourceId, targetId, targetId, sourceId, relation)
    if (existing) return false
    this.db.prepare(
      'INSERT INTO kg_edges (id, source_id, target_id, relation, weight) VALUES (?, ?, ?, ?, ?)'
    ).run(uuid(), sourceId, targetId, relation, weight)
    return true
  }

  private clearAutoNodes(): void {
    const rows = this.db
      .prepare("SELECT id FROM kg_nodes WHERE metadata LIKE '%\"auto\":true%'")
      .all() as { id: string }[]
    rows.forEach(row => {
      this.db.prepare('DELETE FROM kg_edges WHERE source_id = ? OR target_id = ?').run(row.id, row.id)
      this.db.prepare('DELETE FROM kg_nodes WHERE id = ?').run(row.id)
    })
  }

  private cleanGoalLabel(content: string): string {
    let s = content.replace(PREAMBLE_RE, '').trim()
    // Take up to first sentence break
    const breakAt = s.search(/[.!?\n]/)
    if (breakAt > 15 && breakAt < 90) s = s.slice(0, breakAt).trim()
    // Capitalize
    s = s.charAt(0).toUpperCase() + s.slice(1)
    return s.length > 52 ? s.slice(0, 49) + '…' : s
  }

  private extractBeliefLabel(content: string): string {
    const sentences = content.split(/[.!?\n]+/).map(s => s.trim()).filter(s => s.length > 10)
    const hit = sentences.find(s => BELIEF_SIGNALS.some(sig => s.toLowerCase().includes(sig)))
    const raw = (hit ?? sentences[0] ?? content).trim()
    const s = raw.charAt(0).toUpperCase() + raw.slice(1)
    return s.length > 52 ? s.slice(0, 49) + '…' : s
  }

  private clusterHabits(habitMems: Memory[]): { label: string; members: Memory[] }[] {
    if (habitMems.length === 0) return []
    const clusters: { label: string; members: Memory[] }[] = []
    const assigned = new Set<string>()

    // First pass: match against skill dict for clean labels
    SKILL_DICT.forEach(skill => {
      const matched = habitMems.filter(m =>
        !assigned.has(m.id) &&
        skill.keywords.some(kw => m.content.toLowerCase().includes(kw))
      )
      if (matched.length >= 1) {
        matched.forEach(m => assigned.add(m.id))
        clusters.push({ label: skill.label, members: matched })
      }
    })

    // Second pass: keyword frequency for remaining
    const remaining = habitMems.filter(m => !assigned.has(m.id))
    const freq: Record<string, Memory[]> = {}
    remaining.forEach(m => {
      new Set(tokenize(m.content)).forEach(token => {
        if (!freq[token]) freq[token] = []
        freq[token].push(m)
      })
    })
    Object.entries(freq)
      .filter(([, mems]) => mems.length >= 2)
      .sort((a, b) => b[1].length - a[1].length)
      .slice(0, 5)
      .forEach(([token, mems]) => {
        clusters.push({
          label: token.charAt(0).toUpperCase() + token.slice(1) + ' practice',
          members: mems
        })
      })

    return clusters.slice(0, 12)
  }

  // ── Public API ────────────────────────────────────────────────────────────

  readGraph(): KnowledgeGraphData {
    const nodes = (this.db
      .prepare('SELECT * FROM kg_nodes ORDER BY weight DESC, created_at DESC')
      .all() as Record<string, unknown>[])
      .map(row => ({
        id: row.id as string,
        label: row.label as string,
        type: row.type as string,
        weight: row.weight as number,
        metadata: JSON.parse(row.metadata as string),
        createdAt: row.created_at as number
      }))

    const edges = (this.db
      .prepare('SELECT * FROM kg_edges')
      .all() as Record<string, unknown>[])
      .map(row => ({
        id: row.id as string,
        sourceId: row.source_id as string,
        targetId: row.target_id as string,
        relation: row.relation as string,
        weight: row.weight as number
      }))

    return { nodes, edges } as unknown as KnowledgeGraphData
  }

  addManualNode(label: string, type: string): KnowledgeGraphData {
    const id = uuid()
    this.db.prepare(
      'INSERT INTO kg_nodes (id, label, type, weight, metadata, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(id, label, type, 1.0, JSON.stringify({ auto: false }), Date.now())
    return this.readGraph()
  }

  removeNode(nodeId: string): void {
    this.db.prepare('DELETE FROM kg_edges WHERE source_id = ? OR target_id = ?').run(nodeId, nodeId)
    this.db.prepare('DELETE FROM kg_nodes WHERE id = ?').run(nodeId)
  }
}
