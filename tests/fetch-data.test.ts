import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, readdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { runSources } from '../scripts/fetch-data.ts'
import sources from '../scripts/fetchers/index.ts'
import { cleanGeneratedData } from '../scripts/clean-data.ts'
import upperAirWind from '../scripts/fetchers/upper-air-wind.fetcher.ts'
import transparencySource from '../scripts/fetchers/transparency.fetcher.ts'
import { formatRaw as formatTransparencyRaw } from '../src/formatters/transparency.formatter.ts'
import { requireDefined } from './helpers/required.ts'
import {
  formatRaw as formatUpperAirRaw,
  formatVectorShearRaw,
  calcVectorWindShear,
  metersPerSecondToMph,
} from '../src/formatters/upper-air-wind.formatter.ts'

const fixedNow = (): Date => new Date('2026-01-01T00:00:00Z')

async function tempDir(): Promise<string> {
  return mkdtemp(path.join(tmpdir(), 'space-index-'))
}

async function readJson<T = Record<string, unknown>>(file: string): Promise<T> {
  return JSON.parse(await readFile(file, 'utf8')) as T
}

test('every source has a unique name, title and fetch function', () => {
  const names = sources.map((s) => s.name)
  assert.equal(new Set(names).size, names.length)
  for (const s of sources) {
    assert.match(s.name, /^[a-z0-9-]+$/)
    assert.equal(typeof s.title, 'string')
    assert.equal(typeof s.fetch, 'function')
  }
})

test('writes fetched data to <name>.json', async () => {
  const outDir = await tempDir()
  const results = await runSources(
    [{ name: 'demo', title: 'Demo', fetch: async () => ({ value: 42 }) }],
    { outDir, now: fixedNow },
  )
  assert.deepEqual(results, [{ name: 'demo', ok: true }])
  const json = await readJson<{ updatedAt: string | null; error: string | null; data: { value: number } }>(
    path.join(outDir, 'demo.json'),
  )
  assert.equal(json.updatedAt, '2026-01-01T00:00:00.000Z')
  assert.equal(json.error, null)
  assert.deepEqual(json.data, { value: 42 })
})

test('writes raw data and formatted data for a split source', async () => {
  const outDir = await tempDir()
  const [result] = await runSources(
    [{
      name: 'demo',
      title: 'Demo',
      fetchRaw: async () => ({ value: 21 }),
      formatRaw: (raw: { value: number }, context) => ({
        value: raw.value * 2,
        fetchedAt: (context?.now ?? new Date()).toISOString(),
      }),
      fetch: async () => ({ value: 42, fetchedAt: fixedNow().toISOString() }),
    }],
    { outDir, now: fixedNow },
  )
  assert.deepEqual(result, { name: 'demo', ok: true })
  assert.deepEqual(await readJson(path.join(outDir, 'demo.json')), {
    name: 'demo',
    title: 'Demo',
    attribution: null,
    updatedAt: '2026-01-01T00:00:00.000Z',
    error: null,
    data: { value: 42, fetchedAt: '2026-01-01T00:00:00.000Z' },
  })
  assert.deepEqual(await readJson(path.join(outDir, 'raw', 'demo.json')), { value: 21 })
})

test('keeps previous data when a source fails', async () => {
  const outDir = await tempDir()
  const previous = { name: 'demo', title: 'Demo', updatedAt: 'x', error: null, data: { value: 1 } }
  await writeFile(path.join(outDir, 'demo.json'), JSON.stringify(previous))
  const [maybeResult] = await runSources(
    [{ name: 'demo', title: 'Demo', fetch: async () => { throw new Error('boom') } }],
    { outDir, now: fixedNow },
  )
  const result = requireDefined(maybeResult)
  assert.equal(result.ok, false)
  assert.equal(result.keptPrevious, true)
  assert.deepEqual(await readJson(path.join(outDir, 'demo.json')), previous)
})

