import { app, BrowserWindow, ipcMain, shell } from 'electron'
import { join } from 'path'
import { readFileSync, writeFileSync, existsSync } from 'fs'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'

import { initDb, closeDb } from '../backend/database/connection'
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
    shell.openExternal(url)
    return { action: 'deny' }
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    win.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    win.loadFile(join(__dirname, '../renderer/index.html'))
  }

  return win
}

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

  const inferenceEngine = new InferenceEngine(memRepo, twinRepo, projectRepo)
  const blindSpotDetector = new BlindSpotDetector()
  const timelineService = new TimelineService(timelineRepo)
  const twinAgent = new TwinAgent(inferenceEngine.embeddingService)
  const backgroundIndexer = new BackgroundIndexer(memRepo, inferenceEngine.embeddingService)
  const graphBuilder = new GraphBuilder(db)

  registerMemoryHandlers(memRepo, inferenceEngine, backgroundIndexer)
  registerTwinHandlers(twinRepo, memRepo, inferenceEngine)
  registerInferenceHandlers(twinRepo, memRepo, projectRepo, twinAgent, blindSpotDetector)
  registerProjectHandlers(projectRepo, timelineRepo, timelineService, db, memRepo, graphBuilder)
  registerBlindspotHandlers(db)
  registerGoalHandlers(memRepo)
  registerDigestHandlers(db, memRepo, projectRepo, blindSpotDetector)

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
