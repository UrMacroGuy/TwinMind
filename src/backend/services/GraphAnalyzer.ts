/**
 * GraphAnalyzer — NVIDIA NIM-powered analysis of the Knowledge Graph.
 *
 * Uses NVIDIA NIM when a graph API key is provided via the process
 * environment. Otherwise it falls back to local structural analysis.
 *
 * What it does:
 *   1. Receives the built graph (nodes + edges) and top memories
 *   2. Sends them to NVIDIA NIM (llama-3.1-8b-instruct)
 *   3. Returns structured insights: what the graph reveals about the user's life
 *
 * Value to the user:
 *   - Which goals have no supporting habits (orphaned goals)
 *   - Which skills connect to the most things (leverage points)
 *   - Where conflicts exist between beliefs and goals
 *   - What theme everything in their life orbits around
 */

import * as https from 'https'
import type { Memory, KnowledgeGraphData, GraphAnalysis, GraphInsight } from '../../shared/types'

// ── Dedicated graph-only API key ──────────────────────────────────────────────
const GRAPH_HOSTNAME = 'integrate.api.nvidia.com'
const GRAPH_PATH     = '/v1/chat/completions'
const GRAPH_MODEL    = 'meta/llama-3.1-8b-instruct'

function getGraphApiKey(): string {
  if (typeof process === 'undefined') return ''
  return process.env.NVIDIA_GRAPH_API_KEY ?? process.env.NVIDIA_API_KEY ?? ''
}

// ─────────────────────────────────────────────────────────────────────────────

function httpsPost(body: string): Promise<string> {
  const apiKey = getGraphApiKey()
  if (!apiKey) return Promise.reject(new Error('NVIDIA graph API key not configured'))

  return new Promise((resolve, reject) => {
    const options: https.RequestOptions = {
      hostname: GRAPH_HOSTNAME,
      path:     GRAPH_PATH,
      method:   'POST',
      headers: {
        'Content-Type':   'application/json',
        'Authorization':  `Bearer ${apiKey}`,
        'Content-Length': Buffer.byteLength(body)
      }
    }

    const req = https.request(options, res => {
      let data = ''
      res.on('data', chunk => { data += chunk })
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data)
          const content = parsed?.choices?.[0]?.message?.content ?? ''
          if (!content) reject(new Error(`NVIDIA graph API empty response: ${data.slice(0, 200)}`))
          else resolve(content)
        } catch (e) {
          reject(new Error(`NVIDIA graph API parse error: ${String(e)}`))
        }
      })
    })

    req.on('error', reject)
    req.setTimeout(25_000, () => { req.destroy(); reject(new Error('NVIDIA graph API timeout')) })
    req.write(body)
    req.end()
  })
}

async function callNvidia(prompt: string, maxTokens = 400): Promise<string> {
  const body = JSON.stringify({
    model:       GRAPH_MODEL,
    messages:    [{ role: 'user', content: prompt }],
    max_tokens:  maxTokens,
    temperature: 0.3
  })
  return httpsPost(body)
}

// ── Graph serializer ─────────────────────────────────────────────────────────

function serializeGraph(graph: KnowledgeGraphData, memories: Memory[]): string {
  const nodeLines = graph.nodes
    .sort((a, b) => (b.weight ?? 1) - (a.weight ?? 1))
    .slice(0, 40)
    .map(n => `  [${n.type.toUpperCase()}] "${n.label}" (weight:${(n.weight ?? 1).toFixed(1)})`)
    .join('\n')

  const edgeLines = graph.edges
    .slice(0, 50)
    .map(e => {
      const src = graph.nodes.find(n => n.id === e.sourceId)?.label ?? '?'
      const tgt = graph.nodes.find(n => n.id === e.targetId)?.label ?? '?'
      return `  "${src}" --[${e.relation}]--> "${tgt}"`
    })
    .join('\n')

  const memSnippets = [...memories]
    .sort((a, b) => b.importance - a.importance)
    .slice(0, 10)
    .map(m => `  [${m.type}] "${m.content.slice(0, 120)}"`)
    .join('\n')

  return `NODES (${graph.nodes.length} total, showing top 40):\n${nodeLines}\n\nEDGES (${graph.edges.length} total, showing top 50):\n${edgeLines}\n\nKEY MEMORIES (top 10 by importance):\n${memSnippets}`
}

