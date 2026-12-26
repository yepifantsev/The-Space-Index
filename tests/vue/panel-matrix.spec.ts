import { afterEach, describe, expect, test, vi } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import { nextTick } from 'vue'
import { vuePanels } from '../../src/components/panels'
import * as Astronomy from 'astronomy-engine'
import { calculatePlanetAltAz } from '../../src/formatters/planet-observations.formatter'
import { altitudeStatus, azimuthToCompass } from '../../src/utils/panel-helpers'
import { requireDefined } from '../helpers/required'
import { isFeatureEnabled } from '../../src/constants/feature-flags'
import {
  reactiveObserverLocation,
  resetObserverLocation,
  setObserverLocation,
} from '../../src/composables/use-observer-location'
import { calculateLiveMoon } from '../../src/formatters/moon-live.formatter'

type PanelName = keyof typeof vuePanels

const wrappers: VueWrapper[] = []

afterEach(() => {
  for (const wrapper of wrappers) wrapper.unmount()
  wrappers.length = 0
  resetObserverLocation()
  vi.useRealTimers()
})

function mountPanel(name: PanelName, data: unknown): VueWrapper {
  const wrapper = mount(vuePanels[name], {
    props: {
      source: {
        name,
        title: name,
        updatedAt: null,
        attribution: null,
        data,
      },
    },
  })
  wrappers.push(wrapper)
  return wrapper
}

function unmountPanel(wrapper: VueWrapper): void {
  wrapper.unmount()
  const index = wrappers.indexOf(wrapper)
  if (index >= 0) wrappers.splice(index, 1)
}

function expectAltitudeAzimuth(wrapper: VueWrapper, altitude: number, azimuth: number): void {
  const metrics = wrapper.findAll('.planet-observation-metrics > div').map((item) => item.text())
  expect(metrics).toContain(`${altitude.toFixed(1)}° (${altitudeStatus(altitude)})`)
  expect(metrics).toContain(`${azimuth.toFixed(1)}° (${azimuthToCompass(azimuth)})`)
}

function clearSourceData(wrapper: VueWrapper, name: PanelName): Promise<void> {
  return wrapper.setProps({
    source: {
      name,
      title: name,
      updatedAt: null,
      attribution: null,
      data: null,
    },
  })
}


