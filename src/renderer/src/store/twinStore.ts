import { create } from 'zustand'
import type { TwinProfile, Insight, BlindSpot, BehaviorPattern, ResolvedBlindSpot } from '../../../shared/types'

interface TwinState {
  profile: TwinProfile | null
  insights: Insight[]
  blindSpots: BlindSpot[]
  patterns: BehaviorPattern[]
  resolvedSpots: ResolvedBlindSpot[]
  streak: number
  isLoading: boolean
  isRecomputing: boolean

  loadProfile: () => Promise<void>
  recompute: () => Promise<void>
  loadInsights: () => Promise<void>
  loadBlindSpots: () => Promise<void>
  loadPatterns: () => Promise<void>
  loadResolvedSpots: () => Promise<void>
  resolveSpot: (spot: Pick<ResolvedBlindSpot, 'title' | 'type' | 'description'>) => Promise<void>
  unresolveSpot: (title: string) => Promise<void>
  computeStreak: (memories: { createdAt: number }[]) => void
}

function calcStreak(memories: { createdAt: number }[]): number {
  if (memories.length === 0) return 0
  const daySet = new Set(memories.map(m => {
    const d = new Date(m.createdAt)
    return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
  }))
  let streak = 0
  const cursor = new Date()
  for (let i = 0; i < 365; i++) {
    const key = `${cursor.getFullYear()}-${cursor.getMonth()}-${cursor.getDate()}`
    if (daySet.has(key)) {
      streak++
      cursor.setDate(cursor.getDate() - 1)
    } else {
      if (i === 0) { cursor.setDate(cursor.getDate() - 1); continue }
      break
    }
  }
  return streak
}

export const useTwinStore = create<TwinState>((set) => ({
  profile: null,
  insights: [],
  blindSpots: [],
  patterns: [],
  resolvedSpots: [],
  streak: 0,
  isLoading: false,
  isRecomputing: false,

  loadProfile: async () => {
    set({ isLoading: true })
    try {
      const profile = await window.api.twin.getProfile()
      set({ profile })
    } finally {
      set({ isLoading: false })
    }
  },

  recompute: async () => {
    set({ isRecomputing: true })
    try {
      const profile = await window.api.twin.recompute()
      set({ profile })
    } finally {
      set({ isRecomputing: false })
    }
  },

  loadInsights: async () => {
    const insights = await window.api.twin.getInsights()
    set({ insights })
  },

  loadBlindSpots: async () => {
    const blindSpots = await window.api.inference.detectBlindSpots()
    set({ blindSpots })
  },

  loadPatterns: async () => {
    const patterns = await window.api.inference.getPatterns()
    set({ patterns })
  },

  loadResolvedSpots: async () => {
    const resolvedSpots = await window.api.blindspots.getResolved()
    set({ resolvedSpots })
  },

  resolveSpot: async (spot) => {
    const updated = await window.api.blindspots.resolve(spot)
    set({ resolvedSpots: updated })
  },

  unresolveSpot: async (title) => {
    const updated = await window.api.blindspots.unresolve(title)
    set({ resolvedSpots: updated })
  },

  computeStreak: (memories) => {
    set({ streak: calcStreak(memories) })
  }
}))
