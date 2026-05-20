import { useEffect, useRef, useState } from 'react'
import * as d3 from 'd3'
import type { KnowledgeGraphData } from '../../../../shared/types'

const NODE_COLORS: Record<string, string> = {
  goal:    '#a78bfa',
  habit:   '#4ade80',
  project: '#fb923c',
  belief:  '#facc15',
  person:  '#60a5fa',
  skill:   '#34d399',
  outcome: '#f472b6',
  memory:  '#94a3b8'
}

interface D3Node extends d3.SimulationNodeDatum {
  id: string
  label: string
  type: string
  weight: number
}

interface D3Link extends d3.SimulationLinkDatum<D3Node> {
  id: string
  relation: string
  weight: number
}

interface KnowledgeGraphProps {
  data: KnowledgeGraphData
  width?: number
  height?: number
}

const CSS_ANIMATIONS = `
  @keyframes halo-a {
    0%, 100% { opacity: 0; }
    40%, 60%  { opacity: 0.22; }
  }
  @keyframes halo-b {
    0%, 100% { opacity: 0; }
    40%, 60%  { opacity: 0.10; }
  }
  @keyframes edge-flow {
    from { stroke-dashoffset: 10; }
    to   { stroke-dashoffset: 0;  }
  }
  .halo-a { animation: halo-a 3.2s ease-in-out infinite; }
  .halo-b { animation: halo-b 3.2s ease-in-out infinite; animation-delay: 1.6s; }
  .edge-animated {
    stroke-dasharray: 3 6;
    animation: edge-flow 1.8s linear infinite;
  }
`

