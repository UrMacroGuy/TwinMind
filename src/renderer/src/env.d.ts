/// <reference types="vite/client" />

import type { TwinMindAPI } from '../../preload/index'

declare global {
  interface Window {
    api: TwinMindAPI
    geminiKey: {
      set:    (apiKey: string) => Promise<{ success: boolean; active: boolean }>
      hasKey: ()               => Promise<{ active: boolean }>
      clear:  ()               => Promise<{ success: boolean }>
    }
    nvidiaKey: {
      set:    (apiKey: string) => Promise<{ success: boolean; active: boolean }>
      hasKey: ()               => Promise<{ active: boolean; encrypted: boolean }>
      clear:  ()               => Promise<{ success: boolean }>
    }
    licenseFile: {
      read:  ()              => Promise<unknown>
      write: (data: unknown) => Promise<boolean>
    }
    windowControls: {
      minimize:    () => Promise<void>
      maximize:    () => Promise<void>
      close:       () => Promise<void>
      isMaximized: () => Promise<boolean>
    }
  }
}
