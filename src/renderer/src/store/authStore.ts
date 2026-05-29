import { create } from 'zustand'

type AuthApi = {
  check:    () => Promise<{ authed: boolean; userId?: string; username?: string }>
  register: (u: string, p: string) => Promise<{ ok: boolean; error?: string }>
  login:    (u: string, p: string) => Promise<{ ok: boolean; error?: string }>
  logout:   () => Promise<void>
  session:  () => Promise<{ userId: string; username: string } | null>
}

const api = (): AuthApi => (window as unknown as { authApi: AuthApi }).authApi

interface AuthState {
  authed:      boolean
  userId:      string | null
  username:    string | null
  isChecking:  boolean

  check:    () => Promise<void>
  register: (username: string, password: string) => Promise<{ ok: boolean; error?: string }>
  login:    (username: string, password: string) => Promise<{ ok: boolean; error?: string }>
  logout:   () => Promise<void>
}

export const useAuthStore = create<AuthState>((set) => ({
  authed:     false,
  userId:     null,
  username:   null,
  isChecking: true,

  check: async () => {
    set({ isChecking: true })
    try {
      const res = await api().check()
      set({ authed: res.authed, userId: res.userId ?? null, username: res.username ?? null })
    } catch {
      set({ authed: false })
    } finally {
      set({ isChecking: false })
    }
  },

  register: async (username, password) => {
    const res = await api().register(username, password)
    if (res.ok) {
      const s = await api().session()
      set({ authed: true, userId: s?.userId ?? null, username: s?.username ?? username })
    }
    return res
  },

  login: async (username, password) => {
    const res = await api().login(username, password)
    if (res.ok) {
      const s = await api().session()
      set({ authed: true, userId: s?.userId ?? null, username: s?.username ?? username })
    }
    return res
  },

  logout: async () => {
    await api().logout()
    set({ authed: false, userId: null, username: null })
  },
}))
