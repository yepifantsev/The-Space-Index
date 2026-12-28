import { describe, expect, it } from 'vitest'
import { computeSatellitePasses, formatRaw } from '../../src/formatters/satellites.formatter'

const tle = [
  'ISS (ZARYA)',
  '1 25544U 98067A   26360.50000000  .00010000  00000+0  18000-3 0  9990',
  '2 25544  51.6400 123.0000 0004000 123.0000 123.0000 15.49000000123456',
].join('\n')

describe('satellites formatter', () => {
  it('recomputes passes for the requested observer without network data', () => {
    const raw = {
      location: { lat: 25.8, lon: -80.2 },
      tle,
      sun: {},
    }
    const now = new Date('2026-12-26T17:00:00Z')
    const miami = computeSatellitePasses(raw, { lat: 25.8, lon: -80.2 }, now)
    const anchorage = computeSatellitePasses(raw, { lat: 61.2, lon: -149.9 }, now)

    expect(miami.location).toEqual({ lat: 25.8, lon: -80.2 })
    expect(anchorage.location).toEqual({ lat: 61.2, lon: -149.9 })
    expect(miami.satellites[0]?.nextPass.time).not.toBe(anchorage.satellites[0]?.nextPass.time)
  })

  it('preserves the static fetch formatter using bundled sunrise and sunset times', () => {
    const formatted = formatRaw({
      location: { lat: 25.8, lon: -80.2 },
      tle,
      sun: {
        sunrise: ['2026-12-27T12:00'],
        sunset: ['2026-12-26T22:00'],
      },
    }, new Date('2026-12-26T17:00:00Z'))

    expect(formatted.location).toEqual({ lat: 25.8, lon: -80.2 })
    expect(formatted.satellites).toBeInstanceOf(Array)
  })
})
