import { test } from 'node:test'
import assert from 'node:assert/strict'
import sources from '../scripts/fetchers/index.ts'
import type { FormattedMoonLiveData } from '../src/formatters/moon-live.formatter.ts'

type MockMode = 'good' | 'bad' | 'none'

function isFormattedMoonLiveData(value: unknown): value is FormattedMoonLiveData {
  if (typeof value !== 'object' || value === null || !('moon' in value)) return false
  const moon = value.moon
  return typeof moon === 'object' &&
    moon !== null &&
    'name' in moon &&
    typeof moon.name === 'string' &&
    'illumination' in moon &&
    typeof moon.illumination === 'number' &&
    'previousPhase' in moon &&
    'nextPhase' in moon &&
    'altitude' in moon &&
    typeof moon.altitude === 'number' &&
    'aboveHorizon' in moon &&
    typeof moon.aboveHorizon === 'boolean' &&
    'azimuth' in moon &&
    typeof moon.azimuth === 'number'
}

function mockResponse(mode: MockMode): typeof globalThis.fetch {
  return async (url) => {
    const textUrl = String(url)
    const parsedUrl = new URL(textUrl, 'http://localhost')
    const host = parsedUrl.hostname
    const path = parsedUrl.pathname
    const query = parsedUrl.search

    const buildJson = (): unknown => {
      if (mode === 'none' && textUrl.includes('planetary-k-index')) return []
      if (mode === 'bad') {
        if (textUrl.includes('planetary-k-index')) return [['time_tag', 'Kp'], ['bad', 'bad']]
        if (host === 'api.open-meteo.com') return { hourly: {}, daily: {} }
        if (host === 'api.pl') return { dataseries: [{ timepoint: 'bad', transparency: 'bad' }] }
        if (host === 'cads.api' || host === 'cad.api') return { fields: [], data: [] }
        if (host === 'meteorshowercal.com') return { shower: null, alsoActive: [] }
        if (host === 'cobs.si') return { objects: [] }
        if (textUrl.includes('articles')) return { results: [] }
        return {}
      }
      if (mode === 'good') {
        if (textUrl.includes('planetary-k-index')) return [['time_tag', 'Kp'], ['2026-01-01T12:00:00Z', 3]]
        if (host === 'ssp.imcce.fr') {
          return {
            data: [{
              'Dobs': 4.9,
              'App. Radius': 20,
              'SEP lat': -0.5,
              'NP': 22,
              'SEP long': 100,
              'GRS long': 105,
              'GRS lat': -22,
            }],
          }
        }
        if (host === 'ssd.jpl.nasa.gov' && path === '/api/horizons.api') {
          return {
            result: [
              '$$SOE',
              ' 2026-Jan-01 00:00:00.000, , , 67.00919, -5.50401, 0.00811317667343, 0.1566801,',
              '$$EOE',
            ].join('\n'),
          }
        }
        if (host === 'll.thespacedevs.com') {
          return {
            results: [{ id: '1', name: 'Falcon 9', net: '2026-01-01T12:00:00Z', status: { abbrev: 'Go' } }],
          }
        }
        if (host === 'api.open-meteo.com') {
          if (query.includes('daily=sunrise')) {
            return { daily: { sunrise: ['2026-01-01T12:00'], sunset: ['2026-01-01T22:00'] } }
          }
          return {
            hourly: {
              time: ['2026-01-01T12:00'],
              cloud_cover: [ 20 ],
              cloud_cover_high: [ 10 ],
              cloud_cover_mid: [ 15 ],
              cloud_cover_low: [ 25 ],
              temperature_2m: [ 20 ],
              dew_point_2m: [ 15 ],
              wind_speed_10m: [ 8 ],
              wind_speed_250hPa: [ 30 ],
              wind_speed_300hPa: [ 28 ],
              wind_speed_500hPa: [ 12 ],
              wind_direction_250hPa: [ 240 ],
              wind_direction_500hPa: [ 220 ],
            },
          }
        }
        if (host === 'api.pl') return { init: '2026010112', dataseries: [{ timepoint: 1, transparency: 0.3, seeing: 3 }] }
        if (host === 'ssd-api.jpl.nasa.gov' && path === '/cad.api') {
          return {
            fields: ['des', 'cd', 'dist', 'v_rel', 'h'],
            data: [['2026 AA', '2026-Jan-01 12:00', '0.01', '10000', '20']],
          }
        }
        if (host === 'ssd-api.jpl.nasa.gov' && path === '/sentry.api') {
          return { fields: ['des', 'ts_max', 'ps_max'], data: [] }
        }
        if (host === 'meteorshowercal.com' && path.includes('/api/v1/tonight')) {
          return { shower: { code: 'QUA', name: 'Quadrantids', zhr: 30 }, alsoActive: [], verdict: { headline: 'Active' } }
        }
        if (host === 'meteorshowercal.com' && path.includes('/api/v1/shower')) {
          return { peak: { utc: '2026-01-01T12:00:00Z' } }
        }
        if (host === 'cobs.si') return { objects: [{ fullname: 'Comet A', is_active: true, current_mag: 5 }] }
        if (textUrl.includes('articles')) {
          return {
            results: [{
              id: 1,
              title: 'News',
              url: 'https://example.com',
              news_site: 'Example',
              summary: 'A brief update.',
              published_at: '2026-01-01T12:00:00Z',
            }],
          }
        }
      }
      return {}
    }

    const buildText = (): string => {
      if (mode === 'bad') return 'bad malformed data'
      if (mode === 'none') return ''
      if (textUrl.includes('GROUP=visual')) {
        return 'ISS (ZARYA)\n1 25544U 98067A   24001.00000000  .00000000  00000+0  00000+0 0  9999\n2 25544  51.6400 123.0000 0004000 123.0000 123.0000 15.49000000 99999\n'
      }
      if (host === 'horizons.api') {
        return ' 2026-Jan-01 12:00  1.0 2.0 180.0 30.0 -1.0\n'
      }
      return ''
    }

    const isTextEndpoint = textUrl.includes('GROUP=visual') || host === 'horizons.api'
    return isTextEndpoint
      ? new Response(buildText(), { status: 200, statusText: 'OK' })
      : Response.json(buildJson(), { status: 200, statusText: 'OK' })
  }
}