export default function KnowledgeGraph({ data, width = 800, height = 500 }: KnowledgeGraphProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const [tooltip, setTooltip] = useState<{
    x: number; y: number; label: string; type: string; weight: number
  } | null>(null)

  useEffect(() => {
    if (!svgRef.current || data.nodes.length === 0) return

    const svg = d3.select(svgRef.current)
    svg.selectAll('*').remove()

    const nodes: D3Node[] = data.nodes.map(n => ({ ...n }))
    const links: D3Link[] = data.edges.map(e => ({
      ...e,
      source: e.sourceId,
      target: e.targetId
    }))

    // ── Defs: glow filter + CSS animations ──────────────────────────────────
    const defs = svg.append('defs')

    // Shared glow filter
    const glowFilter = defs.append('filter')
      .attr('id', 'node-glow')
      .attr('x', '-80%').attr('y', '-80%')
      .attr('width', '260%').attr('height', '260%')

    glowFilter.append('feGaussianBlur')
      .attr('in', 'SourceGraphic')
      .attr('stdDeviation', '3.5')
      .attr('result', 'blur')

    const merge = glowFilter.append('feMerge')
    merge.append('feMergeNode').attr('in', 'blur')
    merge.append('feMergeNode').attr('in', 'SourceGraphic')

    // Edge glow filter (softer)
    const edgeGlow = defs.append('filter')
      .attr('id', 'edge-glow')
      .attr('x', '-20%').attr('y', '-200%')
      .attr('width', '140%').attr('height', '500%')

    edgeGlow.append('feGaussianBlur')
      .attr('in', 'SourceGraphic')
      .attr('stdDeviation', '1.5')
      .attr('result', 'blur')

    const edgeMerge = edgeGlow.append('feMerge')
    edgeMerge.append('feMergeNode').attr('in', 'blur')
    edgeMerge.append('feMergeNode').attr('in', 'SourceGraphic')

    // CSS keyframe animations
    defs.append('style').text(CSS_ANIMATIONS)

    // ── Background: subtle radial vignette ───────────────────────────────────
    const bgGrad = defs.append('radialGradient')
      .attr('id', 'bg-vignette')
      .attr('cx', '50%').attr('cy', '50%').attr('r', '70%')

    bgGrad.append('stop').attr('offset', '0%').attr('stop-color', '#0a0a0a').attr('stop-opacity', 0)
    bgGrad.append('stop').attr('offset', '100%').attr('stop-color', '#000000').attr('stop-opacity', 0.6)

    svg.append('rect').attr('width', '100%').attr('height', '100%').attr('fill', 'url(#bg-vignette)')

    // ── Force simulation ─────────────────────────────────────────────────────
    const container = svg.append('g')

    const simulation = d3.forceSimulation(nodes)
      .force('link',
        d3.forceLink<D3Node, D3Link>(links)
          .id(d => d.id)
          .distance(d => 90 + (1 - d.weight) * 40)
      )
      .force('charge', d3.forceManyBody().strength(-280))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collision', d3.forceCollide().radius(d => 14 + (d as D3Node).weight * 5))

    // Zoom
    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.2, 4])
      .on('zoom', event => container.attr('transform', event.transform))
    svg.call(zoom)

    // ── Edges ────────────────────────────────────────────────────────────────
    const linkGroup = container.append('g')

    // Glow copy (soft, wide)
    const linkGlow = linkGroup.selectAll('.link-glow')
      .data(links)
      .join('line')
      .attr('stroke', (d: D3Link) => {
        const src = nodes.find(n => n.id === (typeof d.source === 'object' ? (d.source as D3Node).id : d.source))
        return NODE_COLORS[src?.type ?? ''] ?? 'rgba(255,255,255,0.3)'
      })
      .attr('stroke-width', (d: D3Link) => Math.max(1, d.weight) * 2)
      .attr('stroke-opacity', 0.06)
      .attr('filter', 'url(#edge-glow)')

    // Animated dashed line
    const link = linkGroup.selectAll('.link-main')
      .data(links)
      .join('line')
      .attr('class', 'edge-animated')
      .attr('stroke', 'rgba(255,255,255,0.18)')
      .attr('stroke-width', (d: D3Link) => Math.max(0.5, d.weight * 0.6))

    // ── Nodes ────────────────────────────────────────────────────────────────
    const nodeGroup = container.append('g')
      .selectAll('g')
      .data(nodes)
      .join('g')
      .attr('cursor', 'pointer')
      .on('mouseover', (event, d: D3Node) => {
        const rect = svgRef.current!.getBoundingClientRect()
        setTooltip({
          x: event.clientX - rect.left,
          y: event.clientY - rect.top,
          label: d.label,
          type: d.type,
          weight: d.weight
        })
      })
      .on('mouseout', () => setTooltip(null))
      .call(
        d3.drag<SVGGElement, D3Node>()
          .on('start', (event, d) => {
            if (!event.active) simulation.alphaTarget(0.3).restart()
            d.fx = d.x; d.fy = d.y
          })
          .on('drag', (event, d) => { d.fx = event.x; d.fy = event.y })
          .on('end', (event, d) => {
            if (!event.active) simulation.alphaTarget(0)
            d.fx = null; d.fy = null
          }) as never
      )

    // Outer halo A (large, slow pulse)
    nodeGroup.append('circle')
      .attr('class', 'halo-a')
      .attr('r', (d: D3Node) => (8 + d.weight * 5) * 2.4)
      .attr('fill', 'none')
      .attr('stroke', (d: D3Node) => NODE_COLORS[d.type] ?? '#888')
      .attr('stroke-width', 1)
      .attr('stroke-opacity', 0)
      .style('animation-delay', (_: D3Node, i: number) => `${(i * 0.37) % 3.2}s`)

    // Outer halo B (medium, offset pulse)
    nodeGroup.append('circle')
      .attr('class', 'halo-b')
      .attr('r', (d: D3Node) => (8 + d.weight * 5) * 1.65)
      .attr('fill', 'none')
      .attr('stroke', (d: D3Node) => NODE_COLORS[d.type] ?? '#888')
      .attr('stroke-width', 1)
      .attr('stroke-opacity', 0)
      .style('animation-delay', (_: D3Node, i: number) => `${((i * 0.37) + 1.6) % 3.2}s`)

    // Outer ring (static, always visible)
    nodeGroup.append('circle')
      .attr('r', (d: D3Node) => (8 + d.weight * 5) * 1.2)
      .attr('fill', 'none')
      .attr('stroke', (d: D3Node) => NODE_COLORS[d.type] ?? '#888')
      .attr('stroke-width', 0.5)
      .attr('stroke-opacity', 0.18)

    // Inner filled circle (with glow)
    nodeGroup.append('circle')
      .attr('r', (d: D3Node) => 8 + d.weight * 5)
      .attr('fill', (d: D3Node) => NODE_COLORS[d.type] ?? '#888')
      .attr('fill-opacity', 0.10)
      .attr('stroke', (d: D3Node) => NODE_COLORS[d.type] ?? '#888')
      .attr('stroke-width', 1.5)
      .attr('stroke-opacity', 0.75)
      .attr('filter', 'url(#node-glow)')

    // Inner core dot
    nodeGroup.append('circle')
      .attr('r', (d: D3Node) => Math.max(2, (8 + d.weight * 5) * 0.25))
      .attr('fill', (d: D3Node) => NODE_COLORS[d.type] ?? '#888')
      .attr('fill-opacity', 0.9)

    // Labels
    nodeGroup.append('text')
      .attr('text-anchor', 'middle')
      .attr('dy', (d: D3Node) => (8 + d.weight * 5) * 1.2 + 13)
      .attr('fill', 'rgba(255,255,255,0.42)')
      .attr('font-size', '9px')
      .attr('font-family', '-apple-system, BlinkMacSystemFont, system-ui, sans-serif')
      .attr('letter-spacing', '0.02em')
      .text((d: D3Node) => d.label.length > 18 ? d.label.slice(0, 17) + '…' : d.label)

    // ── Tick ─────────────────────────────────────────────────────────────────
    simulation.on('tick', () => {
      const getX = (d: D3Node) => d.x ?? 0
      const getY = (d: D3Node) => d.y ?? 0

      link
        .attr('x1', (d: D3Link) => getX(d.source as D3Node))
        .attr('y1', (d: D3Link) => getY(d.source as D3Node))
        .attr('x2', (d: D3Link) => getX(d.target as D3Node))
        .attr('y2', (d: D3Link) => getY(d.target as D3Node))

      linkGlow
        .attr('x1', (d: D3Link) => getX(d.source as D3Node))
        .attr('y1', (d: D3Link) => getY(d.source as D3Node))
        .attr('x2', (d: D3Link) => getX(d.target as D3Node))
        .attr('y2', (d: D3Link) => getY(d.target as D3Node))

      nodeGroup.attr('transform', (d: D3Node) => `translate(${getX(d)}, ${getY(d)})`)
    })

    return () => { simulation.stop() }
  }, [data, width, height])

  return (
    <div className="relative w-full h-full">
      <svg
        ref={svgRef}
        width="100%"
        height="100%"
        viewBox={`0 0 ${width} ${height}`}
        style={{ minHeight: height, background: 'transparent' }}
      />

      {/* Tooltip */}
      {tooltip && (
        <div
          className="absolute pointer-events-none z-20"
          style={{ left: tooltip.x + 14, top: tooltip.y - 10 }}
        >
          <div className="px-3 py-2 rounded-lg border border-white/[0.08] bg-[#0d0d0d]/95 backdrop-blur-sm shadow-lg">
            <p className="text-[12px] font-medium text-white/80 leading-none mb-1">{tooltip.label}</p>
            <p className="text-[10px] text-white/30">
              {tooltip.type} · weight {tooltip.weight.toFixed(1)}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