const goodFixtures: Record<PanelName, { data: unknown; expectedText: string }> = {
  'visible-planets': {
    data: {
      planets: [{
        name: 'Mars',
        icon: 'Mars',
        rise: '2026-01-01T12:00:00Z',
        set: '2026-01-01T22:00:00Z',
        apparentMagnitude: -1.2,
        maximumElevationTime: '2026-01-01T17:00:00Z',
        constellation: 'Gemini',
        aboveHorizon: true,
      }],
    },
    expectedText: '☿',
  },
  'space-weather': {
    data: {
      latest: { kp: 4, time: '2026-01-01T12:00:00Z' },
      kp: [{ kp: 4, time: '2026-01-01T12:00:00Z' }],
    },
    expectedText: 'Kp 4',
  },
  transparency: {
    data: {
      forecast: [{
        time: '2026-01-01T12:00:00Z',
        extinction: 0.45,
      }],
    },
    expectedText: 'Extinction (mag / air mass)',
  },
  'astronomical-seeing': {
    data: {
      forecast: [{
        time: '2026-01-01T12:00:00Z',
        rating: 3,
      }],
    },
    expectedText: 'Seeing (arcseconds)',
  },
  'dew-point': {
    data: {
      forecast: [{
        time: '2026-01-01T12:00:00Z',
        spreadC: 5,
        temperatureC: 20,
        dewPointC: 15,
      }],
    },
    expectedText: 'Dew Point Spread',
  },
  wind: {
    data: {
      forecast: [{
        time: '2026-01-01T12:00:00Z',
        speed: 8,
      }],
    },
    expectedText: 'Wind',
  },
  'upper-air-wind': {
    data: {
      forecast: [{
        time: '2026-01-01T12:00:00Z',
        speed: 30,
        speed250: 30,
        speed300: 25,
      }],
    },
    expectedText: 'Wind Speed (mph)',
  },
  'vector-wind-shear': {
    data: {
      forecast: [{
        time: '2026-01-01T12:00:00Z',
        speed: 25,
        speed250: 20,
        dir250: 240,
        speed500: 10,
        dir500: 220,
      }],
    },
    expectedText: 'Wind Shear (mph)',
  },
  'night-forecast': {
    data: {
      forecastHours: [{
        time: '2026-01-01T12:00:00Z',
        cloudCoverHigh: 20,
        cloudCoverMid: 30,
        cloudCoverLow: 40,
        isDay: true,
      }],
    },
    expectedText: 'Cloud cover',
  },
  launches: {
    data: {
      launches: [{
        name: 'Falcon 9',
        net: '2026-01-01T12:00:00Z',
        status: 'Go',
        location: 'Cape Canaveral',
      }],
    },
    expectedText: 'Falcon 9',
  },
  'moon-live': {
    data: {
      moon: {
        name: 'Waxing Crescent',
        glyph: '🌒',
        illumination: 25,
        altitude: 10,
        azimuth: 180,
        apparentMag: -11,
        zenithSkySqm: 21,
      },
      moonrise: '2026-01-01T12:00:00Z',
      moonset: '2026-01-01T22:00:00Z',
    },
    expectedText: 'Moonrise',
  },
  'solar-eclipses': {
    data: {
      location: { name: 'St Johns, FL', lat: 30.1, lon: -81.62 },
      solar: [{
        kind: 'partial',
        obscurationPct: 42.5,
        start: '2029-01-14T15:30:00Z',
        totalBegin: null,
        max: '2029-01-14T16:45:00Z',
        totalEnd: null,
        end: '2029-01-14T18:00:00Z',
        peakSunAltitudeDeg: 35.2,
        peakSunAzimuthDeg: 165.0,
        moonToSunRadiusRatio: 0.96,
        pathAngleDeg: 18.0,
        path: [
          { label: 'start', time: '2029-01-14T15:30:00Z', xSolarRadii: -1.8, ySolarRadii: -0.6, sunAltitudeDeg: 28.0 },
          { label: 'max', time: '2029-01-14T16:45:00Z', xSolarRadii: 0.0, ySolarRadii: 0.45, sunAltitudeDeg: 35.2 },
          { label: 'end', time: '2029-01-14T18:00:00Z', xSolarRadii: 1.8, ySolarRadii: 0.9, sunAltitudeDeg: 34.0 },
        ],
      }],
      lunar: [],
    },
    expectedText: 'Partial Solar Eclipse',
  },
  'moon-eclipses': {
    data: {
      location: { name: 'St Johns, FL', lat: 30.1, lon: -81.62 },
      solar: [],
      lunar: [{
        kind: 'partial',
        obscuration: 35.0,
        penumbralBegin: '2028-01-12T01:40:00Z',
        partialBegin: '2028-01-12T03:10:00Z',
        totalBegin: null,
        max: '2028-01-12T04:13:00Z',
        totalEnd: null,
        partialEnd: '2028-01-12T05:16:00Z',
        penumbralEnd: '2028-01-12T06:46:00Z',
        peakMoonAltitudeDeg: 68.4,
        peakMoonAzimuthDeg: 255.0,
        visibleAtStart: true,
        visibleAtMax: true,
        visibleAtEnd: true,
      }],
    },
    expectedText: 'Partial Lunar Eclipse',
  },
  jupiter: {
    data: {
      observedAt: '2026-01-01T00:00:00.000Z',
      distanceAu: 4.9,
      angularDiameterArcsec: 39.78,
      altAzMag: {
        altitude: 34.2,
        azimuth: 182.7,
        magnitude: -2.6,
      },
      observer: { lat: 30.3322, lon: -81.6556 },
      subObserverLatitudeDeg: -0.5,
      northPolePositionAngleDeg: 22,
      centralMeridianLongitudeDeg: 100,
      greatRedSpot: {
        longitudeDeg: 105,
        latitudeDeg: -22,
        visible: true,
        x: 0.1,
        y: -0.4,
        longitudeFromMeridianDeg: 5,
      },
      moons: [{
        name: 'Io',
        xArcsec: 12,
        yArcsec: -2,
        behindPlanet: false,
        overlappingDisk: true,
      }],
    },
    expectedText: 'Great Red Spot',
  },
  saturn: {
    data: {
      observedAt: '2026-01-01T00:00:00.000Z',
      distanceAu: 9.5,
      angularDiameterArcsec: 18,
      altAzMag: {
        altitude: 15.7,
        azimuth: 275,
        magnitude: 0.8,
      },
      observer: { lat: 30.3322, lon: -81.6556 },
      ringOpeningAngleDeg: -7.5,
      northPolePositionAngleDeg: 4,
      moons: [{
        name: 'Titan',
        xArcsec: -55,
        yArcsec: 8,
        behindPlanet: true,
        overlappingDisk: false,
      }],
    },
    expectedText: 'The ring opening',
  },
  'celestial-events': {
    data: {
      verdict: 'Active',
      showers: [{ name: 'Quadrantids', zhr: 30, peakUtc: '2026-01-01T12:00:00Z' }],
      comets: [{ name: 'Comet A', magnitude: 5 }],
    },
    expectedText: 'Quadrantids',
  },
  neo: {
    data: {
      approaches: [{
        name: '2026 AA',
        date: '2026-Jan-01 12:00',
        estimatedDiameterKm: 0.1,
        relativeVelocityKph: 36000,
        missDistanceLd: 3,
      }],
    },
    expectedText: '2026 AA',
  },
  satellites: {
    data: {
      satellites: [{
        name: 'ISS (ZARYA)',
        noradId: '25544',
        nextPass: {
          time: '2026-01-01T12:00:00Z',
          maxAltitude: 45,
          direction: 'N',
        },
      }],
    },
    expectedText: 'ISS',
  },
  news: {
    data: {
      articles: [{
        title: 'Space headline',
        url: 'https://example.com/story',
        site: 'Example',
        publishedAt: '2026-01-01T12:00:00Z',
      }],
    },
    expectedText: 'Space headline',
  },
}