test('continues fetching after one source fails', async () => {
  const outDir = await tempDir()
  const results = await runSources(
    [
      { name: 'broken', title: 'Broken', fetch: async () => { throw new Error('broken source') } },
      { name: 'healthy', title: 'Healthy', fetch: async () => ({ value: 7 }) },
    ],
    { outDir, now: fixedNow },
  )

  assert.deepEqual(results, [
    { name: 'broken', ok: false, error: 'broken source', keptPrevious: false },
    { name: 'healthy', ok: true },
  ])
  assert.equal((await readJson<{ data: unknown }>(path.join(outDir, 'broken.json'))).data, null)
  assert.equal((await readJson<{ data: { value: number } }>(path.join(outDir, 'healthy.json'))).data.value, 7)
})

test('writes a placeholder when a source fails with no previous data', async () => {
  const outDir = await tempDir()
  const [maybeResult] = await runSources(
    [{ name: 'demo', title: 'Demo', fetch: async () => { throw new Error('boom') } }],
    { outDir, now: fixedNow },
  )
  const result = requireDefined(maybeResult)
  assert.equal(result.keptPrevious, false)
  const json = await readJson<{ data: unknown; updatedAt: string | null; error: string | null }>(
    path.join(outDir, 'demo.json'),
  )
  assert.equal(json.data, null)
  assert.equal(json.updatedAt, null)
  assert.equal(json.error, 'boom')
})

test('upper-air fetcher limits its forecast window to 72 hours', async () => {
  const originalFetch = globalThis.fetch
  let requestedUrl = ''
  globalThis.fetch = (async (url: string | URL | Request) => {
    requestedUrl = String(url)
    return {
      ok: true,
      status: 200,
      statusText: 'OK',
      json: async () => ({
        hourly: {
          time: [],
          wind_speed_250hPa: [],
          wind_speed_300hPa: [],
          wind_speed_500hPa: [],
          wind_direction_250hPa: [],
          wind_direction_500hPa: [],
        },
      }),
    }
  }) as typeof globalThis.fetch

  try {
    await upperAirWind.fetchRaw?.()
  } finally {
    globalThis.fetch = originalFetch
  }

  const parsed = new URL(requestedUrl)
  assert.equal(parsed.searchParams.get('past_hours'), '24')
  assert.equal(parsed.searchParams.get('forecast_hours'), '72')
})

test('fetcher modules use the .fetcher naming convention', async () => {
  const fetcherDir = new URL('../scripts/fetchers/', import.meta.url)
  const files = await readdir(fetcherDir)
  for (const file of files) {
    assert.doesNotMatch(file, /\.js$/, `${file} must be migrated to TypeScript`)
    if (file === 'index.ts' || !file.endsWith('.ts')) continue
    assert.match(file, /\.fetcher\.ts$/, `${file} must use the .fetcher.ts suffix`)
  }
})

test('cleanGeneratedData removes renamed stale payloads and raw payloads', async () => {
  const outDir = await tempDir()
  await mkdir(path.join(outDir, 'raw'), { recursive: true })
  await writeFile(path.join(outDir, 'old-source.json'), '{}')
  await writeFile(path.join(outDir, 'current.json'), '{}')
  await writeFile(path.join(outDir, 'raw', 'old-source.json'), '{}')

  const removed = await cleanGeneratedData({
    dataDir: outDir,
    sources: [{ name: 'current' }],
  })

  assert.deepEqual(removed.sort(), ['old-source.json', 'raw/old-source.json'].sort())
  await assert.rejects(readFile(path.join(outDir, 'old-source.json')))
  await assert.rejects(readFile(path.join(outDir, 'raw', 'old-source.json')))
  assert.equal((await readJson(path.join(outDir, 'current.json'))).constructor, Object)
})

