import type { Memory, Project, TimelineEntry, CreateTimelineInput } from '../../shared/types'
import type { TimelineRepository } from '../repositories/TimelineRepository'

// Auto-generated entries carry an 'auto:<unique-key>' tag to prevent re-creation
// and allow identification for cleanup.

export class TimelineGenerator {
  constructor(private repo: TimelineRepository) {}

  generate(memories: Memory[], projects: Project[]): TimelineEntry[] {
    const existing = this.repo.findAll()
    const autoKeys = new Set(
      existing.flatMap(e => e.tags.filter(t => t.startsWith('auto:')))
    )

    const toCreate: CreateTimelineInput[] = [
      ...this.detectProjectMilestones(projects, autoKeys),
      ...this.detectHabitShifts(memories, autoKeys),
      ...this.detectGrowthEvents(memories, autoKeys),
      ...this.detectDecisionClusters(memories, autoKeys)
    ]

    const created: TimelineEntry[] = []
    toCreate.forEach(input => {
      try {
        created.push(this.repo.create(input))
      } catch {
        // Skip on constraint violation
      }
    })

    return [...existing, ...created].sort((a, b) => a.period.localeCompare(b.period))
  }

  private detectProjectMilestones(
    projects: Project[],
    autoKeys: Set<string>
  ): CreateTimelineInput[] {
    const entries: CreateTimelineInput[] = []

    projects.forEach(p => {
      const startKey = `auto:project-start-${p.id}`
      if (!autoKeys.has(startKey)) {
        autoKeys.add(startKey)
        entries.push({
          title: `Project Started: ${p.name}`,
          description: `"${p.name}" launched in the ${p.phase} phase.${p.description ? ` ${p.description.slice(0, 100)}` : ''}`,
          period: this.toQuarter(p.startedAt),
          type: 'project',
          significance: p.status === 'completed' ? 0.9 : p.status === 'abandoned' ? 0.4 : 0.7,
          tags: [startKey, 'project', p.status, p.phase],
          evidenceIds: [p.id]
        })
      }

      if (p.status === 'completed' || p.status === 'abandoned') {
        const endKey = `auto:project-end-${p.id}`
        if (!autoKeys.has(endKey)) {
          autoKeys.add(endKey)
          entries.push({
            title: p.status === 'completed'
              ? `Project Completed: ${p.name}`
              : `Project Abandoned: ${p.name}`,
            description: p.status === 'completed'
              ? `Successfully completed "${p.name}". A significant execution milestone.`
              : `"${p.name}" was abandoned. This pattern is worth examining in future commitment cycles.`,
            period: this.toQuarter(p.updatedAt),
            type: 'milestone',
            significance: p.status === 'completed' ? 0.95 : 0.5,
            tags: [endKey, 'project', p.status],
            evidenceIds: [p.id]
          })
        }
      }
    })

    return entries
  }

  private detectHabitShifts(memories: Memory[], autoKeys: Set<string>): CreateTimelineInput[] {
    const entries: CreateTimelineInput[] = []
    const habitMemories = memories.filter(m => m.type === 'habit')
    if (habitMemories.length < 3) return entries

    const byMonth: Record<string, Memory[]> = {}
    habitMemories.forEach(m => {
      const month = new Date(m.createdAt).toISOString().slice(0, 7)
      if (!byMonth[month]) byMonth[month] = []
      byMonth[month].push(m)
    })

    const months = Object.keys(byMonth).sort()

    for (let i = 1; i < months.length; i++) {
      const prevCount = byMonth[months[i - 1]].length
      const currCount = byMonth[months[i]].length

      if (currCount >= prevCount * 2 && currCount >= 3) {
        const key = `auto:habit-surge-${months[i]}`
        if (!autoKeys.has(key)) {
          autoKeys.add(key)
          entries.push({
            title: 'Habit Tracking Surge',
            description: `Habit entries doubled (${prevCount} → ${currCount}) in ${months[i]}, indicating a significant shift toward self-monitoring and structured behavior.`,
            period: months[i],
            type: 'habit',
            significance: Math.min(currCount / 10, 0.9),
            tags: [key, 'habits', 'consistency', 'shift'],
            evidenceIds: byMonth[months[i]].slice(0, 5).map(m => m.id)
          })
        }
      } else if (prevCount >= 3 && currCount === 0) {
        const key = `auto:habit-drop-${months[i]}`
        if (!autoKeys.has(key)) {
          autoKeys.add(key)
          entries.push({
            title: 'Habit Tracking Gap',
            description: `Habit entries dropped to zero in ${months[i]} after ${prevCount} the previous month. Potential disruption or change of approach.`,
            period: months[i],
            type: 'shift',
            significance: 0.6,
            tags: [key, 'habits', 'gap', 'shift'],
            evidenceIds: byMonth[months[i - 1]].slice(0, 3).map(m => m.id)
          })
        }
      }
    }

    return entries
  }

