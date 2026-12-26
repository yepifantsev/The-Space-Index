import {
  buildOpenMeteoAirQualityUrl,
  buildOpenMeteoForecastUrl,
  buildSevenTimerAstroUrl,
} from '../../src/utils/telemetry-urls.ts'

interface Env {
  ALLOWED_ORIGIN: string
}

interface LocalCacheEntry {
  response: Response
  expiresAt: number
}

interface WorkerCacheStorage extends CacheStorage {
  default: Cache
}

const localCache = new Map<string, LocalCacheEntry>()
const CACHE_CONTROL = 'public, max-age=3600, stale-while-revalidate=1800, stale-if-error=86400'
const CACHE_MAX_AGE_MS = 60 * 60 * 1000

function snapCoord(raw: string | null, min: number, max: number): string | null {
  if (raw === null || raw.trim() === '') return null
  const value = Number(raw)
  if (!Number.isFinite(value) || value < min || value > max) return null
  return (Math.round(value * 10) / 10).toFixed(1)
}

function corsHeaders(origin: string | null, allowedOrigin: string): Record<string, string> {
  const headers: Record<string, string> = {
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    Vary: 'Origin',
  }
  const isLocalOrigin = origin !== null && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)
  if (origin === allowedOrigin || isLocalOrigin) {
    headers['Access-Control-Allow-Origin'] = origin
  }
  return headers
}

function jsonResponse(
  body: unknown,
  status: number,
  headers: Record<string, string>,
): Response {
  const responseHeaders = new Headers(headers)
  responseHeaders.set('Content-Type', 'application/json')
  return new Response(JSON.stringify(body), {
    status,
    headers: responseHeaders,
  })
}

function cacheKeyFor(requestUrl: URL, pathname: string, lat: string, lon: string): Request {
  const keyUrl = new URL(requestUrl)
  keyUrl.pathname = pathname
  keyUrl.search = `?lat=${lat}&lon=${lon}`
  return new Request(keyUrl.toString(), { method: 'GET' })
}

function workerCache(): Cache | undefined {
  if (typeof caches === 'undefined') return undefined
  return (globalThis.caches as WorkerCacheStorage).default
}

async function readCached(key: Request): Promise<Response | undefined> {
  const cache = workerCache()
  if (cache) {
    return (await cache.match(key)) ?? undefined
  }
  const entry = localCache.get(key.url)
  if (!entry) return undefined
  if (entry.expiresAt <= Date.now()) {
    localCache.delete(key.url)
    return undefined
  }
  return entry.response.clone()
}

async function writeCached(key: Request, response: Response): Promise<void> {
  const cache = workerCache()
  if (cache) {
    await cache.put(key, response.clone())
    return
  }
  localCache.set(key.url, {
    response: response.clone(),
    expiresAt: Date.now() + CACHE_MAX_AGE_MS,
  })
}

async function fetchUpstreamJson(url: string): Promise<unknown> {
  const response = await fetch(url)
  if (!response.ok) {
    throw new Error(`Upstream request failed with HTTP ${response.status}: ${url}`)
  }
  return await response.json()
}

async function buildHourlyPayload(lat: number, lon: number): Promise<unknown> {
  const location = { lat, lon }
  const url = buildOpenMeteoForecastUrl(
    location,
    'hourly=cloud_cover,cloud_cover_high,cloud_cover_mid,cloud_cover_low,visibility,is_day,temperature_2m,dew_point_2m,wind_speed_10m,wind_speed_250hPa,wind_speed_300hPa,wind_speed_500hPa,wind_direction_250hPa,wind_direction_500hPa' +
      '&wind_speed_unit=mph&timezone=UTC&past_hours=24&forecast_hours=72',
  )
  return {
    location,
    hourly: await fetchUpstreamJson(url),
  }
}

async function buildThreeHourPayload(lat: number, lon: number): Promise<unknown> {
  const location = { lat, lon }
  const [sevenTimer, airQuality] = await Promise.all([
    fetchUpstreamJson(buildSevenTimerAstroUrl(location)),
    fetchUpstreamJson(
      buildOpenMeteoAirQualityUrl(
        location,
        'hourly=aerosol_optical_depth,dust,pm2_5&timezone=UTC&past_days=1&forecast_days=5',
      ),
    ),
  ])
  return { location, sevenTimer, airQuality }
}

async function handleRequest(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url)
  const headers = corsHeaders(request.headers.get('Origin'), env.ALLOWED_ORIGIN)

  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers })
  }
  if (request.method !== 'GET') {
    return jsonResponse({ error: 'Method not allowed' }, 405, headers)
  }
  if (url.pathname !== '/api/hourly' && url.pathname !== '/api/three-hour') {
    return jsonResponse({ error: 'Unknown endpoint' }, 404, headers)
  }

  const lat = snapCoord(url.searchParams.get('lat'), -90, 90)
  const lon = snapCoord(url.searchParams.get('lon'), -180, 180)
  if (lat === null || lon === null) {
    return jsonResponse({ error: 'Invalid lat/lon coordinates' }, 400, headers)
  }

  const key = cacheKeyFor(url, url.pathname, lat, lon)
  try {
    const cached = await readCached(key)
    if (cached) {
      const responseHeaders = new Headers(cached.headers)
      for (const [name, value] of Object.entries(headers)) responseHeaders.set(name, value)
      responseHeaders.set('X-Cache-Status', 'HIT')
      return new Response(cached.body, { status: cached.status, headers: responseHeaders })
    }

    const payload = url.pathname === '/api/hourly'
      ? await buildHourlyPayload(Number(lat), Number(lon))
      : await buildThreeHourPayload(Number(lat), Number(lon))
    const cacheHeaders = new Headers({
      'Cache-Control': CACHE_CONTROL,
      'Content-Type': 'application/json',
      'X-Grid-Cell': `${lat},${lon}`,
    })
    const response = jsonResponse(payload, 200, Object.fromEntries(cacheHeaders.entries()))
    await writeCached(key, response)
    for (const [name, value] of Object.entries(headers)) cacheHeaders.set(name, value)
    cacheHeaders.set('X-Cache-Status', 'MISS')
    return new Response(response.body, { status: response.status, headers: cacheHeaders })
  } catch (error) {
    console.error('Telemetry Worker request failed:', error)
    return jsonResponse({ error: 'Upstream telemetry request failed' }, 502, headers)
  }
}

export default {
  fetch: handleRequest,
}
