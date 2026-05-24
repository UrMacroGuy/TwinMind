import { useEffect, useRef } from 'react'
import * as d3 from 'd3'
import { motion } from 'framer-motion'
import type { PersonalityTraits } from '../../../../shared/types'
import { TRAIT_LABELS } from '../../../../shared/constants'

interface PersonalityRadarProps {
  traits: PersonalityTraits
  size?: number
}

export default function PersonalityRadar({ traits, size = 260 }: PersonalityRadarProps) {
  const svgRef = useRef<SVGSVGElement>(null)

  useEffect(() => {
    if (!svgRef.current) return

    const svg = d3.select(svgRef.current)
    svg.selectAll('*').remove()

    const cx = size / 2
    const cy = size / 2
    const radius = size * 0.38
    const labelOffset = size * 0.46

    const traitKeys = Object.keys(traits) as Array<keyof PersonalityTraits>
    const n = traitKeys.length
    const angleSlice = (Math.PI * 2) / n

    const getAngle = (i: number) => i * angleSlice - Math.PI / 2

    // Draw grid circles
    const levels = 4
    for (let level = 1; level <= levels; level++) {
      const r = (radius / levels) * level
      svg.append('circle')
        .attr('cx', cx).attr('cy', cy)
        .attr('r', r)
        .attr('fill', 'none')
        .attr('stroke', 'rgba(255,255,255,0.05)')
        .attr('stroke-width', 1)
    }

    // Draw axis lines
    traitKeys.forEach((_, i) => {
      const angle = getAngle(i)
      svg.append('line')
        .attr('x1', cx).attr('y1', cy)
        .attr('x2', cx + radius * Math.cos(angle))
        .attr('y2', cy + radius * Math.sin(angle))
        .attr('stroke', 'rgba(255,255,255,0.06)')
        .attr('stroke-width', 1)
    })

    // Build data polygon
    const points: [number, number][] = traitKeys.map((key, i) => {
      const trait = traits[key]
      const r = trait.value * radius
      const angle = getAngle(i)
      return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)]
    })

    const lineGenerator = d3.line<[number, number]>().x(d => d[0]).y(d => d[1]).curve(d3.curveLinearClosed)

    // Fill
    svg.append('path')
      .datum(points)
      .attr('d', lineGenerator)
      .attr('fill', 'rgba(255,255,255,0.06)')
      .attr('stroke', 'rgba(255,255,255,0.25)')
      .attr('stroke-width', 1.5)

    // Dots
    traitKeys.forEach((key, i) => {
      const trait = traits[key]
      const r = trait.value * radius
      const angle = getAngle(i)
      const x = cx + r * Math.cos(angle)
      const y = cy + r * Math.sin(angle)

      // Low confidence = faint dot
      const opacity = 0.4 + trait.confidence * 0.6

      svg.append('circle')
        .attr('cx', x).attr('cy', y)
        .attr('r', 3)
        .attr('fill', `rgba(255,255,255,${opacity})`)
        .attr('stroke', 'rgba(255,255,255,0.2)')
        .attr('stroke-width', 1)
    })

    // Labels
    traitKeys.forEach((key, i) => {
      const angle = getAngle(i)
      const lx = cx + labelOffset * Math.cos(angle)
      const ly = cy + labelOffset * Math.sin(angle)

      const label = TRAIT_LABELS[key] ?? key
      const shortLabel = label.split(' ')[0]

      svg.append('text')
        .attr('x', lx).attr('y', ly)
        .attr('text-anchor', 'middle')
        .attr('dominant-baseline', 'middle')
        .attr('fill', 'rgba(255,255,255,0.45)')
        .attr('font-size', '9px')
        .attr('font-family', 'system-ui, sans-serif')
        .text(shortLabel)
    })
  }, [traits, size])

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      {/* Ambient pulsing rings — always-on breathing animation */}
      {[0, 1, 2].map(i => (
        <motion.div
          key={i}
          className="absolute rounded-full pointer-events-none"
          style={{
            width:  size * (0.82 + i * 0.10),
            height: size * (0.82 + i * 0.10),
            border: '1px solid rgba(255,255,255,0.04)',
            top:    '50%',
            left:   '50%',
            x: -(size * (0.82 + i * 0.10)) / 2,
            y: -(size * (0.82 + i * 0.10)) / 2,
          }}
          animate={{ scale: [1, 1.06, 1], opacity: [0.25, 0.55, 0.25] }}
          transition={{ duration: 4 + i * 1.4, repeat: Infinity, ease: 'easeInOut', delay: i * 0.9 }}
        />
      ))}
      {/* Breathing SVG */}
      <motion.div
        animate={{ scale: [1, 1.025, 1] }}
        transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
        style={{ position: 'absolute', inset: 0 }}
      >
        <svg ref={svgRef} width={size} height={size} className="overflow-visible" />
      </motion.div>
    </div>
  )
}
