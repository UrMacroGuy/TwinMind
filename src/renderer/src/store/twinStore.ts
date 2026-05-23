import { create } from 'zustand'
import type { TwinProfile, Insight, BlindSpot, BehaviorPattern, ResolvedBlindSpot } from '../../../shared/types'

interface TwinState {
  profile: TwinProfile | null
  insights: Insight[]
  blindSpots: BlindSpot[]
  patterns: BehaviorPattern[]
  resolvedSpots: ResolvedBlindSpot[]
  isLoading: boolean
  isRecomputing: boolean

  loadProfile: () => Promise<void>
  recompute: () => Promise<void>
  loadInsights: () => Promise<void>
  loadBlindSpots: () => Promise<void>
  loadPatterns: () => Promise<void>
  loadResolvedSpots: () => Promise<void>
  resolveSpot: (spot: { title: string; type: string; description: string }) => Promise<void>
  unresolveSpot: (title: string) => Promise<void>
}

export const useTwinStore = create<TwinState>((set) => ({
  profile: null,
  insights: [],
  blindSpots: [],
  patterns: [],
  resolvedSpots: [],
  isLoading: false,
  isRecomputing: false,

  loadProfile: async () => {
    set({ isLoading: true })
    try {
      const profile = await window.api.twin.getProfile()
      set({ profile })
    } catch (e) {
      console.warn('[TwinStore] loadProfile error:', e)
    } finally {
      set({ isLoading: false })
    }
  },

  recompute: async () => {
    set({ isRecomputing: true })
    try {
      const profile = await window.api.twin.recompute()
      set({ profile })
    } catch (e) {
      console.warn('[TwinStore] recompute error:', e)
    } finally {
      set({ isRecomputing: false })
    }
  },

  loadInsights: async () => {
    try {
      const insights = await window.api.twin.getInsights()
      set({ insights })
    } catch (e) {
      console.warn('[TwinStore] loadInsights error:', e)
    }
  },

  loadBlindSpots: async () => {
    try {
      const blindSpots = await window.api.inference.detectBlindSpots()
      set({ blindSpots })
    } catch (e) {
      console.warn('[TwinStore] loadBlindSpots error:', e)
    }
  },

  loadPatterns: async () => {
    try {
      const patterns = await window.api.inference.getPatterns()
      set({ patterns })
    } catch (e) {
      console.warn('[TwinStore] loadPatterns error:', e)
    }
  },

  loadResolvedSpots: async () => {
    try {
      const resolvedSpots = await window.api.blindspots.getResolved()
      set({ resolvedSpots })
    } catch (e) {
      console.warn('[TwinStore] loadResolvedSpots error:', e)
    }
  },

  resolveSpot: async (spot) => {
    try {
      const resolvedSpots = await window.api.blindspots.resolve(spot)
      set({ resolvedSpots })
    } catch (e) {
      console.warn('[TwinStore] resolveSpot error:', e)
    }
  },

  unresolveSpot: async (title) => {
    try {
      const resolvedSpots = await window.api.blindspots.unresolve(title)
      set({ resolvedSpots })
    } catch (e) {
      console.warn('[TwinStore] unresolveSpot error:', e)
    }
  },
}))
