import { v4 as uuid } from 'uuid'
import type { Memory } from '../../shared/types'
import type { WeeklyDigest } from '../../shared/types'

// Themes used for top-theme detection (mirrors BlindSpotDetector keywords)
const THEMES: { title: string; keywords: string[] }[] = [
  { title: 'Deep Work & Execution',      keywords: ['build', 'code', 'ship', 'launch', 'work', 'execute', 'product', 'feature', 'progress', 'deadline'] },
  { title: 'Learning & Growth',          keywords: ['learn', 'read', 'study', 'course', 'research', 'skill', 'improve', 'understand', 'knowledge'] },
  { title: 'Relationships & People',     keywords: ['friend', 'family', 'team', 'meet', 'talk', 'call', 'people', 'social', 'connect', 'network'] },
  { title: 'Health & Energy',            keywords: ['sleep', 'exercise', 'gym', 'tired', 'energy', 'health', 'rest', 'run', 'eat', 'stress'] },
  { title: 'Money & Finance',            keywords: ['money', 'revenue', 'income', 'cost', 'invest', 'pay', 'bank', 'finance', 'salary', 'runway'] },
  { title: 'Goals & Strategy',           keywords: ['goal', 'plan', 'strategy', 'vision', 'target', 'objective', 'focus', 'priority', 'decide'] },
  { title: 'Ideas & Creativity',         keywords: ['idea', 'creative', 'concept', 'design', 'explore', 'new', 'innovate', 'imagine', 'experiment'] },
  { title: 'Emotions & Mindset',         keywords: ['feel', 'emotion', 'mood', 'anxiety', 'happy', 'sad', 'confident', 'doubt', 'fear', 'excited'] },
]

function getWeekBounds(now: number): { weekStart: number; weekEnd: number } {
  const d = new Date(now)
  const day = d.getDay() // 0=Sun,1=Mon...
  const diff = day === 0 ? -6 : 1 - day // adjust so Monday is start
  const monday = new Date(d)
  monday.setDate(d.getDate() + diff)
  monday.setHours(0, 0, 0, 0)
  const sunday = new Date(monday)
  sunday.setDate(monday.getDate() + 6)
  sunday.setHours(23, 59, 59, 999)
  return { weekStart: monday.getTime(), weekEnd: sunday.getTime() }
}

function calcStreak(memories: Memory[], now: number): number {
  if (memories.length === 0) return 0
  const daySet = new Set(memories.map(m => {
    const d = new Date(m.createdAt)
    return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
  }))
  let streak = 0
  const cursor = new Date(now)
  for (let i = 0; i < 365; i++) {
    const key = `${cursor.getFullYear()}-${cursor.getMonth()}-${cursor.getDate()}`
    if (daySet.has(key)) {
      streak++
      cursor.setDate(cursor.getDate() - 1)
    } else {
      // Allow today to be missed (streak still counting from yesterday)
      if (i === 0) { cursor.setDate(cursor.getDate() - 1); continue }
      break
    }
  }
  return streak
}

function buildInsight(
  weekMems: Memory[],
  topTheme: string | null,
  streak: number,
  allMems: Memory[]
): string {
  if (weekMems.length === 0) {
    return 'No memories logged this week. Consistent reflection is what turns experience into growth — even one entry a day makes a measurable difference over 30 days.'
  }

  const avgEmotion = weekMems.reduce((s, m) => s + m.emotionScore, 0) / weekMems.length
  const highImportance = weekMems.filter(m => m.importance >= 0.7).length
  const goalCount = weekMems.filter(m => m.type === 'goal').length
  const reflectionCount = weekMems.filter(m => m.type === 'reflection' || m.type === 'journal').length

  const parts: string[] = []

  if (streak >= 7) {
    parts.push(`${streak}-day streak — consistency is compounding.`)
  } else if (streak >= 3) {
    parts.push(`${streak} days in a row — building momentum.`)
  }

  if (topTheme) {
    parts.push(`This week's dominant theme was "${topTheme}".`)
  }

  if (avgEmotion > 0.25) {
    parts.push('Emotional tone was positive — high energy entries tend to build on themselves.')
  } else if (avgEmotion < -0.2) {
    parts.push('Some emotional tension logged this week — check if any unresolved threads need attention.')
  }

  if (highImportance >= 3) {
    parts.push(`${highImportance} high-importance entries — good signal density for pattern detection.`)
  }

  if (goalCount > 0 && reflectionCount === 0) {
    parts.push('Goals logged but no reflections — add a reflection to close the loop on intent vs. reality.')
  }

  if (allMems.length < 15) {
    parts.push('More memories = sharper twin. Keep logging even small observations.')
  }

  return parts.length > 0
    ? parts.join(' ')
    : `${weekMems.length} memories logged. Keep the reflection habit going — patterns emerge over time.`
}

export class DigestService {
  generate(allMemories: Memory[], now = Date.now()): WeeklyDigest {
    const { weekStart, weekEnd } = getWeekBounds(now)
    const weekMems = allMemories.filter(m => m.createdAt >= weekStart && m.createdAt <= weekEnd)

    // Count by type
    const memoriesByType: Record<string, number> = {}
    weekMems.forEach(m => { memoriesByType[m.type] = (memoriesByType[m.type] ?? 0) + 1 })

    // Top theme
    let topTheme: string | null = null
    let topThemeCount = 0
    THEMES.forEach(theme => {
      const count = weekMems.filter(m =>
        theme.keywords.some(kw => m.content.toLowerCase().includes(kw))
      ).length
      if (count > topThemeCount) { topTheme = theme.title; topThemeCount = count }
    })
    if (topThemeCount < 2) { topTheme = null; topThemeCount = 0 }

    const streak = calcStreak(allMemories, now)
    const insight = buildInsight(weekMems, topTheme, streak, allMemories)

    return {
      id: uuid(),
      weekStart,
      weekEnd,
      memoriesLogged: weekMems.length,
      memoriesByType,
      newBlindSpotsCount: 0,   // filled in by handler using live detector output
      topTheme,
      topThemeCount,
      insightOfTheWeek: insight,
      streakDays: streak,
      generatedAt: now
    }
  }
}
