import type { Memory, Project, TimelineEntry, GrowthTrend } from '../../shared/types'
import type { TimelineRepository } from '../repositories/TimelineRepository'
import { TimelineGenerator } from './TimelineGenerator'
import { v4 as uuid } from 'uuid'

export class TimelineService {
  private generator: TimelineGenerator

  constructor(private repo: TimelineRepository) {
    this.generator = new TimelineGenerator(repo)
  }

  autoGenerate(memories: Memory[], projects: Project[]): TimelineEntry[] {
    return this.generator.generate(memories, projects)
  }

  generateGrowthTrend(memories: Memory[]): GrowthTrend[] {
    if (memories.length === 0) return []

    // Group memories by month
    const monthGroups: Record<string, Memory[]> = {}
    memories.forEach(m => {
      const month = new Date(m.createdAt).toISOString().slice(0, 7)
      if (!monthGroups[month]) monthGroups[month] = []
      monthGroups[month].push(m)
    })

    const periods = Object.keys(monthGroups).sort()

    return periods.map((period, index) => {
      const mems = monthGroups[period]
      const avgImportance = mems.reduce((s, m) => s + m.importance, 0) / mems.length
      const avgEmotion = mems.reduce((s, m) => s + m.emotionScore, 0) / mems.length
      const count = mems.length

      // Growth score factors: volume + importance + positive emotion trend
      const baseScore = Math.min(count / 10, 1) * 30
      const importanceScore = avgImportance * 40
      const emotionScore = (avgEmotion + 1) / 2 * 20
      const momentumScore = index > 0 ? Math.min(index / periods.length, 1) * 10 : 0

      const growthScore = Math.round(baseScore + importanceScore + emotionScore + momentumScore)

      const keyMilestone = this.findKeyMilestone(mems)

      return { period, growthScore, keyMilestone }
    })
  }

  autoGenerateEntries(memories: Memory[]): void {
    // Generate timeline entries from significant memories automatically
    const highImpact = memories.filter(m => m.importance >= 0.8 && m.type !== 'note')

    const grouped: Record<string, Memory[]> = {}
    highImpact.forEach(m => {
      const quarter = this.toQuarter(m.createdAt)
      if (!grouped[quarter]) grouped[quarter] = []
      grouped[quarter].push(m)
    })

    Object.entries(grouped).forEach(([period, mems]) => {
      const existing = this.repo.findAll().some(e => e.period === period)
      if (!existing && mems.length >= 2) {
        this.repo.create({
          title: `Key Moments — ${period}`,
          description: `${mems.length} significant events captured during this period.`,
          period,
          type: 'milestone',
          significance: Math.min(mems.length / 5, 1),
          tags: [...new Set(mems.flatMap(m => m.tags))].slice(0, 5),
          evidenceIds: mems.slice(0, 5).map(m => m.id)
        })
      }
    })
  }

  private toQuarter(ts: number): string {
    const d = new Date(ts)
    const q = Math.ceil((d.getMonth() + 1) / 3)
    return `${d.getFullYear()}-Q${q}`
  }

  private findKeyMilestone(memories: Memory[]): string | undefined {
    const top = memories
      .filter(m => m.type === 'goal' || m.importance >= 0.8)
      .sort((a, b) => b.importance - a.importance)[0]
    if (!top) return undefined
    const text = top.content.slice(0, 60)
    return text.length < top.content.length ? text + '…' : text
  }
}