// ── Orphan detection (local, no API needed) ───────────────────────────────────

function detectOrphanedGoals(graph: KnowledgeGraphData): string[] {
  const goalNodes = graph.nodes.filter(n => n.type === 'goal')
  const supportedGoalIds = new Set(
    graph.edges
      .filter(e => e.relation === 'supports' || e.relation === 'leads_to')
      .map(e => e.targetId)
  )
  return goalNodes
    .filter(n => !supportedGoalIds.has(n.id))
    .map(n => n.label)
    .slice(0, 5)
}

// ── Fallback (no API, pure structural analysis) ───────────────────────────────

function buildFallbackAnalysis(graph: KnowledgeGraphData, memories: Memory[]): GraphAnalysis {
  const orphanedGoals = detectOrphanedGoals(graph)

  // Connection counts
  const connectionCount: Record<string, number> = {}
  graph.edges.forEach(e => {
    connectionCount[e.sourceId] = (connectionCount[e.sourceId] ?? 0) + 1
    connectionCount[e.targetId] = (connectionCount[e.targetId] ?? 0) + 1
  })
  const mostConnected = graph.nodes
    .sort((a, b) => (connectionCount[b.id] ?? 0) - (connectionCount[a.id] ?? 0))[0]

  const typeCount: Record<string, number> = {}
  graph.nodes.forEach(n => { typeCount[n.type] = (typeCount[n.type] ?? 0) + 1 })
  const dominantType = Object.entries(typeCount).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'unknown'

  const blockEdges = graph.edges.filter(e => e.relation === 'blocks')
  const contradictEdges = graph.edges.filter(e => e.relation === 'contradicts')

  const insights: GraphInsight[] = []

  if (mostConnected) {
    insights.push({
      type: 'strength',
      title: `"${mostConnected.label}" is your hub`,
      body: `This node connects to ${connectionCount[mostConnected.id] ?? 0} other elements — it's the central thread running through most of your logged activity.`,
      relatedNodes: [mostConnected.label]
    })
  }

  if (orphanedGoals.length > 0) {
    insights.push({
      type: 'gap',
      title: `${orphanedGoals.length} goal${orphanedGoals.length > 1 ? 's' : ''} with no support`,
      body: `"${orphanedGoals.slice(0, 2).join('", "')}" ${orphanedGoals.length > 1 ? 'have' : 'has'} no habits or skills connected to ${orphanedGoals.length > 1 ? 'them' : 'it'}. Goals without supporting structure tend to stay aspirational.`,
      relatedNodes: orphanedGoals
    })
  }

  if (blockEdges.length > 0) {
    const blocked = graph.nodes.find(n => n.id === blockEdges[0].targetId)
    insights.push({
      type: 'conflict',
      title: `${blockEdges.length} blocking relationship${blockEdges.length > 1 ? 's' : ''} detected`,
      body: blocked
        ? `"${blocked.label}" appears to be blocked. Unresolved blocks are where intentions die — worth examining directly.`
        : `${blockEdges.length} elements in your graph are actively blocking others.`,
      relatedNodes: blocked ? [blocked.label] : []
    })
  }

  if (contradictEdges.length > 0) {
    insights.push({
      type: 'conflict',
      title: 'Contradicting elements found',
      body: `${contradictEdges.length} pairs of nodes contradict each other in your logged experience. This is often where values and behavior diverge.`
    })
  }

  const skillCount = graph.nodes.filter(n => n.type === 'skill').length
  if (skillCount > 0) {
    insights.push({
      type: 'pattern',
      title: `${skillCount} skills actively building`,
      body: `You're developing ${skillCount} distinct skill areas. The graph shows how they connect to your goals and projects — follow the "supports" edges to see which skills have the most leverage.`
    })
  }

  return {
    summary: `Your graph has ${graph.nodes.length} nodes and ${graph.edges.length} connections across ${Object.keys(typeCount).length} categories. The dominant element type is ${dominantType}s.`,
    insights: insights.slice(0, 5),
    dominantTheme: mostConnected?.label ?? dominantType,
    orphanedGoals,
    generatedAt: Date.now()
  }
}

