import { describe, expect, test } from 'vitest'
import { fetchTelemetryForLocation } from '../../src/utils/telemetry-hydration'

const now = new Date('2026-01-01T00:00:00Z')

function hourlyData(): Record<string, unknown> {
  const time = ['2026-01-01T00:00', '2026-01-01T01:00']
  return {
    time,
    cloud_cover: [10, 20],
    cloud_cover_high: [1, 2],
    cloud_cover_mid: [3, 4],
    cloud_cover_low: [5, 6],
    visibility: [24000, 23000],
    is_day: [0, 0],
    temperature_2m: [10, 11],
    dew_point_2m: [5, 6],
    wind_speed_10m: [10, 12],
    wind_speed_250hPa: [100, 110],
    wind_speed_300hPa: [90, 100],
    wind_speed_500hPa: [80, 90],
    wind_direction_250hPa: [270, 270],
    wind_direction_500hPa: [270, 270],
  }
}

describe('telemetry hydration', () => {
  test('requests snapped Worker URLs and formats dependent panels', async () => {
    const requestedUrls: URL[] = []
    const fetcher: typeof fetch = async (input) => {
      const url = new URL(String(input))
      requestedUrls.push(url)
      if (url.pathname === '/api/hourly') {
        return Response.json({
          location: { lat: 25.8, lon: -80.2 },
          hourly: { hourly: hourlyData() },
        })
      }
      return Response.json({
        location: { lat: 25.8, lon: -80.2 },
        sevenTimer: {
          init: '2026010100',
          dataseries: [
            { timepoint: 0, transparency: 2, seeing: 3 },
            { timepoint: 1, transparency: 4, seeing: 5 },
          ],
        },
        airQuality: {
          hourly: {
            time: ['2026-01-01T00:00', '2026-01-01T01:00'],
            aerosol_optical_depth: [0.1, 0.2],
            dust: [1, 2],
            pm2_5: [3, 4],
          },
        },
      })
    }

    const hydrated = await fetchTelemetryForLocation(
      { lat: 25.84, lon: -80.24, label: 'Miami' },
      'https://edge.example',
      new AbortController().signal,
      fetcher,
      now,
    )

    expect(
      requestedUrls.map((url) => [url.pathname, url.searchParams.get('lat'), url.searchParams.get('lon')]),
    ).toEqual([
      ['/api/hourly', '25.8', '-80.2'],
      ['/api/three-hour', '25.8', '-80.2'],
    ])
    expect(hydrated['night-forecast'].forecastHours).toHaveLength(2)
    expect(hydrated.transparency.forecast).toHaveLength(2)
    expect(hydrated['astronomical-seeing'].forecast).toHaveLength(2)
    expect(hydrated['dew-point'].forecast).toHaveLength(2)
    expect(hydrated.wind.forecast[0]?.speed).toBe(10)
    expect(hydrated['upper-air-wind'].forecast[0]?.speed).toBeCloseTo(100)
    expect(hydrated['vector-wind-shear'].forecast).toHaveLength(2)
    expect(hydrated.wind.location).toEqual({ name: 'Miami', lat: 25.84, lon: -80.24 })
  })

  test('rejects unsuccessful Worker responses without returning partial hydration', async () => {
    const fetcher: typeof fetch = async (input) =>
      String(input).includes('/api/hourly')
        ? Response.json({ hourly: { hourly: hourlyData() } })
        : Response.json({ error: 'offline' }, { status: 502 })

    await expect(fetchTelemetryForLocation(
      { lat: 25.8, lon: -80.2, label: 'Miami' },
      'https://edge.example',
      new AbortController().signal,
      fetcher,
      now,
    )).rejects.toThrow(/HTTP 502/)
  })
})