test('shared raw payloads expose separate datasets for derived panels', () => {
  const transparencyRaw = {
    init: '2026010100',
    dataseries: [
      { timepoint: 3, transparency: 4, seeing: 6 },
    ],
  }
  const transparency = formatTransparencyRaw(
    transparencyRaw,
    new Date('2026-01-01T00:00:00Z'),
  )
  assert.equal(transparency.forecast.length, 1)
  assert.equal(transparency.seeingForecast.length, 1)
  assert.equal(requireDefined(transparency.forecast[0]).rating, 4)
  assert.equal(requireDefined(transparency.seeingForecast[0]).rating, 6)

  const upperAirRaw = {
    hourly: {
      time: ['2026-01-01T12:00'],
      wind_speed_250hPa: [ 20 ],
      wind_speed_300hPa: [ 18 ],
      wind_speed_500hPa: [ 10 ],
      wind_direction_250hPa: [ 240 ],
      wind_direction_500hPa: [ 220 ],
    },
  }
  const upperAir = formatUpperAirRaw(
    upperAirRaw,
    new Date('2026-01-01T00:00:00Z'),
  )
  assert.equal(upperAir.forecast.length, 1)
  assert.equal(upperAir.shearForecast.length, 1)
  assert.equal(requireDefined(upperAir.forecast[0]).speed, metersPerSecondToMph(20))
  assert.equal(
    requireDefined(upperAir.shearForecast[0]).speed,
    metersPerSecondToMph(calcVectorWindShear(20, 240, 10, 220)),
  )

  const vectorOnly = formatVectorShearRaw(
    upperAirRaw,
    new Date('2026-01-01T00:00:00Z'),
  )
  assert.deepEqual(vectorOnly.forecast, upperAir.shearForecast)
})

