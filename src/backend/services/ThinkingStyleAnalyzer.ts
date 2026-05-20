import type { Memory, ThinkingStyle, ThinkingStyleScore } from '../../shared/types'

const STYLE_MARKERS: Record<string, string[]> = {
  systems: [
    'system', 'framework', 'process', 'structure', 'model', 'architecture',
    'pipeline', 'mechanism', 'schema', 'workflow', 'hierarchy', 'layer'
  ],
  narrative: [
    'story', 'experience', 'journey', 'remember', 'felt', 'happened',
    'context', 'narrative', 'told', 'realized', 'understood', 'learned from'
  ],
  first_principles: [
    'why', 'root cause', 'fundamental', 'first principles', 'from scratch',
    'decompose', 'assumption', 'axiom', 'core', 'underlying', 'derive', 'basis'
  ],
  pragmatic: [
    'works', 'practical', 'solve', 'fix', 'implement', 'ship', 'execute',
    'deploy', 'result', 'outcome', 'done', 'working', 'production', 'shipped'
  ],
  abstract: [
    'concept', 'theory', 'abstract', 'principle', 'philosophy', 'pattern',
    'meta', 'generalize', 'universal', 'paradigm', 'model', 'lens', 'framework'
  ],
  detail_oriented: [
    'specific', 'exactly', 'precise', 'detail', 'step by step', 'carefully',
    'every', 'thorough', 'complete', 'accurate', 'specification', 'checklist'
  ]
}

const STYLE_DESCRIPTIONS: Record<string, string> = {
  systems: 'Thinks in systems, frameworks, and interconnected processes. Naturally sees how components relate.',
  narrative: 'Learns and communicates through stories and experiential context. Memory is organized around events.',
  first_principles: 'Breaks problems to their fundamentals before rebuilding understanding. Resists assumptions.',
  pragmatic: 'Focuses on what works — execution and tangible outcomes. Ships and iterates.',
  abstract: 'Comfortable with conceptual thinking and theoretical models. Finds patterns across domains.',
  detail_oriented: 'Processes through specificity, precision, and completeness. Thinks in specifications.'
}

export class ThinkingStyleAnalyzer {
  analyze(memories: Memory[]): ThinkingStyle {
    if (memories.length === 0) {
      return {
        dominant: 'pragmatic',
        styles: Object.keys(STYLE_MARKERS).map(style => ({
          style,
          score: 0,
          description: STYLE_DESCRIPTIONS[style]
        })),
        confidence: 0,
        evidenceIds: []
      }
    }

    const rawScores: Record<string, { raw: number; ids: string[] }> = {}
    Object.keys(STYLE_MARKERS).forEach(style => {
      rawScores[style] = { raw: 0, ids: [] }
    })

    memories.forEach(m => {
      const text = m.content.toLowerCase()
      Object.entries(STYLE_MARKERS).forEach(([style, markers]) => {
        let matches = 0
        markers.forEach(marker => { if (text.includes(marker)) matches++ })
        if (matches > 0) {
          rawScores[style].raw += (matches / markers.length) * m.importance
          rawScores[style].ids.push(m.id)
        }
      })
    })

    const maxRaw = Math.max(...Object.values(rawScores).map(v => v.raw), 0.01)

    const styles: ThinkingStyleScore[] = Object.entries(rawScores)
      .map(([style, data]) => ({
        style,
        score: data.raw / maxRaw,
        description: STYLE_DESCRIPTIONS[style]
      }))
      .sort((a, b) => b.score - a.score)

    const dominant = styles[0]?.style ?? 'pragmatic'
    const evidenceCount = rawScores[dominant]?.ids.length ?? 0
    const confidence = Math.min(1, 1 - Math.exp(-evidenceCount / 10))

    return {
      dominant,
      styles,
      confidence,
      evidenceIds: (rawScores[dominant]?.ids ?? []).slice(0, 5)
    }
  }
}
