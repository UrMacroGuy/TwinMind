import { create } from 'zustand'
import type { TwinProfile, Insight, BlindSpot, BehaviorPattern } from '../../../shared/types'

interface TwinState {
  profile: TwinProfile | null
  insights: Insight[]
  blindSpots: BlindSpot[]
  patterns: BehaviorPattern[]
  isLoading: boolean
  isRecomputing: boolean

  loadProfile: () => Promise<void>
  recompute: () => Promise<void>
  loadInsights: () => Promise<void>
  loadBlindSpots: () => Promise<void>
  loadPatterns: () => Promise<void>
}

export const useTwinStore = create<TwinState>((set) => ({
  profile: null,
  insights: [],
  blindSpots: [],
  patterns: [],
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
  }
}))