for (const source of sources) {
  test(`${source.name}: good source payload parses`, async () => {
    const original = globalThis.fetch
    globalThis.fetch = mockResponse('good')
    try {
      const payload = await source.fetch({ now: new Date('2026-01-01T00:00:00Z') })
      assert.ok(payload && typeof payload === 'object')
    } finally {
      globalThis.fetch = original
    }
  })

  test(`${source.name}: bad source values are handled`, async () => {
    const original = globalThis.fetch
    globalThis.fetch = mockResponse('bad')
    try {
      const request = () => source.fetch({ now: new Date('2026-01-01T00:00:00Z') })
      if (source.name === 'jupiter' || source.name === 'saturn') {
        await assert.rejects(request, /ephemeris|Ephemeris/)
      } else {
        await assert.doesNotReject(request)
      }
    } finally {
      globalThis.fetch = original
    }
  })

  test(`${source.name}: no source data is handled`, async () => {
    const original = globalThis.fetch
    globalThis.fetch = mockResponse('none')
    try {
      const request = () => source.fetch({ now: new Date('2026-01-01T00:00:00Z') })
      if (source.name === 'jupiter' || source.name === 'saturn') {
        await assert.rejects(request, /ephemeris|Ephemeris/)
      } else {
        await assert.doesNotReject(request)
      }
    } finally {
      globalThis.fetch = original
    }
  })
}

