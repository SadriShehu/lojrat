import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))

export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 800 },
  define: { APP_VERSION: JSON.stringify(version) },
})