// ── Main export ───────────────────────────────────────────────────────────────

export class GraphAnalyzer {

  /**
   * Full AI analysis of the knowledge graph using the dedicated NVIDIA key.
   * Falls back to structural analysis if the API call fails.
   */
  async analyze(graph: KnowledgeGraphData, memories: Memory[]): Promise<GraphAnalysis> {
    if (graph.nodes.length === 0) {
      return {
        summary: 'The graph is empty — use Auto-Analyze to extract your knowledge structure from your memories.',
        insights: [],
        dominantTheme: '',
        orphanedGoals: [],
        generatedAt: Date.now()
      }
    }

    const orphanedGoals = detectOrphanedGoals(graph)
    const graphText     = serializeGraph(graph, memories)

    const prompt = `You are analyzing someone's personal knowledge graph — a map of how the key elements in their life connect.

${graphText}

Analyze this graph and return ONLY valid JSON matching this exact schema (no markdown, no explanation):
{
  "summary": "<2-3 sentence overview of what this graph reveals about the person's life structure>",
  "dominantTheme": "<the single most central theme or node everything orbits around>",
  "insights": [
    {
      "type": "strength|gap|conflict|pattern|recommendation",
      "title": "<short title, max 8 words>",
      "body": "<2-3 sentences, specific and personal, reference actual node names>",
      "relatedNodes": ["<node label>", "<node label>"]
    }
  ]
}

Rules:
- Generate exactly 4 insights
- Each insight must reference actual node labels from the graph
- "gap" = goals with no supporting structure, missing connections
- "strength" = well-connected clusters, active skill-goal links
- "conflict" = blocks or contradictions between nodes
- "pattern" = recurring behavior or connection type across the graph
- "recommendation" = one concrete next action based on what the graph shows
- Be specific — name the actual nodes, not generic statements
- Do not wrap JSON in markdown code blocks`

    try {
      const raw = await callNvidia(prompt, 500)

      // Strip markdown code fences if the model adds them
      const cleaned = raw
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```\s*$/, '')
        .trim()

      const parsed = JSON.parse(cleaned) as {
        summary: string
        dominantTheme: string
        insights: GraphInsight[]
      }

      return {
        summary:       parsed.summary ?? '',
        insights:      (parsed.insights ?? []).slice(0, 5),
        dominantTheme: parsed.dominantTheme ?? '',
        orphanedGoals,
        generatedAt:   Date.now()
      }
    } catch (err) {
      console.error('[GraphAnalyzer] NVIDIA call failed, using structural fallback:', err)
      return buildFallbackAnalysis(graph, memories)
    }
  }

  /**
   * Quick per-node insight: what does this specific node mean in context?
   * Used when the user clicks a node in the graph.
   */
  async explainNode(
    nodeLabel: string,
    nodeType: string,
    connectedLabels: string[],
    sourceMemories: Memory[]
  ): Promise<string> {
    if (sourceMemories.length === 0 && connectedLabels.length === 0) {
      return `"${nodeLabel}" is a ${nodeType} node. Add more memories referencing this to see deeper connections.`
    }

    const memSnippets = sourceMemories
      .slice(0, 3)
      .map(m => `"${m.content.slice(0, 150)}"`)
      .join('\n')

    const prompt = `In 2 sentences, explain what "${nodeLabel}" (a ${nodeType}) means in this person's life based on these signals.

Connected to: ${connectedLabels.slice(0, 8).join(', ')}
Source memories:
${memSnippets}

Write in second person ("You"). Be specific, not generic. Reference actual connected nodes by name.`

    try {
      return await callNvidia(prompt, 120)
    } catch {
      return `"${nodeLabel}" connects to ${connectedLabels.length} other elements in your life, appearing in ${sourceMemories.length} recorded memories.`
    }
  }
}
