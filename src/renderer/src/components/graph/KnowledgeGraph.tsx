import { useEffect, useRef, useState, useCallback } from 'react'
import * as d3 from 'd3'
import type { KnowledgeGraphData } from '../../../../shared/types'

// ── Color palette ────────────────────────────────────────────────────────────

export const NODE_COLORS: Record<string, string> = {
  goal:    '#a78bfa',
  habit:   '#4ade80',
  project: '#fb923c',
  belief:  '#facc15',
  person:  '#60a5fa',
  skill:   '#34d399',
  outcome: '#f472b6',
  memory:  '#94a3b8'
}

// ── Edge style by relation ────────────────────────────────────────────────────

const EDGE_STYLE: Record<string, { dash: string; color: string; arrow: boolean }> = {
  leads_to:    { dash: 'none',    color: 'rgba(167,139,250,0.55)', arrow: true  },
  supports:    { dash: '5 3',     color: 'rgba(74,222,128,0.45)',  arrow: false },
  blocks:      { dash: '3 4',     color: 'rgba(248,113,113,0.50)', arrow: false },
  contradicts: { dash: '2 5',     color: 'rgba(251,146,60,0.45)',  arrow: false },
  requires:    { dash: 'none',    color: 'rgba(96,165,250,0.50)',  arrow: true  },
  related_to:  { dash: '1 5',     color: 'rgba(255,255,255,0.18)', arrow: false },
}

// ── D3 types ─────────────────────────────────────────────────────────────────

interface D3Node extends d3.SimulationNodeDatum {
  id: string; label: string; type: string; weight: number
  pinned?: boolean
}

interface D3Link extends d3.SimulationLinkDatum<D3Node> {
  id: string; relation: string; weight: number
}

// ── CSS embedded in SVG defs ──────────────────────────────────────────────────

const CSS_ANIMATIONS = `
  @keyframes halo-pulse {
    0%, 100% { opacity: 0; transform: scale(1);   }
    50%       { opacity: 1; transform: scale(1.08); }
  }
  .node-halo { animation: halo-pulse 2.8s ease-in-out infinite; transform-origin: center; transform-box: fill-box; }
  @keyframes edge-flow {
    from { stroke-dashoffset: 12; }
    to   { stroke-dashoffset: 0;  }
  }
  .edge-flow { animation: edge-flow 2s linear infinite; }
`

// ── Props ─────────────────────────────────────────────────────────────────────

interface KnowledgeGraphProps {
  data: KnowledgeGraphData
  width?: number
  height?: number
  selectedNodeId?: string | null
  highlightNodeId?: string | null   // from search
  onNodeSelect?: (id: string | null) => void
}

