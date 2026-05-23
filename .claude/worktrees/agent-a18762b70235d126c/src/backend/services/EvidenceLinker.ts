import type { Memory } from '../../shared/types'

export interface LinkedEvidence {
  memoryId: string
  content: string
  relevanceScore: number
  quote: string
  type: string
  createdAt: number
}

export interface EvidenceBundle {
  primaryEvidence: LinkedEvidence[]
  counterEvidence: LinkedEvidence[]
  evidenceStrength: number
  quotedInsight: string
}

export class EvidenceLinker {
  link(
    patternKeywords: string[],
    memories: Memory[],
    maxPrimary = 5,
    maxCounter = 2
  ): EvidenceBundle {
    if (memories.length === 0 || patternKeywords.length === 0) {
      return {
        primaryEvidence: [],
        counterEvidence: [],
        evidenceStrength: 0,
        quotedInsight: 'No evidence available.'
      }
    }

    const lower = patternKeywords.map(k => k.toLowerCase())

    const scored = memories
      .map(m => {
        const text = m.content.toLowerCase()
        let hits = 0
        lower.forEach(kw => { if (text.includes(kw)) hits++ })
        return { memory: m, relevance: hits / lower.length }
      })
      .filter(s => s.relevance > 0)
      .sort((a, b) => b.relevance - a.relevance)

    const toLinked = (s: { memory: Memory; relevance: number }): LinkedEvidence => ({
      memoryId: s.memory.id,
      content: s.memory.content,
      relevanceScore: s.relevance,
      quote: this.extractBestQuote(s.memory.content, lower),
      type: s.memory.type,
      createdAt: s.memory.createdAt
    })

    const primaryEvidence = scored.slice(0, maxPrimary).map(toLinked)
    // Counter evidence: highly relevant but positive emotion (may contradict the pattern)
    const counterEvidence = scored
      .filter(s => s.memory.emotionScore > 0.3)
      .slice(0, maxCounter)
      .map(toLinked)

    const evidenceStrength =
      primaryEvidence.length > 0
        ? primaryEvidence.reduce((sum, e) => sum + e.relevanceScore, 0) / primaryEvidence.length
        : 0

    const quotedInsight =
      primaryEvidence.length > 0
        ? `"${primaryEvidence[0].quote}"${primaryEvidence.length > 1 ? ` — and ${primaryEvidence.length - 1} other supporting entr${primaryEvidence.length === 2 ? 'y' : 'ies'}.` : '.'}`
        : 'No direct evidence found.'

    return { primaryEvidence, counterEvidence, evidenceStrength, quotedInsight }
  }

  private extractBestQuote(content: string, keywords: string[]): string {
    const sentences = content
      .split(/[.!?]+/)
      .map(s => s.trim())
      .filter(s => s.length > 10)

    if (sentences.length === 0) return content.slice(0, 100)

    let best = sentences[0]
    let bestScore = 0

    sentences.forEach(sentence => {
      const lower = sentence.toLowerCase()
      let hits = 0
      keywords.forEach(kw => { if (lower.includes(kw)) hits++ })
      if (hits > bestScore) {
        bestScore = hits
        best = sentence
      }
    })

    return best.length > 100 ? best.slice(0, 97) + '…' : best
  }
}
