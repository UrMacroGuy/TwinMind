/// <reference types="vite/client" />

import type { TwinMindAPI } from '../../preload/index'

declare global {
  interface Window {
    api: TwinMindAPI
  }
}
