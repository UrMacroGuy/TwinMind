import { create } from 'zustand'

interface AppState {
  ready: boolean
  sidebarCollapsed: boolean
  activeModal: string | null
  setReady: (v: boolean) => void
  toggleSidebar: () => void
  openModal: (name: string) => void
  closeModal: () => void
}

export const useAppStore = create<AppState>((set) => ({
  ready: false,
  sidebarCollapsed: false,
  activeModal: null,

  setReady: (v) => set({ ready: v }),
  toggleSidebar: () => set(s => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  openModal: (name) => set({ activeModal: name }),
  closeModal: () => set({ activeModal: null })
}))
