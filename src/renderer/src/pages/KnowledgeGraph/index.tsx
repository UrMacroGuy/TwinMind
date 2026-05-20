import { useEffect, useState, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Network, Plus, Trash2, Zap, Layers } from 'lucide-react'
import Modal from '@components/ui/Modal'
import { Input } from '@components/ui/Input'
import EmptyState from '@components/ui/EmptyState'
import ProGate from '@components/ui/ProGate'
import KnowledgeGraphCanvas from '@components/graph/KnowledgeGraph'
import type { KnowledgeGraphData, KnowledgeNode } from '../../../../shared/types'

// ── Constants ──────────────────────────────────────────────────────────────

const NODE_TYPES = ['goal', 'habit', 'project', 'belief', 'person', 'skill', 'outcome'] as const

const NODE_DOT_COLORS: Record<string, string> = {
  goal:    '#a78bfa',
  habit:   '#4ade80',
  project: '#fb923c',
  belief:  '#facc15',
  skill:   '#34d399',
  outcome: '#f472b6',
  person:  '#60a5fa'
}

// ── Add Node Modal ─────────────────────────────────────────────────────────

function AddNodeModal({
  open,
  onClose,
  onAdded
}: {
  open: boolean
  onClose: () => void
  onAdded: (node: KnowledgeNode) => void
}) {
  const [label, setLabel] = useState('')
  const [type, setType] = useState<typeof NODE_TYPES[number]>('goal')
  const [saving, setSaving] = useState(false)

  const save = async () => {
    if (!label.trim()) return
    setSaving(true)
    const node = await window.api.graph.addNode({ label: label.trim(), type })
    onAdded(node)
    onClose()
    setLabel('')
    setType('goal')
    setSaving(false)
  }

  return (
    <Modal open={open} onClose={onClose} title="Add Node" width="sm">
      <div className="space-y-4">
        <Input
          label="Label"
          value={label}
          onChange={e => setLabel(e.target.value)}
          placeholder="e.g. Build in public, Daily writing…"
          onKeyDown={e => e.key === 'Enter' && save()}
        />
        <div>
          <p className="text-[11px] text-white/32 mb-2.5 font-medium uppercase tracking-wider">
            Node type
          </p>
          <div className="flex flex-wrap gap-1.5">
            {NODE_TYPES.map(t => {
              const color = NODE_DOT_COLORS[t] ?? '#888'
              const isSelected = type === t
              return (
                <motion.button
                  key={t}
                  onClick={() => setType(t)}
                  whileTap={{ scale: 0.95 }}
                  className={`px-2.5 py-1 text-[11px] rounded-lg border transition-all flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-white/10 border-white/20 text-white/80'
                      : 'bg-white/[0.03] border-white/[0.06] text-white/35 hover:text-white/55'
                  }`}
                >
                  <div
                    className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                    style={{ backgroundColor: isSelected ? color : 'rgba(255,255,255,0.15)', boxShadow: isSelected ? `0 0 4px ${color}60` : 'none' }}
                  />
                  {t}
                </motion.button>
              )
            })}
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-1">
          <motion.button
            onClick={onClose}
            whileTap={{ scale: 0.97 }}
            className="px-4 py-2 text-[12px] text-white/30 hover:text-white/58 transition-colors"
          >
            Cancel
          </motion.button>
          <motion.button
            onClick={save}
            disabled={saving || !label.trim()}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            className="px-4 py-2 text-[12px] rounded-lg bg-white/[0.08] border border-white/[0.12] text-white/72 hover:bg-white/[0.12] disabled:opacity-40 transition-all"
          >
            {saving ? 'Adding…' : 'Add Node'}
          </motion.button>
        </div>
      </div>
    </Modal>
  )
}

// ── Main Page ──────────────────────────────────────────────────────────────

