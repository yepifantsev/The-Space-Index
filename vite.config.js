import { defineConfig } from 'vite'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'

const packageJson = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))
const normalizeLocationName = (value) =>
  value == null ? 'Greenwich, UK' : String(value).replace(/^["']|["']$/g, '').trim()
const normalizeTimeZone = (value) =>
  value == null ? 'America/New_York' : String(value).replace(/^["']|["']$/g, '').trim()

export default defineConfig({
  plugins: [vue()],
  build: {
    rolldownOptions: {
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        moonTilt: fileURLToPath(new URL('./moon-tilt.html', import.meta.url)),
      },
    },
  },
  test: {
    environment: 'jsdom',
    include: ['tests/vue/**/*.spec.js', 'src/**/*.spec.js'],
  },
  // GitHub Pages project sites are served from /<repo>/. The deploy workflow sets BASE_PATH.
  base: process.env.BASE_PATH || '/',
  define: {
    __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
    __APP_VERSION__: JSON.stringify(packageJson.version),
    __SITE_LOCATION_NAME__: JSON.stringify(normalizeLocationName(process.env.SITE_LOCATION_NAME)),
    __SITE_TIME_ZONE__: JSON.stringify(normalizeTimeZone(process.env.SITE_TIME_ZONE)),
  },
  server: {
    host: true,
    port: 5173,
    watch: {
      usePolling: true,
      interval: 300,
    },
  },
})
