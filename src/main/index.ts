import { app, BrowserWindow, ipcMain, shell, safeStorage } from 'electron'
import { join } from 'path'
import { readFileSync, writeFileSync, existsSync, unlinkSync } from 'fs'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import { INFERENCE_CONFIGURE_NVIDIA } from '../shared/constants'
import { AIAnalyzer } from '../backend/services/AIAnalyzer'

import { initDb, closeDb, persistNow } from '../backend/database/connection'
import { MemoryRepository } from '../backend/repositories/MemoryRepository'
import { TwinRepository } from '../backend/repositories/TwinRepository'
import { TimelineRepository } from '../backend/repositories/TimelineRepository'
import { ProjectRepository } from '../backend/repositories/ProjectRepository'
import { InferenceEngine } from '../backend/services/InferenceEngine'
import { BlindSpotDetector } from '../backend/services/BlindSpotDetector'
import { TimelineService } from '../backend/services/TimelineService'
import { BackgroundIndexer } from '../backend/services/BackgroundIndexer'
import { GraphBuilder } from '../backend/services/GraphBuilder'
import { TwinAgent } from '../backend/agents/TwinAgent'

import { registerMemoryHandlers } from './ipc/memoryHandlers'
import { registerTwinHandlers } from './ipc/twinHandlers'
import { registerInferenceHandlers } from './ipc/inferenceHandlers'
import { registerProjectHandlers } from './ipc/projectHandlers'
import { registerBlindspotHandlers } from './ipc/blindspotHandlers'
import { registerGoalHandlers } from './ipc/goalHandlers'
import { registerDigestHandlers } from './ipc/digestHandlers'
import { registerTwinTalkHandlers } from './ipc/twinTalkHandlers'
import { registerSyncHandlers } from './ipc/syncHandlers'
import { registerReflectionHandlers, reflectionService } from './ipc/reflectionHandlers'
import { GeminiService } from '../backend/services/GeminiService'
import { SyncService } from '../backend/services/SyncService'
import { SyncCodeService } from '../backend/services/SyncCodeService'

// Stored reference so IPC handlers always target the right window,
// even on frameless builds where getFocusedWindow() can return null.
let mainWindow: BrowserWindow | null = null

function createWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    show: false,
    frame: false,
    titleBarStyle: 'hidden',
    backgroundColor: '#070707',
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'), // built by electron-vite
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  win.on('ready-to-show', () => win.show())

  win.webContents.setWindowOpenHandler(({ url }) => {
    try {
      const parsed = new URL(url)
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        shell.openExternal(parsed.toString())
      }
    } catch {
      // Ignore malformed or non-web URLs.
    }
    return { action: 'deny' }
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    win.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    win.loadFile(join(__dirname, '../renderer/index.html'))
  }

  return win
}

// ── safeStorage helpers (OS-level encrypted key storage) ─────────────────────

function nvKeyPath(userData: string): string {
  return join(userData, 'nvidia.enc')
}
function nvKeyPathPlain(userData: string): string {
  return join(userData, 'nvidia.key')
}

function saveApiKey(userData: string, apiKey: string): boolean {
  try {
    if (safeStorage.isEncryptionAvailable()) {
      const buf = safeStorage.encryptString(apiKey)
      writeFileSync(nvKeyPath(userData), buf)
    } else {
      // Fallback for dev environments where OS encryption is unavailable
      writeFileSync(nvKeyPathPlain(userData), apiKey, 'utf8')
    }
    return true
  } catch { return false }
}

function loadApiKey(userData: string): string | null {
  try {
    if (safeStorage.isEncryptionAvailable()) {
      const path = nvKeyPath(userData)
      if (!existsSync(path)) {
        // Check if there's a plaintext fallback to migrate
        const plain = nvKeyPathPlain(userData)
        if (existsSync(plain)) {
          const key = readFileSync(plain, 'utf8').trim()
          if (key) { saveApiKey(userData, key); unlinkSync(plain) }
          return key || null
        }
        return null
      }
      const buf = readFileSync(path)
      return safeStorage.decryptString(buf)
    } else {
      const plain = nvKeyPathPlain(userData)
      if (!existsSync(plain)) return null
      return readFileSync(plain, 'utf8').trim() || null
    }
  } catch { return null }
}

function clearApiKey(userData: string): void {
  try {
    const path = nvKeyPath(userData)
    if (existsSync(path)) unlinkSync(path)
    const plain = nvKeyPathPlain(userData)
    if (existsSync(plain)) unlinkSync(plain)
  } catch { /* ignore */ }
}

// ── Gemini key (Twin Talk) — stored in OS-level encrypted storage ─────────────

function geminiKeyPath(userData: string): string {
  return join(userData, 'gemini.enc')
}
function geminiKeyPathPlain(userData: string): string {
  return join(userData, 'gemini.key')
}

