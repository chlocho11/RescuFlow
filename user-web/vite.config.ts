import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { fileURLToPath } from 'node:url'
import { monitoringRefreshPlugin } from '../scripts/jps-refresh-server.mjs'
import { ppsPlugin, configuredPpsExplanation, ppsExplanationStorage } from '../scripts/pps-service.mjs'

export default defineConfig({
  plugins: [react(), monitoringRefreshPlugin(), ppsPlugin({ explain: configuredPpsExplanation(), explanationStorage: ppsExplanationStorage })],
  resolve: { dedupe: ['react', 'react-dom', 'react-router', 'lucide-react'] },
  server: {
    host: '127.0.0.1', port: 5173, strictPort: true,
    fs: {
      allow: [fileURLToPath(new URL('..', import.meta.url))],
      deny: ['**/.env', '**/.env.*', '**/*.{crt,pem}', '**/.git/**', '**/.pps-snapshots/**', '**/.pps-ai-runtime/**'],
    },
    proxy: { '/admin': { target: 'http://127.0.0.1:5174', changeOrigin: true, ws: true } },
  },
  test: {
    include: ['src/**/*.test.{ts,tsx}'],
    environment: 'jsdom',
    pool: 'threads',
    maxWorkers: 1,
    setupFiles: ['./src/test/setup.ts'],
  },
})
