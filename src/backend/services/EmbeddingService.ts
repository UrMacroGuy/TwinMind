import type { Memory, MemorySearchResult } from '../../shared/types'

const STOPWORDS = new Set([
  'a','an','the','and','or','but','in','on','at','to','for','of','with','by',
  'is','are','was','were','be','been','being','have','has','had','do','does',
  'did','will','would','could','should','may','might','shall','can',
  'i','me','my','we','our','you','your','he','she','it','they','them','their',
  'this','that','these','those','what','which','who','how','when','where','why',
  'not','no','nor','so','yet','both','either','just','also','too','very',
  'get','got','go','going','went','make','made','take','took'
])

export class EmbeddingService {
  private vocabulary: string[] = []
  private idf: Map<string, number> = new Map()
  private isBuilt = false

  tokenize(text: string): string[] {
    return text
      .toLowerCase()
      .replace(/[^a-z0-9\s'-]/g, ' ')
      .split(/\s+/)
      .map(t => t.replace(/^['-]+|['-]+$/g, ''))
      .filter(t => t.length > 2 && !STOPWORDS.has(t) && !/^\d+$/.test(t))
  }

  buildFromMemories(memories: Memory[]): void {
    const documents = memories.map(m => m.content)
    this.build(documents)
  }

  build(documents: string[]): void {
    if (documents.length === 0) {
      this.isBuilt = true
      return
    }

    const docFreq = new Map<string, number>()
    const allTokenSets = documents.map(doc => {
      const tokens = new Set(this.tokenize(doc))
      tokens.forEach(token => {
        docFreq.set(token, (docFreq.get(token) || 0) + 1)
      })
      return tokens
    })

    // Collect vocabulary (terms appearing in at least 1 doc)
    const vocabSet = new Set<string>()
    allTokenSets.forEach(ts => ts.forEach(t => vocabSet.add(t)))
    this.vocabulary = Array.from(vocabSet).sort()

    const N = documents.length
    this.idf = new Map()
    this.vocabulary.forEach(term => {
      const df = docFreq.get(term) || 1
      // Smoothed IDF
      this.idf.set(term, Math.log((N + 1) / (df + 1)) + 1)
    })

    this.isBuilt = true
  }

  embed(text: string): number[] {
    if (!this.isBuilt || this.vocabulary.length === 0) return []

    const tokens = this.tokenize(text)
    if (tokens.length === 0) return new Array(this.vocabulary.length).fill(0)

    const tf = new Map<string, number>()
    tokens.forEach(t => tf.set(t, (tf.get(t) || 0) + 1))

    const vector = this.vocabulary.map(term => {
      const termFreq = (tf.get(term) || 0) / tokens.length
      const inverseDocFreq = this.idf.get(term) || 0
      return termFreq * inverseDocFreq
    })

    return this.normalize(vector)
  }

  private normalize(vector: number[]): number[] {
    const magnitude = Math.sqrt(vector.reduce((sum, v) => sum + v * v, 0))
    if (magnitude === 0) return vector
    return vector.map(v => v / magnitude)
  }

  cosineSimilarity(a: number[], b: number[]): number {
    if (a.length !== b.length || a.length === 0) return 0
    return a.reduce((sum, v, i) => sum + v * (b[i] || 0), 0)
  }

  search(query: string, memories: Memory[], topK = 10): MemorySearchResult[] {
    if (!this.isBuilt || memories.length === 0) return []

    const queryEmbedding = this.embed(query)
    if (queryEmbedding.length === 0) return this.keywordFallback(query, memories, topK)

    const results: MemorySearchResult[] = memories
      .filter(m => m.embedding && m.embedding.length > 0)
      .map(memory => ({
        memory,
        score: this.cosineSimilarity(queryEmbedding, memory.embedding!)
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, topK)

    // Supplement with keyword matches if not enough semantic results, then re-sort
    // so keyword scores (0–1 keyword overlap ratio) are interleaved correctly with
    // semantic cosine scores rather than appended in an arbitrary order.
    if (results.length < topK) {
      const kwResults = this.keywordFallback(query, memories, topK - results.length)
      const existingIds = new Set(results.map(r => r.memory.id))
      kwResults.forEach(r => {
        if (!existingIds.has(r.memory.id)) results.push(r)
      })
      results.sort((a, b) => b.score - a.score)
    }

    return results
  }

  private keywordFallback(query: string, memories: Memory[], limit: number): MemorySearchResult[] {
    const queryTokens = this.tokenize(query)
    return memories
      .map(memory => {
        const memTokens = new Set(this.tokenize(memory.content))
        const matches = queryTokens.filter(t => memTokens.has(t)).length
        return { memory, score: matches / Math.max(queryTokens.length, 1) }
      })
      .filter(r => r.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
  }

  get ready(): boolean {
    return this.isBuilt
  }

  get vocabSize(): number {
    return this.vocabulary.length
  }
}
