import { beforeEach, describe, expect, it, vi } from 'vitest'

describe('observer location', () => {
  beforeEach(() => {
    vi.resetModules()
    localStorage.clear()
    history.replaceState(null, '', '/')
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response(JSON.stringify({}), { status: 200 }))),
    )
  })

  it('prefers URL coordinates over saved coordinates and resolves Denver time', async () => {
    localStorage.setItem('the-space-index.observer-location', JSON.stringify({
      lat: 40.7128,
      lon: -74.006,
      label: 'Saved location',
      timeZone: 'America/New_York',
      source: 'gps',
    }))
    history.replaceState(null, '', '/?lat=39.7392&lon=-104.9903')

    const { reactiveObserverLocation } = await import('../../src/composables/use-observer-location')

    expect(reactiveObserverLocation).toMatchObject({
      lat: 39.7392,
      lon: -104.9903,
      label: '39.7392, -104.9903',
      timeZone: 'America/Denver',
      source: 'url',
    })
  })

  it('restores a saved location when the URL has no coordinates', async () => {
    localStorage.setItem('the-space-index.observer-location', JSON.stringify({
      lat: 39.7392,
      lon: -104.9903,
      label: 'Saved Denver',
      timeZone: 'America/Denver',
      source: 'gps',
    }))

    const { reactiveObserverLocation } = await import('../../src/composables/use-observer-location')

    expect(reactiveObserverLocation).toMatchObject({
      lat: 39.7392,
      lon: -104.9903,
      label: 'Saved Denver',
      timeZone: 'America/Denver',
      source: 'gps',
    })
  })

  it('applies browser coordinates, persists them, and restores the bundled default', async () => {
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        getCurrentPosition: (success: PositionCallback) => success({
          coords: {
            accuracy: 1,
            altitude: null,
            altitudeAccuracy: null,
            heading: null,
            latitude: 39.7392,
            longitude: -104.9903,
            speed: null,
            toJSON: () => ({}),
          },
          timestamp: Date.now(),
          toJSON: () => ({}),
        }),
      },
    })
    const location = await import('../../src/composables/use-observer-location')

    const gpsLocation = await location.requestBrowserLocation()
    location.setObserverLocation(gpsLocation)

    expect(location.reactiveObserverLocation).toMatchObject({
      lat: 39.7392,
      lon: -104.9903,
      timeZone: 'America/Denver',
      source: 'gps',
    })
    expect(JSON.parse(localStorage.getItem('the-space-index.observer-location') ?? 'null'))
      .toMatchObject({ source: 'gps', lat: 39.7392, lon: -104.9903 })
    expect(window.location.search).toBe('?lat=39.7392&lon=-104.9903')

    location.resetObserverLocation()

    expect(location.reactiveObserverLocation.source).toBe('default')
    expect(localStorage.getItem('the-space-index.observer-location')).toBeNull()
    expect(window.location.search).toBe('')
  })
})
