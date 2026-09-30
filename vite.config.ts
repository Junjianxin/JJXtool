import { defineConfig } from 'vite'
import { readFileSync } from 'fs'
import { resolve } from 'path'

const host = process.env.TAURI_DEV_HOST
const pkg = JSON.parse(readFileSync(resolve(__dirname, 'package.json'), 'utf8')) as { version: string }

export default defineConfig({
  clearScreen: false,
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  envPrefix: ['VITE_', 'TAURI_'],
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
  server: {
    port: 5173,
    strictPort: true,
    host: host || false,
    open: !process.env.TAURI_ENV_PLATFORM,
    hmr: host
      ? {
          protocol: 'ws',
          host,
          port: 1421,
        }
      : undefined,
    watch: {
      ignored: ['**/src-tauri/**'],
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
    target: process.env.TAURI_ENV_PLATFORM ? ['es2021', 'chrome105', 'safari13'] : undefined,
  },
})