describe('source panel matrix', () => {
  test('Jupiter illustration scales to its apparent diameter', () => {
    const wrapper = mountPanel('jupiter', requireDefined(goodFixtures.jupiter).data)
    const transform = wrapper.get('.jupiter-apparent-size').attributes('transform') ?? ''
    const scale = transform.match(/scale\(([\d.]+)\)/)

    expect(scale).not.toBeNull()
    expect(Number(scale?.[1])).toBeCloseTo(39.78 / 50.1)
  })

  test('Jupiter Great Red Spot moves every minute and hides on the far side', async () => {
    vi.useFakeTimers()
    const observedAt = new Date('2026-01-01T00:00:00Z')
    vi.setSystemTime(observedAt)
    const wrapper = mountPanel('jupiter', requireDefined(goodFixtures.jupiter).data)
    await nextTick()
    expect(wrapper.get('.jupiter-east-left-view').attributes('transform'))
      .toBe('translate(180 0) scale(-1 1)')
    const spot = wrapper.get('.jupiter-great-red-spot')
    const initialX = Number(spot.attributes('cx'))

    await vi.advanceTimersByTimeAsync(60 * 60 * 1000)
    await nextTick()

    const displayedXAfterHour =
      180 - Number(wrapper.get('.jupiter-great-red-spot').attributes('cx'))
    const displayedXAtStart = 180 - initialX
    expect(displayedXAfterHour).toBeGreaterThan(displayedXAtStart)
    expect(wrapper.findAll('.planet-observation-metrics > div').map((item) => item.text()))
      .toContain('GRS (visible)')

    await vi.advanceTimersByTimeAsync(4 * 60 * 60 * 1000)
    await nextTick()

    expect(wrapper.find('.jupiter-great-red-spot').exists()).toBe(false)
    expect(wrapper.findAll('.planet-observation-metrics > div').map((item) => item.text()))
      .toContain('GRS (far side)')
  })

  test('Jupiter and Saturn moon charts uses east-left', () => {
    const jupiter = mountPanel('jupiter', requireDefined(goodFixtures.jupiter).data)
    const jupiterChart = jupiter.get('.satellite-chart')
    const jupiterMarker = jupiterChart.get('circle.satellite-marker-interactive')
    expect(jupiterChart.get('.satellite-chart-svg').attributes('aria-label'))
      .toBe('Jupiter moon positions, north up and east to the left')
    expect(Number(jupiterMarker.attributes('cx'))).toBeLessThan(160)
    expect(jupiterChart.findAll('.satellite-axis-label').map((label) => label.text()))
      .toEqual(['E', 'W', 'N', 'S'])

    const saturn = mountPanel('saturn', requireDefined(goodFixtures.saturn).data)
    const saturnChart = saturn.get('.satellite-chart')
    expect(saturnChart.get('.satellite-chart-svg').attributes('aria-label'))
      .toBe('Saturn moon positions, north up and east to the left')
    expect(saturnChart.findAll('.satellite-axis-label').map((label) => label.text()))
      .toEqual(['E', 'W', 'N', 'S'])
    expect(Number(saturnChart.get('circle.satellite-marker-interactive').attributes('cx')))
      .toBeGreaterThan(160)
    expect(saturn.get('.saturn-east-left-view').attributes('transform'))
      .toBe('translate(180 0) scale(-1 1)')
  })

  test.each([
    ['jupiter', 'Jovian moons', 'Planet disk'],
    ['saturn', 'Saturnian moons', 'Planet disk'],
  ] as const)('%s header toggle switches between planet disk and moons view', async (panel, moonsLabel, diskLabel) => {
    const wrapper = mountPanel(panel, requireDefined(goodFixtures[panel]).data)
    const toggle = wrapper.get('.soft-view-link')
    const disk = wrapper.get('.planet-disk-view')
    const moons = wrapper.get('.planet-moons-view')

    // Initial state: planet disk shown, moons chart hidden
    expect(toggle.text()).toBe(moonsLabel)
    expect(toggle.attributes('aria-pressed')).toBe('false')
    expect(disk.attributes('style') ?? '').not.toContain('display: none')
    expect(moons.attributes('style') ?? '').toContain('display: none')

    // Switch to moons view
    await toggle.trigger('click')
    expect(toggle.text()).toBe(diskLabel)
    expect(toggle.attributes('aria-pressed')).toBe('true')
    expect(disk.attributes('style') ?? '').toContain('display: none')
    expect(moons.attributes('style') ?? '').not.toContain('display: none')

    // Switch back to planet disk view
    await toggle.trigger('click')
    expect(toggle.text()).toBe(moonsLabel)
    expect(toggle.attributes('aria-pressed')).toBe('false')
    expect(disk.attributes('style') ?? '').not.toContain('display: none')
    expect(moons.attributes('style') ?? '').toContain('display: none')

    // Empty state hides the toggle button
    await clearSourceData(wrapper, panel)
    expect(wrapper.find('.soft-view-link').exists()).toBe(false)
  })

  test.each([
    ['Jupiter', 'jupiter', Astronomy.Body.Jupiter, '-2.6'],
    ['Saturn', 'saturn', Astronomy.Body.Saturn, '0.8'],
  ] as const)('%s altitude and azimuth refresh each minute without changing magnitude', async (_planet, panel, body, magnitude) => {
    vi.useFakeTimers()
    const start = new Date('2026-01-01T00:00:00Z')
    vi.setSystemTime(start)
    const fixture = requireDefined(goodFixtures[panel])
    const data = fixture.data as {
      observer: { lat: number; lon: number }
    }
    const { lat, lon } = data.observer
    const wrapper = mountPanel(panel, fixture.data)
    await nextTick()
    const metrics = wrapper.findAll('.planet-observation-metrics > div').map((item) => item.text())
    const initial = calculatePlanetAltAz(lat, lon, body, start)

    expect(wrapper.get('.planet-observation-metrics').classes()).not.toContain('muted')
    expect(metrics).toContain('Altitude (h)')
    expect(metrics).toContain('Azimuth (A)')
    expect(metrics).toContain('Magnitude (m)')
    expect(metrics).toContain(magnitude)
    expectAltitudeAzimuth(wrapper, initial.altitude, initial.azimuth)

    const timerCountBeforeUnmount = vi.getTimerCount()
    const expectedTimerCount = panel === 'jupiter' ? 2 : 1
    expect(timerCountBeforeUnmount).toBe(expectedTimerCount)
    await vi.advanceTimersByTimeAsync(60_000)
    await nextTick()
    const updated = calculatePlanetAltAz(lat, lon, body, new Date(start.getTime() + 60_000))
    expectAltitudeAzimuth(wrapper, updated.altitude, updated.azimuth)
    expect(wrapper.findAll('.planet-observation-metrics > div').map((item) => item.text())).toContain(magnitude)

    unmountPanel(wrapper)
    expect(vi.getTimerCount()).toBe(timerCountBeforeUnmount - expectedTimerCount)
  })

  test('observer location changes refresh visible planets, Moon, Jupiter, and Saturn immediately', async () => {
    vi.useFakeTimers()
    const now = new Date('2026-12-26T17:00:00Z')
    vi.setSystemTime(now)
    const visiblePlanets = mountPanel('visible-planets', { planets: [] })
    const moon = mountPanel('moon-live', { moon: {} })
    const jupiter = mountPanel('jupiter', requireDefined(goodFixtures.jupiter).data)
    const saturn = mountPanel('saturn', requireDefined(goodFixtures.saturn).data)

    await nextTick()
    const initialMoonAltitude = moon.get('.moon-altitude').text()
    const initialVisiblePlanets = visiblePlanets.get('.planet-table').text()
    const initialJupiterRow = jupiter.findAll('.planet-observation-metrics > div').map((item) => item.text())
    const initialJupiter = calculatePlanetAltAz(reactiveObserverLocation.lat, reactiveObserverLocation.lon, Astronomy.Body.Jupiter, now)
    const initialSaturn = calculatePlanetAltAz(reactiveObserverLocation.lat, reactiveObserverLocation.lon, Astronomy.Body.Saturn, now)

    setObserverLocation({
      lat: 61.2,
      lon: -149.9,
      label: 'Anchorage',
      timeZone: 'America/Anchorage',
      source: 'url',
    })
    await nextTick()

    const updatedMoon = calculateLiveMoon(61.2, -149.9, now)
    const updatedJupiter = calculatePlanetAltAz(61.2, -149.9, Astronomy.Body.Jupiter, now)
    const updatedSaturn = calculatePlanetAltAz(61.2, -149.9, Astronomy.Body.Saturn, now)
    expect(visiblePlanets.get('.planet-table').text()).not.toBe(initialVisiblePlanets)
    expect(initialJupiterRow).not.toEqual(jupiter.findAll('.planet-observation-metrics > div').map((item) => item.text()))
    expect(moon.get('.moon-altitude').text()).not.toBe(initialMoonAltitude)
    expect(moon.get('.moon-altitude').text()).toContain(`${updatedMoon.altitude.toFixed(1)}°`)
    expectAltitudeAzimuth(jupiter, updatedJupiter.altitude, updatedJupiter.azimuth)
    expectAltitudeAzimuth(saturn, updatedSaturn.altitude, updatedSaturn.azimuth)
    expect(initialJupiter.altitude).not.toBe(updatedJupiter.altitude)
    expect(initialSaturn.altitude).not.toBe(updatedSaturn.altitude)
    expect(visiblePlanets.findAll('.planet-table tbody tr')).toHaveLength(7)
  })

  test('Jupiter metrics are muted below the horizon', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'))
    const data = {
      ...(requireDefined(goodFixtures.jupiter).data as Record<string, unknown>),
      observer: { lat: -90, lon: 0 },
      altAzMag: {
        altitude: -4.5,
        azimuth: 182.7,
        magnitude: -2.6,
      },
    }
    const wrapper = mountPanel('jupiter', data)

    expect(wrapper.get('.planet-observation-metrics').classes()).toContain('muted')
  })

  test('Saturn metrics are muted below the horizon', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'))
    const data = {
      ...(requireDefined(goodFixtures.saturn).data as Record<string, unknown>),
      observer: { lat: 90, lon: 0 },
      altAzMag: {
        altitude: -4.5,
        azimuth: 275,
        magnitude: 0.8,
      },
    }
    const wrapper = mountPanel('saturn', data)

    expect(wrapper.get('.planet-observation-metrics').classes()).toContain('muted')
  })

  test('Saturn and Jupiter moon markers show position tooltips', async () => {
    const saturn = mountPanel('saturn', requireDefined(goodFixtures.saturn).data)
    expect(saturn.find('.satellite-legend').exists()).toBe(false)
    const titan = saturn.get('.satellite-marker-interactive')
    await titan.trigger('pointerenter', { clientX: 120, clientY: 80, pointerType: 'mouse' })

    const tooltip = document.body.querySelector<HTMLElement>('[role="tooltip"]')
    expect(tooltip?.querySelector('.chart-tooltip-time')?.textContent).toBe('Titan')
    expect([...tooltip!.querySelectorAll('.chart-tooltip-row')].map((row) =>
      [...row.children].map((cell) => cell.textContent),
    )).toEqual([
      ['Distance from planet', '55.6″'],
      ['East–West offset', '55.0″ W'],
      ['North–South offset', '8.0″ N'],
    ])

    const jupiter = mountPanel('jupiter', requireDefined(goodFixtures.jupiter).data)
    expect(jupiter.find('.satellite-legend').exists()).toBe(false)
    expect(jupiter.find('.satellite-marker-interactive').exists()).toBe(true)
  })

  test('moon age is muted and updates with the minute refresh', async () => {
    vi.useFakeTimers()
    const newMoon = Date.parse('2026-11-09T07:02:42.392Z')
    vi.setSystemTime(new Date(newMoon + 22.0048 * 86400000))
    const wrapper = mountPanel('moon-live', {
      location: { lat: 30.3322, lon: -81.6556 },
      moon: {},
    })
    await nextTick()

    expect(wrapper.get('.moon-age').classes()).toContain('muted')
    expect(wrapper.get('.moon-age').text()).toBe('(Age: 22.0 days)')
    await vi.advanceTimersByTimeAsync(6000_000)
    expect(wrapper.get('.moon-age').text()).toBe('(Age: 22.1 days)')
  })

  test.each([
    ['2026-12-01T12:24:55Z', 30.3322, -81.6556, '🌗', 0],
    ['2026-11-18T00:00:00Z', 30.3322, -81.6556, '🌓', 23.7],
    ['2026-11-27T12:00:00Z', 30.3322, -81.6556, '🌖', 67.2],
    ['2026-12-01T12:24:55Z', -33.8688, 151.2093, '🌗', 212.8],
  ])('moon glyph points toward the Sun at %s (%s, %s)', async (date, lat, lon, glyph, rotation) => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(date))
    setObserverLocation({
      lat,
      lon,
      label: 'Test location',
      timeZone: 'America/New_York',
      source: 'search',
    })
    const wrapper = mountPanel('moon-live', {
      location: { lat, lon },
      moon: {},
    })
    await nextTick()

    expect(wrapper.get('.moon-glyph').text()).toBe(glyph)
    const transform = (wrapper.get('.moon-glyph').element as HTMLElement).style.transform
    expect(transform).toMatch(/^rotate\(-?[\d.]+deg\)$/)
    expect(Number.parseFloat(transform.slice(7))).toBeCloseTo(rotation, 5)
  })

  test('moon glyph uses live observer tilt when static Moon data is incomplete', () => {
    const wrapper = mountPanel('moon-live', { moon: { glyph: '🌗' } })
    expect((wrapper.get('.moon-glyph').element as HTMLElement).style.transform).not.toBe('rotate(0deg)')
  })

  test('moon glyph rotation updates when the live phase changes', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-01T12:24:55Z'))
    setObserverLocation({
      lat: 30.3322,
      lon: -81.6556,
      label: 'Test location',
      timeZone: 'America/New_York',
      source: 'search',
    })
    const wrapper = mountPanel('moon-live', {
      location: { lat: 30.3322, lon: -81.6556 },
      moon: {},
    })
    await nextTick()
    expect((wrapper.get('.moon-glyph').element as HTMLElement).style.transform).toBe('rotate(0deg)')

    vi.setSystemTime(new Date('2026-11-18T00:00:00Z'))
    await vi.advanceTimersByTimeAsync(60_000)
    expect(wrapper.get('.moon-glyph').text()).toBe('🌓')
    expect((wrapper.get('.moon-glyph').element as HTMLElement).style.transform).not.toBe('rotate(0deg)')
  })

  test('panel title information is available to assistive technology without a native tooltip', () => {
    for (const name of ['night-forecast', 'transparency', 'dew-point', 'wind'] as const) {
      const fixture = requireDefined(goodFixtures[name])
      const wrapper = mountPanel(name, fixture.data)
      const infoButton = wrapper.get('.panel-title-info')
      const descriptionId = infoButton.attributes('aria-describedby')
      expect(infoButton.element.tagName).toBe('BUTTON')
      expect(infoButton.attributes('title')).toBeUndefined()
      expect(descriptionId).toBeTruthy()
      expect(wrapper.get(`#${descriptionId}`).text()).toBeTruthy()
    }
  })

  test('panel title information uses the shared tooltip on hover, focus, and tap', async () => {
    const wrapper = mountPanel('night-forecast', requireDefined(goodFixtures['night-forecast']).data)
    const infoButton = wrapper.get('.panel-title-info')
    const description = wrapper.get('.panel-title-info-description').text()

    await infoButton.trigger('pointerenter', { pointerType: 'mouse', clientX: 100, clientY: 100 })
    let tooltip = document.querySelector<HTMLElement>('[role="tooltip"]')
    expect(tooltip?.classList.contains('chart-tooltip')).toBe(true)
    expect(tooltip?.querySelector('.chart-tooltip-description')?.textContent).toBe(description)
    expect(tooltip?.querySelector('.chart-tooltip-time')).toBeNull()

    await infoButton.trigger('pointerleave', { pointerType: 'mouse' })
    expect(document.querySelector('[role="tooltip"]')).toBeNull()

    await infoButton.trigger('focus')
    tooltip = document.querySelector<HTMLElement>('[role="tooltip"]')
    expect(tooltip?.querySelector('.chart-tooltip-description')?.textContent).toBe(description)
    await infoButton.trigger('blur')
    expect(document.querySelector('[role="tooltip"]')).toBeNull()

    await infoButton.trigger('pointerenter', { pointerType: 'touch' })
    expect(document.querySelector('[role="tooltip"]')).toBeNull()
    await infoButton.trigger('click')
    expect(document.querySelector('[role="tooltip"] .chart-tooltip-description')?.textContent).toBe(description)
  })

  test('transparency shows an immediate HTML tooltip on hover and hides it on leaving', async () => {
    const wrapper = mountPanel('transparency', {
      forecast: [{
        time: '2026-01-01T12:00:00Z',
        extinction: 0.443396,
        aerosolOpticalDepth: 0.206,
        dust: 12.4,
        pm25: 6.7,
      }, {
        time: '2026-01-01T13:00:00Z',
        extinction: 0.5,
      }],
    })
    const bar = wrapper.get('rect.night-cell')
    expect(wrapper.find('svg title').exists()).toBe(false)
    expect(document.querySelector('[role="tooltip"]')).toBeNull()
    await bar.trigger('pointerenter', { clientX: 100, clientY: 100 })
    const tooltip = document.querySelector<HTMLElement>('[role="tooltip"]')
    expect(tooltip).not.toBeNull()
    expect(tooltip!.firstElementChild?.className).toBe('chart-tooltip-time')
    expect(tooltip!.firstElementChild?.textContent).toBe('Jan 1, 7 AM')
    expect([...tooltip!.querySelectorAll('.chart-tooltip-row')].map((row) =>
      [...row.children].map((cell) => cell.textContent),
    )).toEqual([
      ['Transparency', '0.44 mag / air mass'],
      ['AOD (550 nm)', '0.21'],
      ['Dust', '12 μg/m³'],
      ['Smoke/PM2.5', '7 μg/m³'],
    ])
    await requireDefined(wrapper.findAll('rect.night-cell')[1]).trigger('pointerenter')
    expect(tooltip!.firstElementChild?.textContent).toBe('Jan 1, 8 AM')
    await bar.trigger('pointermove', { clientX: 150, clientY: 130 })
    expect(tooltip!.firstElementChild?.textContent).toBe('Jan 1, 7 AM')
    expect(tooltip!.style.left).toBe('162px')
    expect(tooltip!.style.top).toBe('142px')
    await bar.trigger('pointerleave')
    expect(document.querySelector('[role="tooltip"]')).toBeNull()
  })

  test('transparency supports taps, outside dismissal, keyboard focus and chart navigation', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'))
    const wrapper = mountPanel('transparency', {
      forecast: Array.from({ length: 48 }, (_, index) => ({
        time: new Date(Date.UTC(2026, 0, 1, index)).toISOString(),
        extinction: 0.5,
      })),
    })
    const bar = wrapper.get('rect.night-cell')
    await bar.trigger('pointerenter', { pointerType: 'touch' })
    expect(document.querySelector('[role="tooltip"]')).toBeNull()
    await bar.trigger('click', { clientX: 80, clientY: 100 })
    await bar.trigger('pointerleave', { pointerType: 'touch' })
    expect(document.querySelector('[role="tooltip"]')?.textContent).toContain('No data')
    document.body.click()
    await nextTick()
    expect(document.querySelector('[role="tooltip"]')).toBeNull()

    await bar.trigger('focus')
    expect(document.querySelector('[role="tooltip"]')).not.toBeNull()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await nextTick()
    expect(document.querySelector('[role="tooltip"]')).toBeNull()
    await bar.trigger('focus')
    await bar.trigger('blur')
    expect(document.querySelector('[role="tooltip"]')).toBeNull()

    await bar.trigger('click')
    await wrapper.get('[aria-label="Next 24 hours"]').trigger('click')
    expect(document.querySelector('[role="tooltip"]')).toBeNull()
    await wrapper.get('rect.night-cell').trigger('pointerenter')
    expect(document.querySelector('[role="tooltip"]')).not.toBeNull()
    await clearSourceData(wrapper, 'transparency')
    expect(document.querySelector('[role="tooltip"]')).toBeNull()
  })

  test('transparency clamps its tooltip within the viewport and dismisses on scroll or resize', async () => {
    const wrapper = mountPanel('transparency', requireDefined(goodFixtures.transparency).data)
    const bar = wrapper.get('rect.night-cell')
    await bar.trigger('pointerenter')
    const tooltip = document.querySelector<HTMLElement>('[role="tooltip"]')
    expect(tooltip).not.toBeNull()
    const bounds = vi.spyOn(tooltip!, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 240, 120))
    await bar.trigger('pointermove', { clientX: window.innerWidth - 2, clientY: window.innerHeight - 2 })
    await nextTick()
    expect(tooltip!.style.left).toBe(`${window.innerWidth - 248}px`)
    expect(tooltip!.style.top).toBe(`${window.innerHeight - 128}px`)
    bounds.mockRestore()
    window.dispatchEvent(new Event('scroll'))
    await nextTick()
    expect(document.querySelector('[role="tooltip"]')).toBeNull()
    await bar.trigger('pointerenter')
    window.dispatchEvent(new Event('resize'))
    await nextTick()
    expect(document.querySelector('[role="tooltip"]')).toBeNull()
  })

  const metricTooltipCases: Array<readonly [PanelName, string, string]> = [
    ...(isFeatureEnabled('astronomicalSeeing')
      ? [['astronomical-seeing', 'Seeing', '0.75″'] as const]
      : []),
    ['dew-point', 'Dew Point Spread', '9 °F'],
    ['wind', 'Wind Speed', '8 mph'],
    ['upper-air-wind', 'Wind Speed (250 hPa)', '30 mph'],
    ['vector-wind-shear', 'Vector Wind Shear', '25 mph'],
  ]

  test.each(metricTooltipCases)('%s shows the plotted value in a shared formatted tooltip', async (name, label, value) => {
    const wrapper = mountPanel(name, requireDefined(goodFixtures[name]).data)
    const bar = wrapper.get('rect.night-cell')
    expect(wrapper.find('svg title').exists()).toBe(false)
    await bar.trigger('pointerenter', { clientX: 100, clientY: 100 })
    const tooltip = document.querySelector('[role="tooltip"]')
    expect(tooltip).not.toBeNull()
    expect(tooltip!.querySelector('.chart-tooltip-time')?.textContent).toBe('Jan 1, 7 AM')
    const row = tooltip!.querySelector('.chart-tooltip-row')
    expect(row).not.toBeNull()
    expect([...row!.children].map((cell) => cell.textContent)).toEqual([label, value])
    await bar.trigger('pointerleave')
    expect(document.querySelector('[role="tooltip"]')).toBeNull()
    await bar.trigger('click')
    expect(document.querySelector('[role="tooltip"]')).not.toBeNull()
    document.body.click()
    await nextTick()
    expect(document.querySelector('[role="tooltip"]')).toBeNull()
  })

  test.each([
    [
      'upper-air-wind',
      [
        ['Wind Speed (250 hPa)', '30 mph'],
        ['Wind Speed (300 hPa)', '25 mph'],
      ],
    ],
    [
      'vector-wind-shear',
      [
        ['Vector Wind Shear', '25 mph'],
        ['Wind Speed (250 hPa)', '20 mph'],
        ['Wind Direction (250 hPa)', 'WSW'],
        ['Wind Speed (500 hPa)', '10 mph'],
        ['Wind Direction (500 hPa)', 'SW'],
      ],
    ],
  ] as const)('%s shows the requested upper-air tooltip rows', async (name, expectedRows) => {
    const wrapper = mountPanel(name, requireDefined(goodFixtures[name]).data)
    await wrapper.get('rect.night-cell').trigger('pointerenter', { clientX: 100, clientY: 100 })
    const tooltip = document.querySelector('[role="tooltip"]')

    expect([...tooltip!.querySelectorAll('.chart-tooltip-row')].map((row) =>
      [...row.children].map((cell) => cell.textContent),
    )).toEqual(expectedRows)
  })

  test('Dew Point tooltip includes spread, temperature, and dew point', async () => {
    const wrapper = mountPanel('dew-point', requireDefined(goodFixtures['dew-point']).data)
    await wrapper.get('rect.night-cell').trigger('pointerenter', { clientX: 100, clientY: 100 })
    const tooltip = document.querySelector('[role="tooltip"]')

    expect([...tooltip!.querySelectorAll('.chart-tooltip-row')].map((row) =>
      [...row.children].map((cell) => cell.textContent),
    )).toEqual([
      ['Dew Point Spread', '9 °F'],
      ['Temperature', '68 °F'],
      ['Dew Point', '59 °F'],
    ])
  })

  test('cloud cover shares all three hourly layer readings on every cell, including missing and zero values', async () => {
    const wrapper = mountPanel('night-forecast', {
      forecastHours: [{
        time: '2026-01-01T12:00:00Z',
        cloudCoverHigh: 0,
        cloudCoverMid: null,
        cloudCoverLow: 40,
      }],
    })
    expect(wrapper.find('svg title').exists()).toBe(false)
    for (const cell of wrapper.findAll('rect.night-cell')) {
      await cell.trigger('pointerenter')
      const tooltip = document.querySelector('[role="tooltip"]')
      expect(tooltip).not.toBeNull()
      expect(tooltip!.querySelector('.chart-tooltip-time')?.textContent).toBe('Jan 1, 7 AM')
      expect([...tooltip!.querySelectorAll('.chart-tooltip-row')].map((row) =>
        [...row.children].map((element) => element.textContent),
      )).toEqual([
        ['High', '0%'],
        ['Mid', 'No data'],
        ['Low', '40%'],
      ])
      await cell.trigger('pointerleave')
      expect(document.querySelector('[role="tooltip"]')).toBeNull()
    }
    await wrapper.get('rect.night-cell').trigger('click')
    expect(document.querySelector('[role="tooltip"]')).not.toBeNull()
    await clearSourceData(wrapper, 'night-forecast')
    expect(document.querySelector('[role="tooltip"]')).toBeNull()
  })

  test('Space Weather shows the original unrounded Kp reading and interval timestamp', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-01-01T15:00:00Z'))
    const wrapper = mountPanel('space-weather', {
      kp: [
        { time: '2026-01-01T09:00:00Z', kp: 0 },
        { time: '2026-01-01T12:00:00Z', kp: 3.33 }, // to be 3+
        { time: '2026-01-01T12:00:00Z', kp: 5.0 },  // to be 5o
        { time: '2026-01-01T12:00:00Z', kp: 6.67 }, // to be 7-
      ],
    })
    expect(wrapper.find('svg title').exists()).toBe(false)
    const bars = wrapper.findAll('rect.kp-bar')
    const firstBar = requireDefined(bars[0])
    const secondBar = requireDefined(bars[1])
    await secondBar.trigger('pointerenter')
    const tooltip = document.querySelector('[role="tooltip"]')
    expect(tooltip).not.toBeNull()
    
    expect(tooltip!.querySelector('.chart-tooltip-time')?.textContent).toBe('Jan 1, 7 AM')
    const row = tooltip!.querySelector('.chart-tooltip-row')
    expect(row).not.toBeNull()
    expect([...row!.children].map((cell) => cell.textContent)).toEqual(['Kp', '3+'])
    
    await secondBar.trigger('pointerleave')
    expect(document.querySelector('[role="tooltip"]')).toBeNull()
    await firstBar.trigger('click')
    expect(document.querySelector('[role="tooltip"] .chart-tooltip-row')?.textContent).toBe('Kp0o')
    await clearSourceData(wrapper, 'space-weather')
    expect(document.querySelector('[role="tooltip"]')).toBeNull()

    const thirdBar = requireDefined(bars[2])
    await thirdBar.trigger('click')
    expect(document.querySelector('[role="tooltip"] .chart-tooltip-row')?.textContent).toBe('Kp5o')
    expect(document.querySelector('[role="tooltip"] .chart-tooltip-row + .chart-tooltip-row')?.textContent).toBe('NOAA ScaleG1 (Minor)')

    const fourthBar = requireDefined(bars[3])
    await fourthBar.trigger('click')
    expect(document.querySelector('[role="tooltip"] .chart-tooltip-row')?.textContent).toBe('Kp7-')
    expect(document.querySelector('[role="tooltip"] .chart-tooltip-row + .chart-tooltip-row')?.textContent).toBe('NOAA ScaleG3 (Strong)')
  })

  for (const name of Object.keys(vuePanels) as PanelName[]) {
    test.skipIf(name === 'visible-planets')(`${name}: missing data renders a safe fallback`, () => {
      const wrapper = mountPanel(name, null)
      expect(wrapper.find('section.card').exists()).toBe(true)
      const text = wrapper.text()
      expect(
        text.includes('Data not available yet.')
        || text.includes('No hourly forecast available'),
      ).toBe(true)
    })

    test(`${name}: malformed data does not throw`, () => {
      expect(() => mountPanel(name, [])).not.toThrow()
    })
  }

  for (const [name, fixture] of Object.entries(goodFixtures) as Array<[PanelName, { data: unknown; expectedText: string }]>) {
    if (!(name in vuePanels)) continue
    test(`${name}: renders representative good data`, () => {
      const wrapper = mountPanel(name, fixture.data)
      expect(wrapper.text()).toContain(fixture.expectedText)
    })
  }

})