function saveGeminiKey(userData: string, apiKey: string): boolean {
  try {
    if (safeStorage.isEncryptionAvailable()) {
      writeFileSync(geminiKeyPath(userData), safeStorage.encryptString(apiKey))
    } else {
      writeFileSync(geminiKeyPathPlain(userData), apiKey, 'utf8')
    }
    return true
  } catch { return false }
}

function loadGeminiKey(userData: string): string | null {
  try {
    if (safeStorage.isEncryptionAvailable()) {
      const p = geminiKeyPath(userData)
      if (!existsSync(p)) {
        const plain = geminiKeyPathPlain(userData)
        if (existsSync(plain)) {
          const key = readFileSync(plain, 'utf8').trim()
          if (key) { saveGeminiKey(userData, key); unlinkSync(plain) }
          return key || null
        }
        return null
      }
      return safeStorage.decryptString(readFileSync(p))
    } else {
      const plain = geminiKeyPathPlain(userData)
      if (!existsSync(plain)) return null
      return readFileSync(plain, 'utf8').trim() || null
    }
  } catch { return null }
}

function clearGeminiKey(userData: string): void {
  try {
    const p = geminiKeyPath(userData)
    if (existsSync(p)) unlinkSync(p)
    const plain = geminiKeyPathPlain(userData)
    if (existsSync(plain)) unlinkSync(plain)
  } catch { /* ignore */ }
}

// ─────────────────────────────────────────────────────────────────────────────

