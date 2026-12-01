import { defineConfig } from 'vite'

// VITE_API_BASE = the server's https address for phone builds. Empty in development: the dev server forwards /v1 to
// API_PROXY (default: a local server on :8099; set it to the live https server to preview with real emails and accounts).
if (process.env.VITE_API_BASE === undefined) process.env.VITE_API_BASE = ''
const hosts = ['localhost', '127.0.0.1', ...(process.env.PREVIEW_HOSTS ? process.env.PREVIEW_HOSTS.split(',') : [])]

export default defineConfig({
  server: { allowedHosts: hosts, proxy: { '/v1': { target: process.env.API_PROXY || 'http://127.0.0.1:8099', changeOrigin: true } } },
  build: { sourcemap: false, chunkSizeWarningLimit: 900 },
})
