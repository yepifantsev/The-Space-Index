import { describe, expect, it } from 'vitest'
import { computeVisiblePlanets, formatRaw } from '../../src/formatters/visible-planets.formatter'

describe('visible planets formatter', () => {
  it('computes observer-specific positions, rises, sets, transits, and magnitudes', () => {
    const now = new Date('2026-12-26T17:00:00Z')
    const miami = computeVisiblePlanets({ lat: 25.8, lon: -80.2 }, now)
    const anchorage = computeVisiblePlanets({ lat: 61.2, lon: -149.9 }, now)
    const miamiJupiter = miami.planets.find((planet) => planet.name === 'Jupiter')
    const anchorageJupiter = anchorage.planets.find((planet) => planet.name === 'Jupiter')

    expect(miamiJupiter).toBeDefined()
    expect(anchorageJupiter).toBeDefined()
    expect(miami.location).toEqual({ lat: 25.8, lon: -80.2 })
    expect(miamiJupiter?.altitude).not.toBe(anchorageJupiter?.altitude)
    expect(miamiJupiter?.rise).not.toBe(anchorageJupiter?.rise)
    expect(miamiJupiter?.set).not.toBe(anchorageJupiter?.set)
    expect(miamiJupiter?.maximumElevationTime).not.toBe(anchorageJupiter?.maximumElevationTime)
    expect(Number.isFinite(miamiJupiter?.apparentMagnitude)).toBe(true)
  })

  it('keeps formatting existing Horizons payloads compatible', () => {
    const formatted = formatRaw({
      location: { lat: 30, lon: -81 },
      horizons: [{
        name: 'Mars',
        text: ' 2026-Jan-01 12:00  1.0 2.0 180.0 30.0 -1.0\n',
      }],
    }, new Date('2026-01-01T12:00:00Z'))

    expect(formatted.location).toEqual({ lat: 30, lon: -81 })
    expect(formatted.planets[0]).toMatchObject({
      name: 'Mars',
      altitude: 30,
      azimuth: 180,
      apparentMagnitude: -1,
    })
  })
})
