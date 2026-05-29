import { ipcMain } from 'electron'
import type { AuthService } from '../../backend/services/AuthService'
import type { SyncService } from '../../backend/services/SyncService'

export function registerAuthHandlers(auth: AuthService, sync: SyncService): void {

  // Check if we have a stored session (and verify it with the server)
  ipcMain.handle('auth:check', async () => {
    if (!auth.isLoggedIn()) return { authed: false }
    const { ok, session } = await auth.verify()
    if (!ok || !session) return { authed: false }
    // Keep sync session_id in sync with the logged-in user
    sync.configure({ sessionId: session.userId })
    return { authed: true, userId: session.userId, username: session.username }
  })

  // Register a new account
  ipcMain.handle('auth:register', async (_e, username: string, password: string) => {
    const result = await auth.register(username, password)
    if (result.ok && result.session) {
      sync.configure({ sessionId: result.session.userId, enabled: true })
    }
    return result
  })

  // Login to an existing account
  ipcMain.handle('auth:login', async (_e, username: string, password: string) => {
    const result = await auth.login(username, password)
    if (result.ok && result.session) {
      sync.configure({ sessionId: result.session.userId, enabled: true })
    }
    return result
  })

  // Logout
  ipcMain.handle('auth:logout', async () => {
    await auth.logout()
    sync.configure({ sessionId: '', enabled: false })
  })

  // Get current session (no network call)
  ipcMain.handle('auth:session', () => {
    const s = auth.getSession()
    if (!s) return null
    return { userId: s.userId, username: s.username }
  })
}
