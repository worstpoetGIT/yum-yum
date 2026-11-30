import { defineConfig } from 'vite'

// VITE_API_BASE = the server's https address for phone builds. Empty in development: the dev server forwards /v1 to a local server.
if (process.env.VITE_API_BASE === undefined) process.env.VITE_API_BASE = ''
const hosts = ['localhost', '127.0.0.1', ...(process.env.PREVIEW_HOSTS ? process.env.PREVIEW_HOSTS.split(',') : [])]

export default defineConfig({
  server: { allowedHosts: hosts, proxy: { '/v1': 'http://127.0.0.1:8099' } },
  build: { sourcemap: false, chunkSizeWarningLimit: 900 },
})
