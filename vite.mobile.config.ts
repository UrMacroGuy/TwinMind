/**
 * Mobile / Capacitor build config.
 * Run: npm run build:mobile
 * Output: dist-mobile/ — synced into the Android project by Capacitor.
 *
 * Key differences from vite.web.config.ts:
 *  - No COOP/COEP headers (they break Capacitor's WebView)
 *  - androidScheme=https means assets are served from https://localhost/
 *    so absolute paths like /sql-wasm.wasm resolve correctly
 */
import { resolve } from 'path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { copyFileSync, mkdirSync } from 'fs'

export default defineConfig({
  root: resolve(__dirname, 'src/renderer'),
  base: '/',
  build: {
    outDir: resolve(__dirname, 'dist-mobile'),
    emptyOutDir: true,
    rollupOptions: {
      input: resolve(__dirname, 'src/renderer/index.html'),
    },
    chunkSizeWarningLimit: 8000,
  },
  resolve: {
    alias: {
      '@renderer':   resolve(__dirname, 'src/renderer/src'),
      '@shared':     resolve(__dirname, 'src/shared'),
      '@backend':    resolve(__dirname, 'src/backend'),
      '@components': resolve(__dirname, 'src/renderer/src/components'),
      '@pages':      resolve(__dirname, 'src/renderer/src/pages'),
      '@hooks':      resolve(__dirname, 'src/renderer/src/hooks'),
      '@store':      resolve(__dirname, 'src/renderer/src/store'),
    }
  },
  plugins: [
    react(),
    {
      name: 'copy-sql-wasm',
      closeBundle() {
        const src  = resolve(__dirname, 'node_modules/sql.js/dist/sql-wasm.wasm')
        const dest = resolve(__dirname, 'dist-mobile/sql-wasm.wasm')
        try {
          mkdirSync(resolve(__dirname, 'dist-mobile'), { recursive: true })
          copyFileSync(src, dest)
          console.log('✓ Copied sql-wasm.wasm to dist-mobile/')
        } catch (e) {
          console.warn('Could not copy sql-wasm.wasm:', e)
        }
      }
    }
  ],
  optimizeDeps: {
    exclude: ['sql.js']
  },
  define: {
    'process.versions.electron': 'undefined',
  },
  // No server headers — Capacitor handles its own WASM serving
})
