import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    open: true,
    historyApiFallback: true   // serve index.html for all routes on refresh
  },
  build: {
    outDir: 'dist',
    sourcemap: false
  }
})
