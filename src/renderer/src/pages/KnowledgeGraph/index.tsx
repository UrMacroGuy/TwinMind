import { useEffect, useState, useRef, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Network, Plus, Trash2, Zap, Search, X,
  ChevronRight, ArrowRight, Link, FileText
} from 'lucide-react'
import Modal from '@components/ui/Modal'
import { Input } from '@components/ui/Input'
import EmptyState from '@components/ui/EmptyState'
import ProGate from '@components/ui/ProGate'
import KnowledgeGraphCanvas, { NODE_COLORS } from '@components/graph/KnowledgeGraph'
import type { KnowledgeGraphData, KnowledgeNode, Memory } from '../../../../shared/types'
import { format } from 'date-fns'

// ── Types ─────────────────────────────────────────────────────────────────────

const NODE_TYPES = ['goal', 'habit', 'project', 'belief', 'person', 'skill', 'outcome'] as const
type NodeType = typeof NODE_TYPES[number]

const RELATION_LABELS: Record<string, string> = {
  leads_to: '→ leads to', supports: '↗ supports',
  blocks: '⊗ blocks', contradicts: '≠ contradicts',
  requires: '← requires', related_to: '~ related to'
}

// ── Add Node Modal ────────────────────────────────────────────────────────────

function AddNodeModal({ open, onClose, onAdded }: {
  open: boolean; onClose: () => void; onAdded: () => void
}) {
  const [label, setLabel] = useState('')
  const [type, setType]   = useState<NodeType>('goal')
  const [saving, setSaving] = useState(false)

  const save = async () => {
    if (!label.trim()) return
    setSaving(true)
    await window.api.graph.addNode({ label: label.trim(), type })
    onAdded()
    setLabel('')
    setType('goal')
    setSaving(false)
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title="Add Node" width="sm">
      <div className="space-y-4">
        <Input
          label="Label"
          value={label}
          onChange={e => setLabel(e.target.value)}
          placeholder="e.g. Ship v2, Daily writing…"
          onKeyDown={e => e.key === 'Enter' && save()}
        />
        <div>
          <p className="text-[11px] text-white/32 mb-2.5 font-medium uppercase tracking-wider">Type</p>
          <div className="flex flex-wrap gap-1.5">
            {NODE_TYPES.map(t => {
              const color = NODE_COLORS[t] ?? '#888'
              const isSel = type === t
              return (
                <motion.button
                  key={t}
                  onClick={() => setType(t)}
                  whileTap={{ scale: 0.95 }}
                  className={`px-2.5 py-1 text-[11px] rounded-lg border transition-all flex items-center gap-1.5 ${
                    isSel
                      ? 'bg-white/10 border-white/20 text-white/80'
                      : 'bg-white/[0.03] border-white/[0.06] text-white/35 hover:text-white/55'
                  }`}
                >
                  <div
                    className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                    style={{ backgroundColor: isSel ? color : 'rgba(255,255,255,0.15)', boxShadow: isSel ? `0 0 4px ${color}60` : 'none' }}
                  />
                  {t}
                </motion.button>
              )
            })}
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-1">
          <button onClick={onClose} className="px-4 py-2 text-[12px] text-white/30 hover:text-white/58 transition-colors">Cancel</button>
          <motion.button
            onClick={save} disabled={saving || !label.trim()}
            whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
            className="px-4 py-2 text-[12px] rounded-lg bg-white/[0.08] border border-white/[0.12] text-white/72 hover:bg-white/[0.12] disabled:opacity-40 transition-all"
          >
            {saving ? 'Adding…' : 'Add Node'}
          </motion.button>
        </div>
      </div>
    </Modal>
  )
}

// ── Right detail panel ────────────────────────────────────────────────────────