export default function KnowledgeGraphPage() {
  const [graphData, setGraphData]       = useState<KnowledgeGraphData>({ nodes: [], edges: [] })
  const [addNodeOpen, setAddNodeOpen]   = useState(false)
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)
  const [autoBuilding, setAutoBuilding] = useState(false)
  const [buildResult, setBuildResult]   = useState<{ nodesCreated: number; edgesCreated: number } | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [dims, setDims] = useState({ width: 800, height: 500 })

  const load = async () => {
    const data = await window.api.graph.getData()
    setGraphData(data)
  }

  useEffect(() => {
    load()
    const obs = new ResizeObserver(entries => {
      for (const entry of entries) {
        setDims({ width: entry.contentRect.width, height: entry.contentRect.height })
      }
    })
    if (containerRef.current) obs.observe(containerRef.current)
    return () => obs.disconnect()
  }, [])

  const removeSelected = async () => {
    if (!selectedNodeId) return
    await window.api.graph.removeNode(selectedNodeId)
    setSelectedNodeId(null)
    load()
  }

  const handleAutoBuild = async () => {
    setAutoBuilding(true)
    setBuildResult(null)
    try {
      const result = await window.api.graph.autoBuild() as {
        nodesCreated: number
        edgesCreated: number
        graph: KnowledgeGraphData
      }
      setGraphData(result.graph)
      setBuildResult({ nodesCreated: result.nodesCreated, edgesCreated: result.edgesCreated })
    } finally {
      setAutoBuilding(false)
    }
  }

  const selectedNode = graphData.nodes.find(n => n.id === selectedNodeId)

  return (
    <ProGate
      feature="knowledge_graph"
      title="Knowledge Graph"
      description="Visualize how your projects, goals, memories, habits, and beliefs interconnect in a living, explorable graph."
      icon={<Network size={20} className="text-amber-400/80" />}
    >
    <div className="flex h-full overflow-hidden">

      {/* ── Controls panel ───────────────────────────────────────────────── */}
      <div className="w-52 flex-shrink-0 border-r border-white/[0.05] bg-white/[0.008] flex flex-col overflow-hidden">

        {/* Header */}
        <div className="px-3 pt-3.5 pb-3 border-b border-white/[0.05]">
          <div className="flex items-center gap-2 mb-0.5">
            <Layers size={11} className="text-white/25" />
            <p className="text-[11px] font-semibold text-white/38 uppercase tracking-widest">
              Graph
            </p>
          </div>
          <p className="text-[10px] text-white/18 mt-0.5">
            {graphData.nodes.length} nodes · {graphData.edges.length} edges
          </p>
        </div>

        <div className="flex-1 overflow-y-auto scrollbar-none p-3 space-y-3">

          {/* Actions */}
          <div className="space-y-1.5">
            <motion.button
              onClick={() => setAddNodeOpen(true)}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.97 }}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[11px] text-white/45 hover:text-white/70 hover:bg-white/[0.05] transition-all border border-white/[0.05] hover:border-white/[0.10]"
            >
              <Plus size={11} />
              Add Node
            </motion.button>

            <motion.button
              onClick={handleAutoBuild}
              disabled={autoBuilding}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.97 }}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[11px] text-white/52 hover:text-white/78 hover:bg-white/[0.06] disabled:opacity-40 transition-all border border-white/[0.07] hover:border-white/[0.12]"
            >
              <motion.div
                animate={{ rotate: autoBuilding ? 360 : 0 }}
                transition={{ duration: 1, repeat: autoBuilding ? Infinity : 0, ease: 'linear' }}
              >
                <Zap size={11} className={autoBuilding ? 'text-amber-400' : ''} />
              </motion.div>
              {autoBuilding ? 'Building…' : 'Auto-Build'}
            </motion.button>

            <AnimatePresence>
              {selectedNodeId && (
                <motion.button
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  onClick={removeSelected}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[11px] text-red-400/60 hover:text-red-400 hover:bg-red-950/20 transition-all border border-red-900/20 overflow-hidden"
                >
                  <Trash2 size={11} />
                  Remove Selected
                </motion.button>
              )}
            </AnimatePresence>
          </div>

          {/* Build result */}
          <AnimatePresence>
            {buildResult && (
              <motion.div
                initial={{ opacity: 0, y: -4, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                className="px-3 py-2.5 rounded-lg bg-white/[0.04] border border-white/[0.07]"
              >
                <p className="text-[10px] text-white/48 font-medium">Built successfully</p>
                <p className="text-[10px] text-white/28 mt-0.5">
                  +{buildResult.nodesCreated} nodes · +{buildResult.edgesCreated} edges
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Selected node info */}
          <AnimatePresence>
            {selectedNode && (
              <motion.div
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                transition={{ duration: 0.2 }}
                className="px-3 py-2.5 rounded-lg bg-white/[0.03] border border-white/[0.06]"
              >
                <div className="flex items-center gap-1.5 mb-1">
                  <div
                    className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                    style={{
                      backgroundColor: NODE_DOT_COLORS[selectedNode.type] ?? '#888',
                      boxShadow: `0 0 5px ${NODE_DOT_COLORS[selectedNode.type] ?? '#888'}60`
                    }}
                  />
                  <p className="text-[10px] font-medium text-white/55 truncate">{selectedNode.label}</p>
                </div>
                <p className="text-[9px] text-white/25 uppercase tracking-wider">{selectedNode.type}</p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Legend */}
          <div>
            <p className="text-[9px] font-semibold uppercase tracking-widest text-white/20 px-1 mb-2">
              Node types
            </p>
            <div className="space-y-1">
              {Object.entries(NODE_DOT_COLORS).map(([type, color]) => (
                <motion.div
                  key={type}
                  className="flex items-center gap-2 px-1 py-0.5 rounded-md hover:bg-white/[0.03] transition-colors"
                  whileHover={{ x: 1 }}
                >
                  <div
                    className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                    style={{ backgroundColor: color, boxShadow: `0 0 5px ${color}50` }}
                  />
                  <span className="text-[10px] text-white/30 capitalize">{type}</span>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Node list */}
          {graphData.nodes.length > 0 && (
            <div>
              <p className="text-[9px] font-semibold uppercase tracking-widest text-white/20 px-1 mb-2 pt-1">
                All nodes ({graphData.nodes.length})
              </p>
              <div className="space-y-0.5">
                {graphData.nodes.map(node => (
                  <motion.button
                    key={node.id}
                    onClick={() => setSelectedNodeId(node.id === selectedNodeId ? null : node.id)}
                    whileHover={{ x: 2 }}
                    className={`w-full text-left px-2 py-1.5 rounded-lg text-[10px] transition-all flex items-center gap-2 ${
                      selectedNodeId === node.id
                        ? 'bg-white/[0.08] text-white/68'
                        : 'text-white/25 hover:bg-white/[0.04] hover:text-white/48'
                    }`}
                  >
                    <div
                      className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                      style={{
                        backgroundColor: NODE_DOT_COLORS[node.type] ?? '#888',
                        boxShadow: selectedNodeId === node.id ? `0 0 4px ${NODE_DOT_COLORS[node.type] ?? '#888'}60` : 'none'
                      }}
                    />
                    <span className="truncate">{node.label}</span>
                  </motion.button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Graph canvas ─────────────────────────────────────────────────── */}
      <div ref={containerRef} className="flex-1 relative overflow-hidden bg-[#060606]">
        {graphData.nodes.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <EmptyState
              icon={<Network size={36} />}
              title="Knowledge graph is empty"
              description="Auto-build from your memories and projects, or manually add nodes to start mapping your goals, habits, beliefs, and skills."
              actions={[
                {
                  label: 'Auto-Build from data',
                  description: 'Detect goals, projects, and habits automatically',
                  onClick: handleAutoBuild
                },
                {
                  label: 'Add your first node',
                  description: 'Manually add a goal, habit, or belief',
                  onClick: () => setAddNodeOpen(true)
                }
              ]}
            />
          </div>
        ) : (
          <KnowledgeGraphCanvas data={graphData} width={dims.width} height={dims.height} />
        )}
      </div>

      <AddNodeModal
        open={addNodeOpen}
        onClose={() => setAddNodeOpen(false)}
        onAdded={() => load()}
      />
    </div>
    </ProGate>
  )
}
