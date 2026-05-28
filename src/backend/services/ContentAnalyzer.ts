/**
 * ContentAnalyzer — auto-compute emotionScore and importance from memory text.
 * No external API required: purely lexical analysis using curated word lists.
 * Called on every memory creation/update to ensure scores reflect actual content,
 * not just whatever the user happened to drag the sliders to.
 */

// ── Emotion lexicons ──────────────────────────────────────────────────────────

const POSITIVE_WORDS = [
  'excited', 'exciting', 'amazing', 'great', 'fantastic', 'love', 'happy', 'joy',
  'proud', 'achieved', 'success', 'excellent', 'wonderful', 'good', 'positive',
  'confident', 'motivated', 'energized', 'breakthrough', 'progress', 'win', 'winning',
  'nailed', 'shipped', 'launched', 'completed', 'done', 'finished', 'accomplished',
  'grateful', 'thankful', 'inspired', 'optimistic', 'hopeful', 'strong', 'growing',
  'improving', 'better', 'improved', 'clarity', 'clear', 'focused', 'momentum',
  'awesome', 'incredible', 'opportunity', 'potential', 'believe', 'commit',
  'thrilled', 'delighted', 'relieved', 'satisfied', 'encouraged', 'pumped'
]

const NEGATIVE_WORDS = [
  'worried', 'anxious', 'scared', 'fear', 'terrible', 'awful', 'bad', 'failed',
  'failure', 'depressed', 'sad', 'frustrated', 'angry', 'overwhelmed', 'stuck',
  'lost', 'confused', 'stressed', 'exhausted', 'burnt out', 'burnout', 'doubt',
  'uncertain', 'disappointing', 'disappointed', 'regret', 'mistake', 'wrong',
  'hate', 'useless', 'hopeless', 'tired', 'struggling', 'problem', 'issue',
  'broken', 'blocked', 'behind', 'falling behind', 'can\'t', 'cannot', 'impossible',
  'difficult', 'hard', 'pain', 'painful', 'suffer', 'suffering', 'helpless',
  'ashamed', 'embarrassed', 'rejected', 'lonely', 'isolated', 'drained'
]

// High-emotion intensifiers that amplify the score
const INTENSIFIERS = ['very', 'extremely', 'so', 'really', 'absolutely', 'completely', 'totally', 'incredibly']

// Negation words that flip the sentiment of nearby words
const NEGATIONS = ['not', "n't", 'never', 'no', 'nothing', 'nobody', 'nowhere', 'neither', 'nor']

// ── Importance signals ────────────────────────────────────────────────────────

const HIGH_IMPORTANCE_SIGNALS = [
  'critical', 'important', 'major', 'significant', 'crucial', 'essential', 'key',
  'must', 'have to', 'need to', 'deadline', 'urgent', 'launch', 'shipped',
  'decided', 'committed', 'breakthrough', 'realization', 'realise', 'realize',
  'discovered', 'learned', 'pivoted', 'pivot', 'changed everything', 'turning point',
  'promotion', 'hired', 'quit', 'started', 'ended', 'deployed', 'released',
  'investment', 'raised', 'funded', 'partnership', 'signed', 'contract',
  'milestone', 'achieved', 'accomplished', 'won', 'lost', 'failed', 'rejected'
]

// Type-based importance baselines — goal and decision memories carry more weight by nature
const TYPE_IMPORTANCE_BASELINE: Record<string, number> = {
  goal:           0.72,
  decision:       0.78,
  conflict:       0.74,
  lesson:         0.70,
  fear:           0.68,
  breakthrough:   0.82,
  relationship:   0.64,
  burnout:        0.76,
  goal_progress:  0.66,
  contradiction:  0.78,
  self_observation: 0.68,
  achievement:    0.82,
  reflection:     0.52,
  journal:        0.48,
  habit:          0.58,
  project_update: 0.60,
  insight:        0.72,
  connection:     0.52,
}

const DEFAULT_TYPE_BASELINE = 0.55

// ── ContentAnalyzer ───────────────────────────────────────────────────────────

export class ContentAnalyzer {
  /**
   * Compute an emotionScore in [-1, +1] from content.
   * 0 = neutral, +1 = strongly positive, -1 = strongly negative.
   * Takes basic negation into account ("not happy" → negative signal).
   */
  analyzeEmotion(content: string): number {
    const lower = content.toLowerCase()
    const tokens = lower.split(/\s+/)

    let positiveHits = 0
    let negativeHits = 0

    // Sentence-level scan with look-behind negation window (3 tokens)
    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i].replace(/[^a-z']/g, '')
      // Exact-match negation look-behind (3-token window).
      // Previously used startsWith() which matched "novel"→"no", "notable"→"not", etc.
      // causing false negation of adjacent positive words. Exact equality is correct.
      const isNegated = (i >= 1 && NEGATIONS.some(n => tokens[i - 1].replace(/[^a-z']/g, '') === n)) ||
                        (i >= 2 && NEGATIONS.some(n => tokens[i - 2].replace(/[^a-z']/g, '') === n)) ||
                        (i >= 3 && NEGATIONS.some(n => tokens[i - 3].replace(/[^a-z']/g, '') === n))

      const isAmplified = i >= 1 && INTENSIFIERS.includes(tokens[i - 1])

      const weight = isAmplified ? 1.5 : 1.0

      if (POSITIVE_WORDS.includes(token)) {
        if (isNegated) negativeHits += weight
        else positiveHits += weight
      } else if (NEGATIVE_WORDS.includes(token)) {
        if (isNegated) positiveHits += weight * 0.5  // "not bad" → weak positive
        else negativeHits += weight
      }
    }

    // Multi-word negative phrases
    NEGATIVE_WORDS.filter(w => w.includes(' ')).forEach(phrase => {
      if (lower.includes(phrase)) negativeHits += 1.5
    })

    const total = positiveHits + negativeHits
    if (total === 0) return 0

    // Raw score: -1 to +1
    const raw = (positiveHits - negativeHits) / total

    // Intensity envelope: weak signal (few hits) → stays near 0
    const intensity = Math.min(total / 6, 1)

    return parseFloat((raw * intensity).toFixed(3))
  }

  /**
   * Compute an importance score in [0, 1] from content and memory type.
   * Higher = more signal-bearing / consequential memory.
   */
  analyzeImportance(content: string, type: string): number {
    const lower = content.toLowerCase()

    // Start from the type baseline
    const baseline = TYPE_IMPORTANCE_BASELINE[type] ?? DEFAULT_TYPE_BASELINE

    // Count high-importance signal words
    let signalHits = 0
    HIGH_IMPORTANCE_SIGNALS.forEach(signal => {
      if (lower.includes(signal)) signalHits++
    })

    // Word count: longer entries tend to be more important (caps at 200 words)
    const wordCount = content.trim().split(/\s+/).length
    const lengthBonus = Math.min(wordCount / 200, 1) * 0.12

    // Signal bonus: capped at +0.18
    const signalBonus = Math.min(signalHits * 0.04, 0.18)

    // Exclamation/emphasis bonus
    const exclamationBonus = (content.match(/!/g)?.length ?? 0) > 2 ? 0.05 : 0

    const raw = baseline + signalBonus + lengthBonus + exclamationBonus
    return parseFloat(Math.min(raw, 1.0).toFixed(3))
  }
}
