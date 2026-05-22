import type { Memory } from '../../shared/types'

export interface GoalRecord {
  id: string
  content: string
  status: 'active' | 'achieved' | 'abandoned'
  firstMentioned: number
  lastMentioned: number
  mentions: number
  relatedMemoryIds: string[]
  keywords: string[]
}

export interface GoalContext {
  activeGoals: GoalRecord[]
  achievedGoals: GoalRecord[]
  abandonedGoals: GoalRecord[]
  goalVelocity: number   // goals recorded per month
  completionRate: number // 0–1
}

const ACHIEVED_SIGNALS = ['achieved', 'completed', 'done', 'finished', 'accomplished', 'succeeded', 'shipped', 'launched', 'delivered', 'closed', 'resolved']
const ABANDONED_SIGNALS = ['abandoned', 'quit', 'dropped', 'gave up', 'stopped', 'cancelled', 'no longer', 'moved on', 'decided not to', 'giving up']

// Goal-intent phrases: detect goal-like content in non-goal memory types
const GOAL_INTENT_PHRASES = [
  'want to', 'going to', 'planning to', 'goal is', 'aim to',
  'i will', 'by the end of', 'target is', 'objective is', 'intend to',
  'my goal', 'set a goal', 'working toward', 'hoping to', 'trying to achieve',
  'committed to', 'set myself', 'challenge myself', 'this year i', 'this month i'
]

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
  'with', 'that', 'this', 'i', 'my', 'is', 'are', 'was', 'will', 'want',
  'need', 'have', 'been', 'more', 'some', 'make', 'like', 'just', 'from'
])

export class GoalAnalyzer {
  analyze(memories: Memory[]): GoalContext {
    // BUG FIX: previously only scanned memories with type === 'goal', missing goals
    // embedded in journal, reflection, and project_update entries.
    // Now also infer goals from any memory type using intent phrases.
    const explicitGoalMems = memories.filter(m => m.type === 'goal')

    const inferredGoalMems = memories.filter(m => {
      if (m.type === 'goal') return false  // already included above
      const lower = m.content.toLowerCase()
      return GOAL_INTENT_PHRASES.some(phrase => lower.includes(phrase))
    })

    // Deduplicate by id, explicit memories take priority
    const seen = new Set(explicitGoalMems.map(m => m.id))
    const goalMemories = [
      ...explicitGoalMems,
      ...inferredGoalMems.filter(m => !seen.has(m.id))
    ]

    if (goalMemories.length === 0) {
      return { activeGoals: [], achievedGoals: [], abandonedGoals: [], goalVelocity: 0, completionRate: 0 }
    }

    const records = goalMemories.map(gm => this.buildRecord(gm, memories))

    const activeGoals = records.filter(r => r.status === 'active')
    const achievedGoals = records.filter(r => r.status === 'achieved')
    const abandonedGoals = records.filter(r => r.status === 'abandoned')

    const firstTs = memories.reduce((min, m) => Math.min(min, m.createdAt), Infinity)
    const monthSpan = Math.max(1, (Date.now() - firstTs) / (30 * 24 * 60 * 60 * 1000))
    const goalVelocity = goalMemories.length / monthSpan

    const terminated = achievedGoals.length + abandonedGoals.length
    const completionRate = terminated > 0 ? achievedGoals.length / terminated : 0

    return {
      activeGoals: activeGoals.slice(0, 10),
      achievedGoals: achievedGoals.slice(0, 10),
      abandonedGoals: abandonedGoals.slice(0, 10),
      goalVelocity,
      completionRate
    }
  }

  private buildRecord(goalMem: Memory, allMemories: Memory[]): GoalRecord {
    const keywords = this.extractKeywords(goalMem.content)

    const related = allMemories
      .filter(m => m.id !== goalMem.id)
      .filter(m => {
        const text = m.content.toLowerCase()
        return keywords.some(kw => text.includes(kw))
      })
      .sort((a, b) => b.createdAt - a.createdAt)

    const laterMemories = related.filter(m => m.createdAt > goalMem.createdAt)

    let status: GoalRecord['status'] = 'active'
    for (const m of laterMemories) {
      const lText = m.content.toLowerCase()
      const mentionsKeyword = keywords.some(kw => lText.includes(kw))
      if (!mentionsKeyword) continue

      if (ACHIEVED_SIGNALS.some(s => lText.includes(s))) { status = 'achieved'; break }
      if (ABANDONED_SIGNALS.some(s => lText.includes(s))) { status = 'abandoned'; break }
    }

    const allMentions = [goalMem, ...related].sort((a, b) => a.createdAt - b.createdAt)

    return {
      id: goalMem.id,
      content: goalMem.content,  // full content, no truncation
      status,
      firstMentioned: goalMem.createdAt,
      lastMentioned: allMentions[allMentions.length - 1]?.createdAt ?? goalMem.createdAt,
      mentions: allMentions.length,
      relatedMemoryIds: related.slice(0, 5).map(m => m.id),
      keywords
    }
  }

  private extractKeywords(content: string): string[] {
    return (content.toLowerCase().match(/\b[a-z]{4,}\b/g) ?? [])
      .filter(w => !STOP_WORDS.has(w))
      .slice(0, 10)
  }
}
