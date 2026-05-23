import { create } from 'zustand'

const KEY = 'twinmind_tutorial_done'

const isDone = (): boolean => {
  try { return localStorage.getItem(KEY) === '1' } catch { return false }
}

interface TutorialState {
  active: boolean
  step: number
  totalSteps: number
  next:    () => void
  back:    () => void
  skip:    () => void
  finish:  () => void
  restart: () => void
}

export const useTutorialStore = create<TutorialState>((set) => ({
  active:     !isDone(),
  step:       0,
  totalSteps: 7,

  next: () => set(s => {
    const next = s.step + 1
    if (next >= s.totalSteps) {
      try { localStorage.setItem(KEY, '1') } catch {}
      return { active: false, step: 0 }
    }
    return { step: next }
  }),

  back: () => set(s => ({ step: Math.max(0, s.step - 1) })),

  skip: () => {
    try { localStorage.setItem(KEY, '1') } catch {}
    set({ active: false, step: 0 })
  },

  finish: () => {
    try { localStorage.setItem(KEY, '1') } catch {}
    set({ active: false, step: 0 })
  },

  restart: () => {
    try { localStorage.removeItem(KEY) } catch {}
    set({ active: true, step: 0 })
  }
}))