function DetailPanel({
  node, graphData, sourceMemories, onClose, onRemove
}: {
  node: KnowledgeNode
  graphData: KnowledgeGraphData
  sourceMemories: Memory[]
  onClose: () => void
  onRemove: () => void
}) {
  const color = NODE_COLORS[node.type] ?? '#888'

  const connections = graphData.edges
    .filter(e => e.sourceId === node.id || e.targetId === node.id)
    .map(e => {
      const isOut  = e.sourceId === node.id
      const otherId = isOut ? e.targetId : e.sourceId
      const other   = graphData.nodes.find(n => n.id === otherId)
      return { other, relation: e.relation, isOut }
    })
    .filter(c => c.other != null)

  return (
    <motion.div
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 24 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="w-64 flex-shrink-0 border-l border-white/[0.05] bg-white/[0.008] flex flex-col overflow-hidden"
    >
      {/* Header */}
      <div className="px-4 pt-4 pb-3 border-b border-white/[0.05]">
        <div className="flex items-start justify-between gap-2 mb-2">
          <div className="flex items-center gap-2 min-w-0">
            <div
              className="w-2 h-2 rounded-full flex-shrink-0"
              style={{ backgroundColor: color, boxShadow: `0 0 6px ${color}70` }}
            />
            <p className="text-[12px] font-semibold text-white/80 leading-snug truncate">{node.label}</p>
          </div>
          <button onClick={onClose} className="text-white/20 hover:text-white/50 flex-shrink-0 transition-colors mt-0.5">
            <X size={12} />
          </button>
        </div>
        <div className="flex items-center gap-2">
          <span
            className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full"
            style={{ backgroundColor: `${color}18`, color, border: `1px solid ${color}30` }}
          >
            {node.type}
          </span>
          <span className="text-[10px] text-white/22 font-mono">
            {(node.weight ?? 1).toFixed(1)} weight
          </span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-none">

        {/* Connections */}
        {connections.length > 0 && (
          <div className="px-4 pt-3.5 pb-2">
            <p className="text-[9px] font-semibold uppercase tracking-widest text-white/20 mb-2 flex items-center gap-1.5">
              <Link size={8} />
              Connections · {connections.length}
            </p>
            <div className="space-y-1.5">
              {connections.map((c, i) => {
                const otherColor = NODE_COLORS[c.other!.type] ?? '#888'
                const relLabel = RELATION_LABELS[c.relation] ?? c.relation
                return (
                  <div key={i} className="flex items-start gap-2">
                    <div className="flex-shrink-0 mt-1">
                      <ArrowRight
                        size={9}
                        className={c.isOut ? 'text-white/25' : 'text-white/15'}
                        style={{ transform: c.isOut ? 'none' : 'rotate(180deg)' }}
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] text-white/50 leading-snug truncate">{c.other!.label}</p>
                      <p className="text-[9px] mt-0.5" style={{ color: otherColor + 'aa' }}>
                        {relLabel}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Source memories */}
        {sourceMemories.length > 0 && (
          <div className="px-4 pt-3 pb-2 border-t border-white/[0.04]">
            <p className="text-[9px] font-semibold uppercase tracking-widest text-white/20 mb-2 flex items-center gap-1.5">
              <FileText size={8} />
              Source memories
            </p>
            <div className="space-y-2.5">
              {sourceMemories.map(m => (
                <div key={m.id} className="pl-2 border-l border-white/[0.07]">
                  <p className="text-[10px] text-white/38 leading-relaxed line-clamp-3">{m.content}</p>
                  <p className="text-[9px] text-white/18 mt-0.5 capitalize">
                    {m.type.replace('_', ' ')} · {format(new Date(m.createdAt), 'MMM d')}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Metadata */}
        {node.metadata && Object.keys(node.metadata).some(k => k !== 'auto' && k !== 'memoryId' && k !== 'memberIds') && (
          <div className="px-4 pt-3 pb-2 border-t border-white/[0.04]">
            <p className="text-[9px] font-semibold uppercase tracking-widest text-white/20 mb-2">Details</p>
            {node.metadata.status && (
              <p className="text-[10px] text-white/35">Status: <span className="text-white/55 capitalize">{String(node.metadata.status)}</span></p>
            )}
            {node.metadata.memberCount && (
              <p className="text-[10px] text-white/35">Sources: <span className="text-white/55">{String(node.metadata.memberCount)} entries</span></p>
            )}
            {node.metadata.mentionCount && (
              <p className="text-[10px] text-white/35">Mentions: <span className="text-white/55">{String(node.metadata.mentionCount)}×</span></p>
            )}
          </div>
        )}
      </div>

      {/* Footer actions */}
      <div className="px-4 py-3 border-t border-white/[0.05]">
        <motion.button
          onClick={onRemove}
          whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
          className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-[11px] text-red-400/50 hover:text-red-400/80 hover:bg-red-950/20 border border-red-900/15 hover:border-red-900/30 transition-all"
        >
          <Trash2 size={10} />
          Remove node
        </motion.button>
      </div>
    </motion.div>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function KnowledgeGraphPage() {
  const [graphData, setGraphData]         = useState<KnowledgeGraphData>({ nodes: [], edges: [] })
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)
  const [addNodeOpen, setAddNodeOpen]     = useState(false)
  const [autoBuilding, setAutoBuilding]   = useState(false)
  const [buildResult, setBuildResult]     = useState<{ nodesCreated: number; edgesCreated: number } | null>(null)
  const [typeFilters, setTypeFilters]     = useState<Set<string>>(new Set())
  const [searchQuery, setSearchQuery]     = useState('')
  const [sourceMemories, setSourceMemories] = useState<Memory[]>([])
  const containerRef = useRef<HTMLDivElement>(null)
  const [dims, setDims] = useState({ width: 800, height: 500 })

  // Load graph
  const load = async () => {
    const data = await window.api.graph.getData()
    setGraphData(data)
  }

  useEffect(() => {
    load()
    const obs = new ResizeObserver(entries => {
      for (const e of entries) setDims({ width: e.contentRect.width, height: e.contentRect.height })
    })
    if (containerRef.current) obs.observe(containerRef.current)
    return () => obs.disconnect()
  }, [])

  // Load source memories for selected node
  useEffect(() => {
    if (!selectedNodeId) { setSourceMemories([]); return }
    const node = graphData.nodes.find(n => n.id === selectedNodeId)
    if (!node?.metadata) { setSourceMemories([]); return }

    const memIds: string[] = []
    if (node.metadata.memoryId) memIds.push(node.metadata.memoryId as string)
    if (Array.isArray(node.metadata.memberIds)) memIds.push(...(node.metadata.memberIds as string[]))
    if (memIds.length === 0) { setSourceMemories([]); return }

    window.api.memory.list().then(allMems => {
      setSourceMemories(allMems.filter(m => memIds.includes(m.id)).slice(0, 3))
    }).catch(() => setSourceMemories([]))
  }, [selectedNodeId, graphData])

  // Filtered + searched graph
  const filteredData = useMemo(() => {
    let nodes = graphData.nodes
    if (typeFilters.size > 0) nodes = nodes.filter(n => typeFilters.has(n.type))
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      nodes = nodes.filter(n => n.label.toLowerCase().includes(q))
    }
    const visibleIds = new Set(nodes.map(n => n.id))
    const edges = graphData.edges.filter(e => visibleIds.has(e.sourceId) && visibleIds.has(e.targetId))
    return { nodes, edges }
  }, [graphData, typeFilters, searchQuery])

  // Search highlight: first matching node
  const highlightNodeId = useMemo(() => {
    if (!searchQuery.trim()) return null
    return filteredData.nodes[0]?.id ?? null
  }, [searchQuery, filteredData])

  // Type counts
  const typeCounts = useMemo(() => {
    const counts: Record<string, number> = {}
    graphData.nodes.forEach(n => { counts[n.type] = (counts[n.type] ?? 0) + 1 })
    return counts
  }, [graphData])

  const toggleType = (type: string) => {
    setTypeFilters(prev => {
      const next = new Set(prev)
      if (next.has(type)) next.delete(type)
      else next.add(type)
      return next
    })
  }

  const handleAutoBuild = async () => {
    setAutoBuilding(true)
    setBuildResult(null)
    setSelectedNodeId(null)
    try {
      const result = await window.api.graph.autoBuild() as { nodesCreated: number; edgesCreated: number; graph: KnowledgeGraphData }
      setGraphData(result.graph)
      setBuildResult({ nodesCreated: result.nodesCreated, edgesCreated: result.edgesCreated })
    } finally { setAutoBuilding(false) }
  }

  const handleRemoveSelected = async () => {
    if (!selectedNodeId) return
    await window.api.graph.removeNode(selectedNodeId)
    setSelectedNodeId(null)
    await load()
  }

  const selectedNode = graphData.nodes.find(n => n.id === selectedNodeId) ?? null

  return (
    <ProGate
      feature="knowledge_graph"
      title="Knowledge Graph"
      description="Visualize how your projects, goals, memories, habits, and beliefs interconnect in a living, explorable graph."
      icon={<Network size={20} className="text-amber-400/80" />}
    >
      <div className="flex h-full overflow-hidden">

        {/* ── Left control panel ──────────────────────────────────────────── */}
        <div className="w-48 flex-shrink-0 border-r border-white/[0.05] bg-white/[0.008] flex flex-col overflow-hidden">

          {/* Stats */}
          <div className="px-3 pt-3.5 pb-3 border-b border-white/[0.05]">
            <div className="flex items-center gap-2 mb-0.5">
              <Network size={10} className="text-white/22" />
              <p className="text-[10px] font-semibold text-white/35 uppercase tracking-widest">Knowledge Graph</p>
            </div>
            <p className="text-[10px] text-white/18 mt-0.5 tabular-nums">
              {filteredData.nodes.length} nodes · {filteredData.edges.length} edges
            </p>
          </div>

          <div className="flex-1 overflow-y-auto scrollbar-none p-3 space-y-3">

            {/* Actions */}
            <div className="space-y-1.5">
              <motion.button
                onClick={handleAutoBuild} disabled={autoBuilding}
                whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.97 }}
                className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-[11px] text-white/52 hover:text-white/78 hover:bg-white/[0.06] disabled:opacity-40 border border-white/[0.07] hover:border-white/[0.12] transition-all"
              >
                <motion.div
                  animate={{ rotate: autoBuilding ? 360 : 0 }}
                  transition={{ duration: 1, repeat: autoBuilding ? Infinity : 0, ease: 'linear' }}
                >
                  <Zap size={11} className={autoBuilding ? 'text-amber-400' : ''} />
                </motion.div>
                {autoBuilding ? 'Building…' : 'Auto-Build'}
              </motion.button>

              <motion.button
                onClick={() => setAddNodeOpen(true)}
                whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.97 }}
                className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-[11px] text-white/40 hover:text-white/65 hover:bg-white/[0.05] border border-white/[0.05] hover:border-white/[0.09] transition-all"
              >
                <Plus size={11} />
                Add Node
              </motion.button>
            </div>

            {/* Build result */}
            <AnimatePresence>
              {buildResult && (
                <motion.div
                  initial={{ opacity: 0, y: -4, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  className="px-2.5 py-2 rounded-lg bg-white/[0.04] border border-white/[0.07]"
                >
                  <p className="text-[10px] text-emerald-400/70 font-medium">Built</p>
                  <p className="text-[10px] text-white/28 mt-0.5">
                    +{buildResult.nodesCreated} nodes · +{buildResult.edgesCreated} edges
                  </p>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Search */}
            <div className="relative">
              <Search size={9} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-white/20 pointer-events-none" />
              <input
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search nodes…"
                className="w-full pl-7 pr-7 py-1.5 rounded-lg text-[11px] bg-white/[0.04] border border-white/[0.06] text-white/60 placeholder-white/20 focus:outline-none focus:border-white/[0.12] transition-colors"
              />
              {searchQuery && (
                <button onClick={() => setSearchQuery('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-white/20 hover:text-white/45">
                  <X size={9} />
                </button>
              )}
            </div>

            {/* Type filters */}
            {Object.keys(typeCounts).length > 0 && (
              <div>
                <p className="text-[9px] font-semibold uppercase tracking-widest text-white/20 px-0.5 mb-2">Filter by type</p>
                <div className="space-y-1">
                  {Object.entries(typeCounts).sort((a, b) => b[1] - a[1]).map(([type, count]) => {
                    const color = NODE_COLORS[type] ?? '#888'
                    const active = typeFilters.size === 0 || typeFilters.has(type)
                    return (
                      <motion.button
                        key={type}
                        onClick={() => toggleType(type)}
                        whileHover={{ x: 1 }}
                        className={`w-full flex items-center gap-2 px-1.5 py-1 rounded-md transition-all ${active ? '' : 'opacity-35'}`}
                      >
                        <div
                          className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                          style={{ backgroundColor: color, boxShadow: active ? `0 0 4px ${color}60` : 'none' }}
                        />
                        <span className="text-[10px] text-white/40 capitalize flex-1 text-left">{type}</span>
                        <span className="text-[9px] text-white/20 font-mono tabular-nums">{count}</span>
                      </motion.button>
                    )
                  })}
                </div>
                {typeFilters.size > 0 && (
                  <button
                    onClick={() => setTypeFilters(new Set())}
                    className="mt-1.5 text-[9px] text-white/22 hover:text-white/45 transition-colors flex items-center gap-1 px-1"
                  >
                    <X size={8} /> Clear filter
                  </button>
                )}
              </div>
            )}

            {/* Relation legend */}
            <div>
              <p className="text-[9px] font-semibold uppercase tracking-widest text-white/20 px-0.5 mb-2">Edge types</p>
              {[
                { rel: 'leads_to', color: '#a78bfa', dash: false },
                { rel: 'supports', color: '#4ade80', dash: true  },
                { rel: 'blocks',   color: '#f87171', dash: true  },
                { rel: 'related_to', color: 'rgba(255,255,255,0.3)', dash: true },
              ].map(({ rel, color, dash }) => (
                <div key={rel} className="flex items-center gap-2 px-0.5 py-0.5">
                  <svg width="18" height="6" className="flex-shrink-0">
                    <line x1="0" y1="3" x2="18" y2="3"
                      stroke={color} strokeWidth="1.5"
                      strokeDasharray={dash ? '3 3' : 'none'}
                    />
                  </svg>
                  <span className="text-[9.5px] text-white/25 capitalize">{rel.replace('_', ' ')}</span>
                </div>
              ))}
            </div>

          </div>
        </div>

        {/* ── Canvas ──────────────────────────────────────────────────────── */}
        <div ref={containerRef} className="flex-1 relative overflow-hidden bg-[#050505]">
          {filteredData.nodes.length === 0 && !searchQuery ? (
            <div className="flex items-center justify-center h-full">
              <EmptyState
                icon={<Network size={32} />}
                title="Knowledge graph is empty"
                description="Auto-build from your memories and projects, or add nodes manually."
                actions={[
                  { label: 'Auto-Build from data', description: 'Detect goals, skills, habits and links automatically', onClick: handleAutoBuild },
                  { label: 'Add your first node', description: 'Manually add a goal, habit, or belief', onClick: () => setAddNodeOpen(true) }
                ]}
              />
            </div>
          ) : filteredData.nodes.length === 0 && searchQuery ? (
            <div className="flex items-center justify-center h-full">
              <p className="text-[12px] text-white/25">No nodes match "{searchQuery}"</p>
            </div>
          ) : (
            <KnowledgeGraphCanvas
              data={filteredData}
              width={dims.width}
              height={dims.height}
              selectedNodeId={selectedNodeId}
              highlightNodeId={highlightNodeId}
              onNodeSelect={setSelectedNodeId}
            />
          )}
        </div>

        {/* ── Right detail panel ───────────────────────────────────────────── */}
        <AnimatePresence>
          {selectedNode && (
            <DetailPanel
              key={selectedNode.id}
              node={selectedNode}
              graphData={graphData}
              sourceMemories={sourceMemories}
              onClose={() => setSelectedNodeId(null)}
              onRemove={handleRemoveSelected}
            />
          )}
        </AnimatePresence>

      </div>

      <AddNodeModal
        open={addNodeOpen}
        onClose={() => setAddNodeOpen(false)}
        onAdded={() => { load(); setAddNodeOpen(false) }}
      />
    </ProGate>
  )
}
