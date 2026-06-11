import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// For GitHub Pages: set to '/<repo-name>/'
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/zhuyin-trainer/' : '/',
  plugins: [react()],
}))
