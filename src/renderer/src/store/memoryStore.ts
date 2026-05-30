import { create } from 'zustand'
import type { Memory, CreateMemoryInput, MemoryFilter, UpdateMemoryInput } from '../../../shared/types'

interface MemoryState {
  memories: Memory[]
  isLoading: boolean
  filter: MemoryFilter
  searchQuery: string

  loadMemories: (filter?: MemoryFilter) => Promise<void>
  addMemory: (input: CreateMemoryInput) => Promise<Memory>
  updateMemory: (id: string, patch: UpdateMemoryInput) => Promise<void>
  deleteMemory: (id: string) => Promise<void>
  searchMemories: (query: string) => Promise<Memory[]>
  setFilter: (filter: MemoryFilter) => void
  setSearchQuery: (q: string) => void
}

export const useMemoryStore = create<MemoryState>((set, get) => ({
  memories: [],
  isLoading: false,
  filter: {},
  searchQuery: '',

  loadMemories: async (filter?: MemoryFilter) => {
    if (!window.api) throw new Error('App is still loading. Please wait a moment and try again.')
    set({ isLoading: true })
    try {
      const memories = await window.api.memory.list(filter ?? get().filter)
      set({ memories })
    } finally {
      set({ isLoading: false })
    }
  },

  addMemory: async (input: CreateMemoryInput) => {
    if (!window.api) throw new Error('App is still loading. Please wait a moment and try again.')
    const memory = await window.api.memory.create(input)
    set(s => ({ memories: [memory, ...s.memories] }))
    return memory
  },

  updateMemory: async (id: string, patch: UpdateMemoryInput) => {
    if (!window.api) throw new Error('App is still loading. Please wait a moment and try again.')
    const updated = await window.api.memory.update(id, patch)
    set(s => ({
      memories: s.memories.map(m => m.id === id ? updated : m)
    }))
  },

  deleteMemory: async (id: string) => {
    if (!window.api) throw new Error('App is still loading. Please wait a moment and try again.')
    await window.api.memory.remove(id)
    set(s => ({ memories: s.memories.filter(m => m.id !== id) }))
  },

  searchMemories: async (query: string): Promise<Memory[]> => {
    if (!window.api) throw new Error('App is still loading. Please wait a moment and try again.')
    if (!query.trim()) return get().memories
    const results = await window.api.memory.search(query, 30)
    return results.map((r: { memory: Memory }) => r.memory)
  },

  setFilter: (filter: MemoryFilter) => set({ filter }),
  setSearchQuery: (searchQuery: string) => set({ searchQuery })
}))
