import { create } from 'zustand'

export type ToastType = 'success' | 'error' | 'info' | 'warning'

export interface Toast {
  id: string
  type: ToastType
  message: string
  duration?: number
}

interface ToastState {
  toasts: Toast[]
  addToast: (toast: Omit<Toast, 'id'>) => void
  removeToast: (id: string) => void
}

let _id = 0

export const useToastStore = create<ToastState>((set) => ({
  toasts: [],

  addToast: (toast) => {
    const id = `toast-${++_id}`
    set(s => ({ toasts: [...s.toasts, { id, ...toast }] }))
    setTimeout(
      () => set(s => ({ toasts: s.toasts.filter(t => t.id !== id) })),
      toast.duration ?? 3500
    )
  },

  removeToast: (id) =>
    set(s => ({ toasts: s.toasts.filter(t => t.id !== id) }))
}))

/** Hook shorthand for dispatching toasts from any component. */
export function useToast() {
  const add = useToastStore(s => s.addToast)
  return {
    success: (message: string, duration?: number) => add({ type: 'success', message, duration }),
    error:   (message: string, duration?: number) => add({ type: 'error',   message, duration }),
    info:    (message: string, duration?: number) => add({ type: 'info',    message, duration }),
    warning: (message: string, duration?: number) => add({ type: 'warning', message, duration }),
  }
}