test('transparency fetcher preserves both raw payloads and requests aerosols at the same location in UTC', async () => {
  const requestedUrls: URL[] = []
  const sevenTimer = { init: '2026010100', dataseries: [{ timepoint: 0, transparency: 1, seeing: 3 }] }
  const airQuality = { 
    hourly: { 
      time: ['2026-01-01T00:00'], 
      aerosol_optical_depth: [0.2], 
      dust: [2], 
      pm2_5: [3]
    }
  }
  const originalFetch = globalThis.fetch
  globalThis.fetch = (async (url: string | URL | Request) => {
    const parsed = new URL(String(url))
    requestedUrls.push(parsed)
    return {
      ok: true,
      json: async () => parsed.hostname === 'air-quality-api.open-meteo.com' ? airQuality : sevenTimer,
    }
  }) as typeof globalThis.fetch
  try {
    const raw = await transparencySource.fetchRaw?.()
    assert.ok(raw)
    assert.deepEqual(raw.dataseries, sevenTimer.dataseries)
    assert.deepEqual(raw.airQuality, airQuality)
    const airRequest = requestedUrls.find((url) => url.hostname === 'air-quality-api.open-meteo.com')
    const astroRequest = requestedUrls.find((url) => url.hostname === 'www.7timer.info')
    assert.ok(airRequest)
    assert.ok(astroRequest)
    assert.equal(airRequest.searchParams.get('latitude'), astroRequest.searchParams.get('lat'))
    assert.equal(airRequest.searchParams.get('longitude'), astroRequest.searchParams.get('lon'))
    assert.equal(airRequest.searchParams.get('hourly'), 'aerosol_optical_depth,dust,pm2_5')
    assert.equal(airRequest.searchParams.get('timezone'), 'UTC')
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('transparency uses the specified mapping and only penalizes AOD above 0.12', () => {
  const aod = [0, 0.1, 0.12, 0.2, 0.5, null, undefined, -1]
  const baseValues = [0.25, 0.35, 0.45, 0.55, 0.65, 0.775, 0.925, 1.1]
  for (const [index, base] of baseValues.entries()) {
    const currentAod = aod[index]
    const raw = {
      init: '2026010100',
      dataseries: [{ timepoint: 0, transparency: index + 1, seeing: 3 }],
      airQuality: {
        hourly: {
          time: ['2026-01-01T00:00'],
          aerosol_optical_depth: [currentAod ?? null],
          dust: [ 100 ],
          pm2_5: [ 200 ],
        },
      },
    }
    const { forecast, seeingForecast } = formatTransparencyRaw(raw, fixedNow())
    assert.equal(requireDefined(forecast[0]).baseExtinction, base)
    assert.equal(
      requireDefined(forecast[0]).extinction,
      base + ((index === 3 || index === 4) && typeof currentAod === 'number' ? (currentAod - 0.12) * 1.086 : 0),
    )
    assert.equal(requireDefined(forecast[0]).aerosolOpticalDepth, index >= 5 ? null : currentAod)
    assert.equal(requireDefined(forecast[0]).dust, 100)
    assert.equal(requireDefined(forecast[0]).pm25, 200)
    assert.deepEqual(seeingForecast, [{ time: '2026-01-01T00:00:00.000Z', rating: 3 }])
    const legacy = formatTransparencyRaw({ ...raw, airQuality: undefined }, fixedNow())
    assert.equal(requireDefined(legacy.forecast[0]).extinction, base)
    assert.equal(requireDefined(legacy.forecast[0]).aerosolOpticalDepth, null)
  }
})

test('transparency interpolates base extinction hourly before joining exact aerosol timestamps', () => {
  const { forecast } = formatTransparencyRaw({
    init: '2026010100',
    dataseries: [
      { timepoint: 0, transparency: 1 },
      { timepoint: 3, transparency: 4 },
    ],
    airQuality: {
      hourly: {
        time: ['2026-01-01T03:00', '2026-01-01T01:00', '2026-01-01T00:00'],
        aerosol_optical_depth: [0.12, 0.3, 0.1],
        dust: [null, 4, 0],
        pm2_5: [null, 5, 0],
      },
    },
  }, fixedNow())
  assert.equal(forecast.length, 4)
  assert.ok(Math.abs(requireDefined(forecast[1]).baseExtinction - 0.35) < 1e-12)
  assert.ok(Math.abs(requireDefined(forecast[1]).extinction - (0.35 + (0.3 - 0.12) * 1.086)) < 1e-12)
  assert.equal(requireDefined(forecast[1]).dust, 4)
  assert.equal(requireDefined(forecast[1]).pm25, 5)
  assert.equal(requireDefined(forecast[0]).dust, 0)
  assert.equal(requireDefined(forecast[0]).pm25, 0)
  assert.equal(requireDefined(forecast[2]).aerosolOpticalDepth, null)
  assert.equal(requireDefined(forecast[2]).extinction, requireDefined(forecast[2]).baseExtinction)
  assert.equal(requireDefined(forecast[3]).extinction, 0.55)
  assert.equal(requireDefined(forecast[3]).dust, null)
})

test('generated upper-air payload retains vector shear for derived panel', async () => {
  const outDir = await tempDir()
  await runSources(
    [{
      name: 'upper-air-wind',
      title: 'Jet Stream Speed',
      fetchRaw: async () => ({
        location: { lat: 30.3322, lon: -81.6556 },
        hourly: {
          time: ['2026-01-01T12:00'],
          wind_speed_250hPa: [20],
          wind_speed_300hPa: [18],
          wind_speed_500hPa: [10],
          wind_direction_250hPa: [240],
          wind_direction_500hPa: [220],
        },
      }),
      formatRaw: formatUpperAirRaw,
      fetch: async () => null,
    }],
    { outDir, now: fixedNow },
  )

  const generated = await readJson<{
    data: { forecast: unknown[]; shearForecast: Array<{ speed: number }> }
  }>(path.join(outDir, 'upper-air-wind.json'))
  assert.equal(generated.data.forecast.length, 1)
  assert.equal(generated.data.shearForecast.length, 1)
  assert.equal(
    requireDefined(generated.data.shearForecast[0]).speed,
    metersPerSecondToMph(calcVectorWindShear(20, 240, 10, 220)),
  )


  const derivedVectorPanel = formatVectorShearRaw(
    await readJson(path.join(outDir, 'raw', 'upper-air-wind.json')),
    fixedNow(),
  )
  assert.deepEqual(derivedVectorPanel.forecast, generated.data.shearForecast)
})

test('browser formatter modules contain no external fetch calls', async () => {
  const formatterDir = new URL('../src/formatters/', import.meta.url)
  const files = (await readdir(formatterDir)).filter((file) => file.endsWith('.js'))

  for (const file of files) {
    const source = await readFile(new URL(file, formatterDir), 'utf8')
    assert.doesNotMatch(source, /\bfetch(?:Json|Text)?\s*\(/, `${file} must not fetch external data`)
  }
})

test('toUtcIso normalizes offset-less UTC timestamps', async () => {
  const { toUtcIso } = await import('../scripts/lib/time.ts')
  assert.equal(toUtcIso('2026-01-01 00:00:00'), '2026-01-01T00:00:00Z')
  assert.equal(toUtcIso('2026-01-01T18:00'), '2026-01-01T18:00Z')
  assert.equal(toUtcIso('2026-01-01T18:00:00Z'), '2026-01-01T18:00:00Z')
  assert.equal(toUtcIso('2026-01-01T18:00:00+02:00'), '2026-01-01T18:00:00+02:00')
  assert.equal(toUtcIso(null), null)
})

test('configured location helpers preserve defaults, overrides, and observer validation', async () => {
  const { configuredLocation, configuredLocationName, configuredPlanetObserverLocation } =
    await import('../scripts/lib/location.ts')
  const originalLat = process.env.SITE_LAT
  const originalLon = process.env.SITE_LON
  const originalName = process.env.SITE_LOCATION_NAME
  try {
    delete process.env.SITE_LAT
    delete process.env.SITE_LON
    delete process.env.SITE_LOCATION_NAME
    assert.deepEqual(configuredLocation(), { lat: 51.4769, lon: -0.0005 })
    assert.equal(configuredLocationName(), 'Greenwich, UK')

    process.env.SITE_LAT = '40.7128'
    process.env.SITE_LON = '-74.006'
    process.env.SITE_LOCATION_NAME = '"New York"'
    assert.deepEqual(configuredLocation(), { lat: 40.7128, lon: -74.006 })
    assert.deepEqual(configuredPlanetObserverLocation(), { lat: 40.7128, lon: -74.006 })
    assert.equal(configuredLocationName(), 'New York')

    process.env.SITE_LAT = '91'
    assert.throws(configuredPlanetObserverLocation, /SITE_LAT must be a number/)
    process.env.SITE_LAT = '40.7128'
    process.env.SITE_LON = '-181'
    assert.throws(configuredPlanetObserverLocation, /SITE_LON must be a number/)
  } finally {
    if (originalLat === undefined) delete process.env.SITE_LAT
    else process.env.SITE_LAT = originalLat
    if (originalLon === undefined) delete process.env.SITE_LON
    else process.env.SITE_LON = originalLon
    if (originalName === undefined) delete process.env.SITE_LOCATION_NAME
    else process.env.SITE_LOCATION_NAME = originalName
  }
})

test('shared telemetry URL builders preserve API endpoints and location parameters', async () => {
  const {
    OPEN_METEO_FORECAST_ENDPOINT,
    buildOpenMeteoForecastUrl,
    buildOpenMeteoAirQualityUrl,
    buildSevenTimerAstroUrl,
    openMeteoLocationParams,
  } = await import('../src/utils/telemetry-urls.ts')
  const { toUtcDateString } = await import('../scripts/lib/time.ts')

  assert.equal(OPEN_METEO_FORECAST_ENDPOINT, 'https://api.open-meteo.com/v1/forecast')
  assert.equal(
    openMeteoLocationParams({ lat: 51.4769, lon: -0.0005 }),
    'latitude=51.4769&longitude=-0.0005',
  )
  assert.equal(
    buildOpenMeteoForecastUrl({ lat: 1, lon: 2 }, 'hourly=cloud_cover&timezone=UTC'),
    'https://api.open-meteo.com/v1/forecast?latitude=1&longitude=2&hourly=cloud_cover&timezone=UTC',
  )
  assert.equal(
    buildOpenMeteoAirQualityUrl({ lat: 1, lon: 2 }, 'hourly=dust&timezone=UTC'),
    'https://air-quality-api.open-meteo.com/v1/air-quality?latitude=1&longitude=2&hourly=dust&timezone=UTC',
  )
  assert.equal(
    buildSevenTimerAstroUrl({ lat: 1, lon: 2 }),
    'https://www.7timer.info/bin/api.pl?lon=2&lat=1&product=astro&output=json',
  )
  assert.equal(toUtcDateString(new Date('2026-01-01T23:30:00-05:00')), '2026-01-02')
})