test('Jupiter and Saturn request data for the current UTC observation time', async () => {
  const jupiter = sources.find((candidate) => candidate.name === 'jupiter')
  const saturn = sources.find((candidate) => candidate.name === 'saturn')
  assert.ok(jupiter)
  assert.ok(saturn)
  const original = globalThis.fetch
  const requestedUrls: URL[] = []
  globalThis.fetch = async (url) => {
    const parsedUrl = new URL(String(url))
    requestedUrls.push(parsedUrl)
    if (parsedUrl.hostname === 'ssp.imcce.fr') {
      return Response.json({
        data: [{
          Dobs: 4.9,
          'App. Radius': 20,
          'SEP lat': -0.5,
          NP: 22,
          'SEP long': 100,
          'GRS long': 105,
          'GRS lat': -22,
        }],
      })
    }
    return Response.json({
      result: '$$SOE\n2026-Jan-01 00:00:00.000, , , 67.00919, -5.50401, 0.00811317667343, 0.1566801,\n$$EOE',
    })
  }

  try {
    const now = new Date('2026-01-01T00:00:00Z')
    await jupiter.fetch({ now })
    await saturn.fetch({ now })
  } finally {
    globalThis.fetch = original
  }

  const jupiterUrl = requestedUrls.find((url) => url.hostname === 'ssp.imcce.fr')
  const saturnUrl = requestedUrls.find((url) => url.hostname === 'ssd.jpl.nasa.gov')
  assert.ok(jupiterUrl)
  assert.ok(saturnUrl)
  assert.match(jupiterUrl.pathname, /2026-01-01T00%3A00%3A00$/)
  assert.equal(saturnUrl.pathname, '/api/horizons.api')
  assert.equal(saturnUrl.searchParams.get('COMMAND'), "'606'")
  assert.equal(saturnUrl.searchParams.get('CENTER'), "'500@699'")
  assert.equal(saturnUrl.searchParams.get('TLIST'), "'2026-01-01 00:00:00'")
})

test('neo: requests a dynamic 30-day window within 0.05 AU', async () => {
  const source = sources.find((candidate) => candidate.name === 'neo')
  assert.ok(source)
  const original = globalThis.fetch
  const requestedUrls: string[] = []
  globalThis.fetch = async (url) => {
    const requestedUrl = String(url)
    requestedUrls.push(requestedUrl)
    const parsedUrl = new URL(requestedUrl)
    if (parsedUrl.pathname === '/sentry.api') {
      return Response.json({ fields: ['des', 'ts_max', 'ps_max'], data: [] }, { status: 200 })
    }
    return Response.json({ fields: ['des', 'cd', 'dist', 'v_rel', 'h'], data: [] }, { status: 200 })
  }

  try {
    await source.fetch({ now: new Date('2026-01-01T00:00:00Z') })
  } finally {
    globalThis.fetch = original
  }

  const cadRequest = requestedUrls.map((url) => new URL(url)).find((url) => url.pathname === '/cad.api')
  const sentryRequest = requestedUrls.map((url) => new URL(url)).find((url) => url.pathname === '/sentry.api')
  assert.ok(cadRequest)
  assert.ok(sentryRequest)
  assert.equal(cadRequest.hostname, 'ssd-api.jpl.nasa.gov')
  assert.equal(cadRequest.pathname, '/cad.api')
  assert.equal(cadRequest.searchParams.get('date-min'), '2026-01-01')
  assert.equal(cadRequest.searchParams.get('date-max'), '2026-01-31')
  assert.equal(cadRequest.searchParams.get('dist-max'), '0.05')
  assert.equal(sentryRequest.searchParams.has('ps-min'), false)
})

test('moon-live: source outages fall back to local lunar calculations', async () => {
  const source = sources.find((candidate) => candidate.name === 'moon-live')
  assert.ok(source)
  const original = globalThis.fetch
  globalThis.fetch = async (url) => {
    const parsedUrl = new URL(String(url))
    if (parsedUrl.hostname === 'api.open-meteo.com') {
      return Response.json(
        {
          daily: {
            sunrise: ['2026-01-01T12:00'],
            sunset: ['2026-01-01T22:00'],
            moonrise: ['2026-01-01T14:00'],
            moonset: ['2026-01-02T02:00'],
          },
        },
        { status: 200 },
      )
    }
    throw new Error('External Moon endpoint unavailable')
  }

  try {
    const result = await source.fetch({ now: new Date('2026-01-01T00:00:00Z') })
    assert.ok(isFormattedMoonLiveData(result))
    const payload = result
    assert.ok(payload.moon.name)
    assert.equal(typeof payload.moon.illumination, 'number')
    assert.ok(payload.moon.previousPhase)
    assert.ok(payload.moon.nextPhase)
    assert.ok(typeof payload.moon.altitude === 'number')
    assert.equal(typeof payload.moon.aboveHorizon, 'boolean')
    assert.equal(payload.moon.aboveHorizon, payload.moon.altitude >= 0)
    assert.ok(typeof payload.moon.azimuth === 'number')
    assert.ok(payload.moon.altitude >= -90 && payload.moon.altitude <= 90)
    assert.ok(payload.moon.azimuth >= 0 && payload.moon.azimuth < 360)
  } finally {
    globalThis.fetch = original
  }
})
