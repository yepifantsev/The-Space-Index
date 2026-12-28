import { defineConfig } from 'vitest/config'
import { loadEnv } from 'vite'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'

const packageJson = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as {
  version: string
}
const normalizeLocationName = (value: string | undefined): string =>
  value == null ? 'Greenwich, UK' : String(value).replace(/^["']|["']$/g, '').trim()
const normalizeTimeZone = (value: string | undefined): string =>
  value == null ? 'America/New_York' : String(value).replace(/^["']|["']$/g, '').trim()

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [vue()],
    worker: {
      format: 'es',
    },
    build: {
      rolldownOptions: {
        input: {
          main: fileURLToPath(new URL('./index.html', import.meta.url)),
          moonTilt: fileURLToPath(new URL('./moon-tilt.html', import.meta.url)),
        },
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'astronomy',
                test: /node_modules[\\/]astronomy-engine/,
                priority: 20,
              },
              {
                name: 'vendor',
                test: /node_modules/,
                priority: 10,
              },
            ],
          },
        },
      },
    },
    test: {
      environment: 'jsdom',
      include: ['tests/vue/**/*.spec.ts', 'src/**/*.spec.ts'],
    },
    // GitHub Pages project sites are served from /<repo>/. The deploy workflow sets BASE_PATH.
    base: process.env.BASE_PATH || '/',
    define: {
      __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
      __APP_VERSION__: JSON.stringify(packageJson.version),
      __SITE_LOCATION_NAME__: JSON.stringify(normalizeLocationName(env.SITE_LOCATION_NAME)),
      __SITE_TIME_ZONE__: JSON.stringify(normalizeTimeZone(env.SITE_TIME_ZONE)),
    },
    server: {
      host: true,
      port: 5173,
      watch: {
        usePolling: true,
        interval: 300,
      },
    },
  }
})
