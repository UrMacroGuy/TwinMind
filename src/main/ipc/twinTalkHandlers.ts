import { ipcMain, dialog, BrowserWindow } from 'electron'
import { readFileSync } from 'fs'
import { extname, basename } from 'path'
import type { GeminiService, ChatHistoryItem, FileAttachment } from '../../backend/services/GeminiService'

const SUPPORTED_EXTENSIONS: Record<string, string> = {
  '.pdf':  'application/pdf',
  '.png':  'image/png',
  '.jpg':  'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif':  'image/gif',
  '.txt':  'text/plain',
}

function friendlyGeminiError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err)

  if (raw.includes('429') || raw.toLowerCase().includes('quota')) {
    return 'Rate limit or quota exceeded. Your free Gemini API key has hit its limit — wait a minute and try again, or visit Google AI Studio to check usage.'
  }
  if (raw.includes('401') || raw.includes('403') || raw.toLowerCase().includes('api key not valid')) {
    return 'Invalid Gemini API key. Click the key icon at the top to update it.'
  }
  if (raw.toLowerCase().includes('not configured')) {
    return 'No Gemini API key set. Click the key icon at the top to add one.'
  }
  if (raw.toLowerCase().includes('fetch') || raw.toLowerCase().includes('network') || raw.toLowerCase().includes('enotfound')) {
    return 'Network error — check your internet connection and try again.'
  }
  // Strip the IPC wrapper prefix Electron adds
  return raw.replace(/^Error invoking remote method '[^']+': /, '').replace(/^Error: /, '')
}

export function registerTwinTalkHandlers(geminiService: GeminiService): void {
  ipcMain.handle(
    'twintalk:chat',
    async (_event, message: string, history: ChatHistoryItem[], file?: FileAttachment) => {
      try {
        return await geminiService.chat(message, history, file)
      } catch (err) {
        throw new Error(friendlyGeminiError(err))
      }
    }
  )

  ipcMain.handle('twintalk:open-file', async (event) => {
    const win = BrowserWindow.fromWebContents(event.sender)
    const dialogOpts = {
      title: 'Attach file for analysis',
      filters: [
        { name: 'Supported files', extensions: ['pdf', 'png', 'jpg', 'jpeg', 'webp', 'gif', 'txt'] },
        { name: 'All files', extensions: ['*'] },
      ],
      properties: ['openFile'] as const,
    }
    const result = await (win ? dialog.showOpenDialog(win, dialogOpts) : dialog.showOpenDialog(dialogOpts))

    if (result.canceled || result.filePaths.length === 0) return null

    const filePath = result.filePaths[0]
    const ext = extname(filePath).toLowerCase()
    const mimeType = SUPPORTED_EXTENSIONS[ext] ?? 'text/plain'
    const name = basename(filePath)

    // Guard against huge files — Gemini's API limit is ~20 MB for inline data.
    // Reading a large file into memory + base64-encoding it (+33%) + IPC overhead
    // would either hang the app or silently drop the IPC message.
    const MAX_BYTES = 20 * 1024 * 1024 // 20 MB
    const { statSync } = await import('fs')
    const { size } = statSync(filePath)
    if (size > MAX_BYTES) {
      throw new Error(`File too large (${(size / 1024 / 1024).toFixed(1)} MB). Maximum allowed is 20 MB.`)
    }

    const buffer = readFileSync(filePath)
    return { name, mimeType, base64: buffer.toString('base64') } satisfies FileAttachment
  })
}
