import { defineConfig } from 'vite'
export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    assetsInlineLimit: 12000000,
    chunkSizeWarningLimit: 8500,
    modulePreload: false,
  },
  server: { host: '127.0.0.1', port: 5173 },
})