app.whenReady().then(async () => {
  electronApp.setAppUserModelId('com.twinmind.desktop')

  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // Async DB init (sql.js loads WASM)
  const db = await initDb()

  const memRepo = new MemoryRepository(db)
  const twinRepo = new TwinRepository(db)
  const timelineRepo = new TimelineRepository(db)
  const projectRepo = new ProjectRepository(db)

  // ── AI services (configured from safeStorage after app.getPath is ready) ─
  const aiAnalyzer = new AIAnalyzer()
  const userData   = app.getPath('userData')
  const syncService    = new SyncService(userData)
  const syncCodeService = new SyncCodeService(userData)
  // Wire the sync code as the session identity.
  // Preserve the user's enabled/disabled preference — only default to enabled on first install
  // (detected by an empty sessionId in the saved config, meaning no config file existed yet).
  const existingSync = syncService.getConfig()
  syncService.configure({
    sessionId: syncCodeService.getCode(),
    ...(existingSync.sessionId === '' ? { enabled: true } : {}),
  })
  const storedKey = loadApiKey(userData)
  if (storedKey) aiAnalyzer.configure(storedKey)

  const inferenceEngine = new InferenceEngine(memRepo, twinRepo, projectRepo, aiAnalyzer)
  const blindSpotDetector = new BlindSpotDetector()
  const timelineService = new TimelineService(timelineRepo)
  const twinAgent = new TwinAgent(inferenceEngine.embeddingService)
  const backgroundIndexer = new BackgroundIndexer(memRepo, inferenceEngine.embeddingService)
  const graphBuilder = new GraphBuilder(db)

  // Configure TwinAgent with the same user-provided key (for simulations)
  if (storedKey) twinAgent.setNvidiaConfig({ apiKey: storedKey, enabled: true })

  // Configure ReflectionService with the same user-provided key (for personalized reflection answers)
  if (storedKey) reflectionService.setNvidiaConfig(storedKey)

  registerMemoryHandlers(memRepo, inferenceEngine, backgroundIndexer, syncService)
  registerSyncHandlers(syncService, memRepo, projectRepo, backgroundIndexer, inferenceEngine, syncCodeService)
  registerTwinHandlers(twinRepo, memRepo, inferenceEngine)
  registerInferenceHandlers(twinRepo, memRepo, projectRepo, twinAgent, blindSpotDetector, inferenceEngine, aiAnalyzer)
  registerProjectHandlers(projectRepo, timelineRepo, timelineService, db, memRepo, graphBuilder, syncService)
  registerBlindspotHandlers(db)
  registerGoalHandlers(memRepo, db)
  registerDigestHandlers(db, memRepo, projectRepo, blindSpotDetector, aiAnalyzer)
  registerReflectionHandlers(memRepo, twinRepo)

  // ── Twin Talk (Gemini) — key stored in OS-level encrypted safeStorage ───────
  const geminiService = new GeminiService()
  const initialKey = loadGeminiKey(userData)
  if (initialKey) geminiService.configure(initialKey)
  registerTwinTalkHandlers(geminiService)

  ipcMain.handle('gemini:set-key', (_, apiKey: string) => {
    const trimmed = (apiKey ?? '').trim()
    if (!trimmed) return { success: false, active: false }
    const saved = saveGeminiKey(userData, trimmed)
    geminiService.configure(trimmed)
    return { success: saved, active: geminiService.isConfigured() }
  })

  ipcMain.handle('gemini:has-key', () => {
    return { active: geminiService.isConfigured() }
  })

  ipcMain.handle('gemini:clear-key', () => {
    clearGeminiKey(userData)
    geminiService.reset()
    return { success: true }
  })

  // ── NVIDIA key management (safeStorage — key NEVER returns to renderer) ──
  // Renderer can SET or CLEAR the key, and ask if one EXISTS.
  // The actual key value is never sent back — only a boolean status.
  ipcMain.handle('nvidia:set-key', (_, apiKey: string) => {
    const trimmed = (apiKey ?? '').trim()
    if (!trimmed) {
      clearApiKey(userData)
      aiAnalyzer.reset()
      twinAgent.setNvidiaConfig({ apiKey: '', enabled: false })
      reflectionService.setNvidiaConfig('') // Clear reflection service key
      return { success: true, active: false }
    }
    const saved = saveApiKey(userData, trimmed)
    // Always configure in-memory regardless of whether disk save succeeded
    aiAnalyzer.configure(trimmed)
    twinAgent.setNvidiaConfig({ apiKey: trimmed, enabled: true })
    reflectionService.setNvidiaConfig(trimmed) // Configure reflection service with NVIDIA key
    return { success: saved || aiAnalyzer.isConfigured(), active: aiAnalyzer.isConfigured() }
  })

  ipcMain.handle('nvidia:has-key', () => ({
    active: aiAnalyzer.isConfigured(),
    encrypted: existsSync(nvKeyPath(userData))
  }))

  ipcMain.handle('nvidia:clear-key', () => {
    clearApiKey(userData)
    aiAnalyzer.reset()
    twinAgent.setNvidiaConfig({ apiKey: '', enabled: false })
    reflectionService.setNvidiaConfig('') // Clear reflection service key
    return { success: true }
  })

  // Legacy channel — kept so any in-flight calls from renderer don't crash
  ipcMain.handle(INFERENCE_CONFIGURE_NVIDIA, (_, config: { apiKey: string; enabled: boolean }) => {
    if (config.apiKey) {
      saveApiKey(userData, config.apiKey)
      aiAnalyzer.configure(config.apiKey)
      twinAgent.setNvidiaConfig(config)
      reflectionService.setNvidiaConfig(config.apiKey)
    } else {
      clearApiKey(userData)
      aiAnalyzer.reset()
      twinAgent.setNvidiaConfig({ apiKey: '', enabled: false })
      reflectionService.setNvidiaConfig('') // Clear reflection service key
    }
    return true
  })

  // ── License file handlers (userData — survives localStorage clears) ──────
  const licenseFilePath = join(app.getPath('userData'), 'twinmind-license.json')

  ipcMain.handle('license:read', () => {
    try {
      if (!existsSync(licenseFilePath)) return null
      return JSON.parse(readFileSync(licenseFilePath, 'utf-8'))
    } catch { return null }
  })

  ipcMain.handle('license:write', (_, data: unknown) => {
    try {
      writeFileSync(licenseFilePath, JSON.stringify(data, null, 2), 'utf-8')
      return true
    } catch { return false }
  })

  // ── Window control handlers ──────────────────────────────────────────────
  // Use the stored mainWindow ref — getFocusedWindow() returns null on
  // frameless windows when the button click briefly shifts OS focus.
  ipcMain.handle('window:minimize',    () => mainWindow?.minimize())
  ipcMain.handle('window:maximize',    () => {
    if (!mainWindow) return
    mainWindow.isMaximized() ? mainWindow.unmaximize() : mainWindow.maximize()
  })
  ipcMain.handle('window:close',       () => mainWindow?.close())
  ipcMain.handle('window:isMaximized', () => mainWindow?.isMaximized() ?? false)

  // ── On-startup sync pull (runs after DB is warm, non-blocking) ──────────────
  if (syncService.isReady) {
    syncService.pullMemories().then(rows => {
      let imported = 0
      for (const row of rows) {
        try { memRepo.importFromSync(row); imported++ } catch { /* skip */ }
      }
      if (imported > 0) persistNow()
      if (imported > 0) inferenceEngine.scheduleRecompute()
    }).catch(() => { /* non-fatal */ })

    syncService.pullProjects().then(rows => {
      let imported = 0
      for (const row of rows) {
        try { projectRepo.importFromSync(row); imported++ } catch { /* skip */ }
      }
      if (imported > 0) persistNow()
    }).catch(() => { /* non-fatal */ })
  }

  // Warm the inference engine with any existing data
  inferenceEngine.recompute().then(() => {
    // After embedder is ready, enqueue all memories that still lack embeddings
    const unindexed = memRepo.findAll().filter(m => !m.embedding || m.embedding.length === 0)
    if (unindexed.length > 0) backgroundIndexer.enqueueMany(unindexed.map(m => m.id))
  }).catch(console.error)

  mainWindow = createWindow()
  mainWindow.on('closed', () => { mainWindow = null })

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      mainWindow = createWindow()
      mainWindow.on('closed', () => { mainWindow = null })
    }
  })
})

app.on('window-all-closed', () => {
  closeDb()
  if (process.platform !== 'darwin') app.quit()
})
