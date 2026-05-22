/**
 * dedup.ts — Client-side deduplication utilities.
 *
 * Rules:
 *  • No topic (title keyword cluster) appears more than `maxPerCluster` times.
 *  • Items are compared by extracting meaningful keywords (4+ chars) from their titles.
 *  • Two items are considered the same cluster if they share ≥ 2 meaningful keywords.
 *  • Within a cluster, lower-scored items are dropped (sort by confidence / severity first).
 */

// Stop-words that should not count as meaningful overlap
const STOP_WORDS = new Set([
  'your', 'you', 'have', 'from', 'that', 'this', 'with', 'will', 'been', 'they',
  'their', 'there', 'when', 'what', 'which', 'into', 'about', 'over', 'after',
  'more', 'than', 'also', 'some', 'each', 'high', 'low', 'new', 'old', 'via',
  'action', 'pattern', 'cycle', 'bias', 'trap', 'loop', 'goal', 'risk',
])

function keywordsOf(title: string): string[] {
  return title
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length >= 4 && !STOP_WORDS.has(w))
}

function overlap(a: string[], b: string[]): number {
  const bSet = new Set(b)
  return a.filter(w => bSet.has(w)).length
}

/**
 * Deduplicate a list of titled items.
 * Items with more than `maxPerCluster` semantically-similar titles are pruned.
 * Pass items pre-sorted by score descending so the best ones survive.
 */
export function deduplicateByTitle<T extends { title: string }>(
  items: T[],
  maxPerCluster = 2
): T[] {
  const clusters: Array<{ keywords: string[]; count: number }> = []
  const result: T[] = []

  for (const item of items) {
    const kws = keywordsOf(item.title)

    // Find existing cluster this item belongs to
    const existingCluster = clusters.find(c => overlap(c.keywords, kws) >= 2)

    if (existingCluster) {
      if (existingCluster.count < maxPerCluster) {
        existingCluster.count++
        result.push(item)
      }
      // else: drop — cluster is full
    } else {
      // New cluster
      clusters.push({ keywords: kws, count: 1 })
      result.push(item)
    }
  }

  return result
}

/**
 * Convenience: deduplicate insights sorted by confidence descending.
 */
export function deduplicateInsights<T extends { title: string; confidence: number }>(
  items: T[],
  maxPerCluster = 2
): T[] {
  const sorted = [...items].sort((a, b) => b.confidence - a.confidence)
  return deduplicateByTitle(sorted, maxPerCluster)
}

/**
 * Convenience: deduplicate blind spots sorted by severity descending.
 */
export function deduplicateBlindSpots<T extends { title: string; severity: number }>(
  items: T[],
  maxPerCluster = 2
): T[] {
  const sorted = [...items].sort((a, b) => b.severity - a.severity)
  return deduplicateByTitle(sorted, maxPerCluster)
}
