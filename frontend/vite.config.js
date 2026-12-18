import { defineConfig, createLogger } from 'vite'
import react from '@vitejs/plugin-react'

const logger = createLogger()
const originalWarn = logger.warn

logger.warn = (msg, options) => {
  if (
    msg.includes('`esbuild` option was specified') ||
    msg.includes('`optimizeDeps.esbuildOptions`') ||
    msg.includes('optimizeDeps.rolldownOptions')
  ) {
    return
  }
  originalWarn(msg, options)
}

export default defineConfig({
  customLogger: logger,
  plugins: [react()],
  define: {
    global: 'globalThis'
  },
  build: {
    rolldownOptions: {
      checks: {
        pluginTimings: false
      }
    }
  },
  server: {
    host: true,
    port: 3000,
    strictPort: true
  }
})
