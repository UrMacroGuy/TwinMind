/**
 * Standalone web / Vercel build config.
 * Run: npm run build:web
 * Output goes to dist-web/ which Vercel serves as a static SPA.
 */
import { resolve } from 'path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { copyFileSync, mkdirSync } from 'fs'

export default defineConfig({
  root: resolve(__dirname, 'src/renderer'),
  base: '/',
  // Read .env / .env.local from project root (not the renderer sub-root)
  envDir: resolve(__dirname),
  build: {
    outDir: resolve(__dirname, 'dist-web'),
    emptyOutDir: true,
    rollupOptions: {
      input: resolve(__dirname, 'src/renderer/index.html'),
    },
    // Increase chunk warning limit (sql.js is large)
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
    // Copy sql-wasm.wasm to output so sql.js can load it at runtime
    {
      name: 'copy-sql-wasm',
      closeBundle() {
        const src  = resolve(__dirname, 'node_modules/sql.js/dist/sql-wasm.wasm')
        const dest = resolve(__dirname, 'dist-web/sql-wasm.wasm')
        try {
          mkdirSync(resolve(__dirname, 'dist-web'), { recursive: true })
          copyFileSync(src, dest)
          console.log('✓ Copied sql-wasm.wasm to dist-web/')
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
    // Prevent electron-specific code from breaking in web context
    'process.versions.electron': 'undefined',
  },
  server: {
    port: 5174,
    // Required: serve sql-wasm.wasm with correct MIME type for WASM
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'require-corp',
    }
  }
})