export default function KnowledgeGraph({
  data, width = 800, height = 500,
  selectedNodeId, highlightNodeId, onNodeSelect
}: KnowledgeGraphProps) {
  const svgRef      = useRef<SVGSVGElement>(null)
  const simRef      = useRef<d3.Simulation<D3Node, D3Link> | null>(null)
  const nodeGrpRef  = useRef<d3.Selection<SVGGElement, D3Node, SVGGElement, unknown> | null>(null)
  const edgeGrpRef  = useRef<d3.Selection<SVGLineElement, D3Link, SVGGElement, unknown> | null>(null)

  // Adjacency map: nodeId → Set of neighbor ids (rebuilt when data changes)
  const adjRef = useRef<Map<string, Set<string>>>(new Map())

  const [tooltip, setTooltip] = useState<{
    x: number; y: number; label: string; type: string; relation?: string
  } | null>(null)

  // ── Apply dim/highlight based on selection ─────────────────────────────────

  const applySelection = useCallback((activeId: string | null) => {
    const nodeGrp = nodeGrpRef.current
    const edgeGrp = edgeGrpRef.current
    if (!nodeGrp || !edgeGrp) return

    if (!activeId) {
      nodeGrp.attr('opacity', 1)
      edgeGrp.attr('opacity', 1)
      return
    }

    const neighbors = adjRef.current.get(activeId) ?? new Set()

    nodeGrp.attr('opacity', (d: D3Node) =>
      d.id === activeId || neighbors.has(d.id) ? 1 : 0.12
    )
    edgeGrp.attr('opacity', (d: D3Link) => {
      const src = (d.source as D3Node).id
      const tgt = (d.target as D3Node).id
      return src === activeId || tgt === activeId ? 1 : 0.05
    })
  }, [])

  // Re-apply whenever selectedNodeId changes (without rebuilding graph)
  useEffect(() => {
    applySelection(selectedNodeId ?? null)
    // Also highlight the search match
    if (highlightNodeId && nodeGrpRef.current) {
      nodeGrpRef.current
        .filter((d: D3Node) => d.id === highlightNodeId)
        .select('.node-circle')
        .attr('stroke-width', 2.5)
        .attr('stroke-opacity', 1)
    }
  }, [selectedNodeId, highlightNodeId, applySelection])

  // ── Main D3 build effect ───────────────────────────────────────────────────

  useEffect(() => {
    if (!svgRef.current || data.nodes.length === 0) return

    const svg = d3.select(svgRef.current)
    svg.selectAll('*').remove()
    simRef.current?.stop()

    const nodes: D3Node[] = data.nodes.map(n => ({ ...n }))
    const links: D3Link[] = data.edges.map(e => ({
      ...e, source: e.sourceId, target: e.targetId
    }))

    // Build adjacency
    const adj = new Map<string, Set<string>>()
    nodes.forEach(n => adj.set(n.id, new Set()))
    data.edges.forEach(e => {
      adj.get(e.sourceId)?.add(e.targetId)
      adj.get(e.targetId)?.add(e.sourceId)
    })
    adjRef.current = adj

    // ── Defs ───────────────────────────────────────────────────────────────

    const defs = svg.append('defs')
    defs.append('style').text(CSS_ANIMATIONS)

    // Arrow marker for directed edges
    const mkArrow = (id: string, color: string) => {
      const m = defs.append('marker')
        .attr('id', id)
        .attr('viewBox', '0 -4 8 8')
        .attr('refX', 20).attr('refY', 0)
        .attr('markerWidth', 5).attr('markerHeight', 5)
        .attr('orient', 'auto')
      m.append('path').attr('d', 'M0,-4L8,0L0,4').attr('fill', color)
    }
    mkArrow('arrow-leads', 'rgba(167,139,250,0.7)')
    mkArrow('arrow-requires', 'rgba(96,165,250,0.7)')

    // Glow filter
    const glow = defs.append('filter').attr('id', 'glow')
      .attr('x', '-60%').attr('y', '-60%').attr('width', '220%').attr('height', '220%')
    glow.append('feGaussianBlur').attr('in', 'SourceGraphic').attr('stdDeviation', '3').attr('result', 'blur')
    const merge = glow.append('feMerge')
    merge.append('feMergeNode').attr('in', 'blur')
    merge.append('feMergeNode').attr('in', 'SourceGraphic')

    // Selected ring filter (brighter glow)
    const selGlow = defs.append('filter').attr('id', 'sel-glow')
      .attr('x', '-80%').attr('y', '-80%').attr('width', '260%').attr('height', '260%')
    selGlow.append('feGaussianBlur').attr('in', 'SourceGraphic').attr('stdDeviation', '5').attr('result', 'blur')
    const selMerge = selGlow.append('feMerge')
    selMerge.append('feMergeNode').attr('in', 'blur')
    selMerge.append('feMergeNode').attr('in', 'SourceGraphic')

    // ── Force simulation ──────────────────────────────────────────────────

    const container = svg.append('g')

    const sim = d3.forceSimulation(nodes)
      .force('link',
        d3.forceLink<D3Node, D3Link>(links)
          .id(d => d.id)
          .distance(d => {
            const r = EDGE_STYLE[d.relation]
            return r?.arrow ? 130 : 95
          })
          .strength(0.5)
      )
      .force('charge', d3.forceManyBody().strength(-450).distanceMax(350))
      .force('center', d3.forceCenter(width / 2, height / 2).strength(0.06))
      .force('collide', d3.forceCollide<D3Node>().radius(d => nodeRadius(d) + 18))
      .force('x', d3.forceX(width / 2).strength(0.015))
      .force('y', d3.forceY(height / 2).strength(0.015))

    simRef.current = sim

    // Zoom
    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.15, 5])
      .on('zoom', ev => container.attr('transform', ev.transform))
    svg.call(zoom)

    // Click on background → deselect
    svg.on('click', (event) => {
      if (event.target === svgRef.current) {
        onNodeSelect?.(null)
      }
    })

    // ── Edges ─────────────────────────────────────────────────────────────

    const edgeGroup = container.append('g')

    const edgeSel = edgeGroup.selectAll<SVGLineElement, D3Link>('line')
      .data(links)
      .join('line')
      .attr('stroke', (d: D3Link) => EDGE_STYLE[d.relation]?.color ?? 'rgba(255,255,255,0.18)')
      .attr('stroke-width', (d: D3Link) => Math.max(0.6, d.weight * 1.2))
      .attr('stroke-dasharray', (d: D3Link) => EDGE_STYLE[d.relation]?.dash ?? '1 5')
      .attr('marker-end', (d: D3Link) =>
        EDGE_STYLE[d.relation]?.arrow
          ? d.relation === 'leads_to' ? 'url(#arrow-leads)' : 'url(#arrow-requires)'
          : null
      )
      .attr('class', (d: D3Link) => d.relation === 'related_to' ? 'edge-flow' : '')
      .on('mouseover', (event, d: D3Link) => {
        const rect = svgRef.current!.getBoundingClientRect()
        setTooltip({ x: event.clientX - rect.left, y: event.clientY - rect.top, label: '', type: '', relation: d.relation })
      })
      .on('mouseout', () => setTooltip(null))

    edgeGrpRef.current = edgeSel

    // ── Nodes ──────────────────────────────────────────────────────────────

    const nodeGroup = container.append('g')
      .selectAll<SVGGElement, D3Node>('g')
      .data(nodes)
      .join('g')
      .attr('cursor', 'pointer')

    nodeGrpRef.current = nodeGroup as unknown as typeof nodeGrpRef.current

    // Outer halo (pulsing)
    nodeGroup.append('circle')
      .attr('class', 'node-halo')
      .attr('r', (d: D3Node) => nodeRadius(d) * 1.8)
      .attr('fill', 'none')
      .attr('stroke', (d: D3Node) => NODE_COLORS[d.type] ?? '#888')
      .attr('stroke-width', 0.8)
      .attr('stroke-opacity', 0.2)
      .style('animation-delay', (_: D3Node, i: number) => `${(i * 0.41) % 2.8}s`)

    // Outer ring (static)
    nodeGroup.append('circle')
      .attr('r', (d: D3Node) => nodeRadius(d) * 1.25)
      .attr('fill', 'none')
      .attr('stroke', (d: D3Node) => NODE_COLORS[d.type] ?? '#888')
      .attr('stroke-width', 0.5)
      .attr('stroke-opacity', 0.15)

    // Main circle
    nodeGroup.append('circle')
      .attr('class', 'node-circle')
      .attr('r', (d: D3Node) => nodeRadius(d))
      .attr('fill', (d: D3Node) => NODE_COLORS[d.type] ?? '#888')
      .attr('fill-opacity', 0.12)
      .attr('stroke', (d: D3Node) => NODE_COLORS[d.type] ?? '#888')
      .attr('stroke-width', 1.5)
      .attr('stroke-opacity', 0.8)
      .attr('filter', 'url(#glow)')

    // Core dot
    nodeGroup.append('circle')
      .attr('r', (d: D3Node) => Math.max(2, nodeRadius(d) * 0.28))
      .attr('fill', (d: D3Node) => NODE_COLORS[d.type] ?? '#888')
      .attr('fill-opacity', 0.9)

    // Label
    nodeGroup.append('text')
      .attr('text-anchor', 'middle')
      .attr('dy', (d: D3Node) => nodeRadius(d) * 1.25 + 12)
      .attr('fill', 'rgba(255,255,255,0.5)')
      .attr('font-size', '9.5px')
      .attr('font-family', '-apple-system, BlinkMacSystemFont, system-ui, sans-serif')
      .attr('letter-spacing', '0.01em')
      .text((d: D3Node) => d.label.length > 22 ? d.label.slice(0, 21) + '…' : d.label)

    // Pin indicator (shown when pinned)
    nodeGroup.append('text')
      .attr('class', 'pin-indicator')
      .attr('text-anchor', 'middle')
      .attr('dy', (d: D3Node) => -nodeRadius(d) * 1.25 - 5)
      .attr('fill', 'rgba(255,255,255,0.3)')
      .attr('font-size', '8px')
      .text('')

    // ── Interactions ───────────────────────────────────────────────────────

    nodeGroup
      .on('click', (event, d: D3Node) => {
        event.stopPropagation()
        const next = selectedNodeId === d.id ? null : d.id
        onNodeSelect?.(next)
      })
      .on('dblclick', (event, d: D3Node) => {
        event.stopPropagation()
        d.pinned = !d.pinned
        if (d.pinned) { d.fx = d.x; d.fy = d.y }
        else { d.fx = null; d.fy = null }
        d3.select(event.currentTarget as SVGGElement)
          .select('.pin-indicator')
          .text(d.pinned ? '📌' : '')
      })
      .on('mouseover', (event, d: D3Node) => {
        if (!selectedNodeId) applySelection(d.id)
        const rect = svgRef.current!.getBoundingClientRect()
        setTooltip({ x: event.clientX - rect.left, y: event.clientY - rect.top, label: d.label, type: d.type })
      })
      .on('mouseout', () => {
        if (!selectedNodeId) applySelection(null)
        setTooltip(null)
      })
      .call(
        d3.drag<SVGGElement, D3Node>()
          .on('start', (event, d) => {
            if (!event.active) sim.alphaTarget(0.25).restart()
            d.fx = d.x; d.fy = d.y
          })
          .on('drag', (event, d) => { d.fx = event.x; d.fy = event.y })
          .on('end', (event, d) => {
            if (!event.active) sim.alphaTarget(0)
            if (!d.pinned) { d.fx = null; d.fy = null }
          }) as never
      )

    // ── Tick ───────────────────────────────────────────────────────────────

    const getX = (d: D3Node) => d.x ?? 0
    const getY = (d: D3Node) => d.y ?? 0

    sim.on('tick', () => {
      edgeSel
        .attr('x1', (d: D3Link) => getX(d.source as D3Node))
        .attr('y1', (d: D3Link) => getY(d.source as D3Node))
        .attr('x2', (d: D3Link) => getX(d.target as D3Node))
        .attr('y2', (d: D3Link) => getY(d.target as D3Node))

      nodeGroup.attr('transform', (d: D3Node) => `translate(${getX(d)},${getY(d)})`)
    })

    // Re-apply selection visuals after rebuild
    applySelection(selectedNodeId ?? null)

    return () => { sim.stop() }
  }, [data, width, height]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="relative w-full h-full select-none">
      <svg
        ref={svgRef}
        width="100%"
        height="100%"
        viewBox={`0 0 ${width} ${height}`}
        style={{ background: 'transparent' }}
      />

      {/* Zoom hint */}
      {data.nodes.length > 0 && (
        <div className="absolute bottom-3 right-3 text-[9px] text-white/15 pointer-events-none">
          Scroll to zoom · Drag to pan · Click to select · Dbl-click to pin
        </div>
      )}

      {/* Tooltip */}
      {tooltip && (
        <div
          className="absolute pointer-events-none z-20 max-w-[200px]"
          style={{ left: tooltip.x + 14, top: tooltip.y - 10 }}
        >
          <div className="px-2.5 py-1.5 rounded-lg border border-white/[0.08] bg-[#0d0d0d]/95 backdrop-blur-sm shadow-lg">
            {tooltip.label ? (
              <>
                <p className="text-[11.5px] font-medium text-white/80 leading-none mb-0.5">{tooltip.label}</p>
                <p className="text-[9.5px] text-white/28 capitalize">{tooltip.type}</p>
              </>
            ) : tooltip.relation ? (
              <p className="text-[10px] text-white/45 capitalize">{tooltip.relation.replace('_', ' ')}</p>
            ) : null}
          </div>
        </div>
      )}
    </div>
  )
}

function nodeRadius(d: D3Node): number {
  return 7 + d.weight * 4
}