  private detectGrowthEvents(memories: Memory[], autoKeys: Set<string>): CreateTimelineInput[] {
    const entries: CreateTimelineInput[] = []
    if (memories.length < 10) return entries

    const byMonth: Record<string, Memory[]> = {}
    memories.forEach(m => {
      const month = new Date(m.createdAt).toISOString().slice(0, 7)
      if (!byMonth[month]) byMonth[month] = []
      byMonth[month].push(m)
    })

    const months = Object.keys(byMonth).sort()

    for (let i = 1; i < months.length; i++) {
      const prev = byMonth[months[i - 1]]
      const curr = byMonth[months[i]]
      const prevAvg = prev.reduce((s, m) => s + m.importance, 0) / prev.length
      const currAvg = curr.reduce((s, m) => s + m.importance, 0) / curr.length

      if (currAvg - prevAvg >= 0.2) {
        const key = `auto:growth-${months[i]}`
        if (!autoKeys.has(key)) {
          autoKeys.add(key)
          entries.push({
            title: 'Growth Acceleration',
            description: `Average memory importance jumped from ${(prevAvg * 100).toFixed(0)}% to ${(currAvg * 100).toFixed(0)}% in ${months[i]}, indicating heightened intentionality and self-awareness.`,
            period: months[i],
            type: 'growth',
            significance: Math.min((currAvg - prevAvg) * 2, 1),
            tags: [key, 'growth', 'intentionality'],
            evidenceIds: curr.filter(m => m.importance >= 0.7).slice(0, 5).map(m => m.id)
          })
        }
      }
    }

    return entries
  }

  private detectDecisionClusters(memories: Memory[], autoKeys: Set<string>): CreateTimelineInput[] {
    const entries: CreateTimelineInput[] = []
    const decisionMemories = memories.filter(m => m.type === 'decision' || m.type === 'goal')
    if (decisionMemories.length < 3) return entries

    const byQuarter: Record<string, Memory[]> = {}
    decisionMemories.forEach(m => {
      const q = this.toQuarter(m.createdAt)
      if (!byQuarter[q]) byQuarter[q] = []
      byQuarter[q].push(m)
    })

    Object.entries(byQuarter).forEach(([quarter, mems]) => {
      if (mems.length >= 3) {
        const key = `auto:decisions-${quarter}`
        if (!autoKeys.has(key)) {
          autoKeys.add(key)
          entries.push({
            title: 'Decision-Making Period',
            description: `${mems.length} significant decisions or goals recorded in ${quarter}. This period shows a high level of intentional planning and direction-setting.`,
            period: quarter,
            type: 'belief',
            significance: Math.min(mems.length / 8, 1),
            tags: [key, 'decisions', 'goals', 'planning'],
            evidenceIds: mems.slice(0, 5).map(m => m.id)
          })
        }
      }
    })

    return entries
  }

  private toQuarter(ts: number): string {
    const d = new Date(ts)
    const q = Math.ceil((d.getMonth() + 1) / 3)
    return `${d.getFullYear()}-Q${q}`
  }
}
