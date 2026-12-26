import { test } from 'node:test'
import assert from 'node:assert/strict'
import worker from '../worker/src/index.ts'

interface TestEnv {
  ALLOWED_ORIGIN: string
}

const env: TestEnv = { ALLOWED_ORIGIN: 'https://yepifantsev.github.io' }

test('Worker snaps coordinates and caches responses by the canonical grid cell', async () => {
  const requests: string[] = []
  const originalFetch = globalThis.fetch
  globalThis.fetch = (async (input: string | URL | Request) => {
    requests.push(String(input))
    return Response.json({ hourly: { time: [] } })
  }) as typeof globalThis.fetch

  try {
    const request = (lat: string, lon: string) =>
      new Request(`https://edge.example/api/hourly?lat=${lat}&lon=${lon}`, {
        headers: { Origin: 'http://localhost:5173' },
      })
    const first = await worker.fetch(request('30.12', '-81.58'), env)
    const second = await worker.fetch(request('30.14', '-81.61'), env)

    assert.equal(first.status, 200)
    assert.equal(first.headers.get('X-Grid-Cell'), '30.1,-81.6')
    assert.equal(first.headers.get('X-Cache-Status'), 'MISS')
    assert.equal(second.headers.get('X-Grid-Cell'), '30.1,-81.6')
    assert.equal(second.headers.get('X-Cache-Status'), 'HIT')
    assert.equal(first.headers.get('Content-Type'), 'application/json')
    assert.equal(second.headers.get('Cache-Control'),
      'public, max-age=3600, stale-while-revalidate=1800, stale-if-error=86400')
    assert.equal(first.headers.get('Access-Control-Allow-Origin'), 'http://localhost:5173')
    assert.equal(requests.length, 1)
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('Worker combines 7Timer and Open-Meteo air-quality data for the three-hour route', async () => {
  const requests: string[] = []
  const originalFetch = globalThis.fetch
  globalThis.fetch = (async (input: string | URL | Request) => {
    const url = new URL(String(input))
    requests.push(url.toString())
    return Response.json({ source: url.hostname })
  }) as typeof globalThis.fetch

  try {
    const response = await worker.fetch(
      new Request('https://edge.example/api/three-hour?lat=25.84&lon=-80.24'),
      env,
    )
    const body: unknown = await response.json()
    assert.equal(response.status, 200)
    assert.equal(response.headers.get('X-Grid-Cell'), '25.8,-80.2')
    assert.equal(requests.length, 2)
    assert.ok(requests.some((url) => url.includes('www.7timer.info/bin/api.pl')))
    assert.ok(requests.some((url) => url.includes('air-quality-api.open-meteo.com/v1/air-quality')))
    assert.deepEqual(body, {
      location: { lat: 25.8, lon: -80.2 },
      sevenTimer: { source: 'www.7timer.info' },
      airQuality: { source: 'air-quality-api.open-meteo.com' },
    })
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('Worker rejects invalid coordinates and unknown routes without contacting upstreams', async () => {
  const originalFetch = globalThis.fetch
  let upstreamRequested = false
  globalThis.fetch = (async () => {
    upstreamRequested = true
    return Response.json({})
  }) as typeof globalThis.fetch

  try {
    const invalid = await worker.fetch(
      new Request('https://edge.example/api/hourly?lat=&lon=0'),
      env,
    )
    const unknown = await worker.fetch(
      new Request('https://edge.example/api/unknown?lat=0&lon=0'),
      env,
    )
    assert.equal(invalid.status, 400)
    assert.equal(unknown.status, 404)
    assert.equal(upstreamRequested, false)
  } finally {
    globalThis.fetch = originalFetch
  }
})
