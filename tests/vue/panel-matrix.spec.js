import { afterEach, describe, expect, test } from 'vitest'
import { mount } from '@vue/test-utils'
import { vuePanels } from '../../src/components/panels/index.js'

const wrappers = []

afterEach(() => {
  for (const wrapper of wrappers) wrapper.unmount()
  wrappers.length = 0
})

function mountPanel(name, data) {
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

const goodFixtures = {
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
    expectedText: 'Mars',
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
        rating: 3,
      }],
    },
    expectedText: 'Atmosphere Transparency',
  },
  'astronomical-seeing': {
    data: {
      forecast: [{
        time: '2026-01-01T12:00:00Z',
        rating: 3,
      }],
    },
    expectedText: 'Astronomical Seeing',
  },
  'dew-point': {
    data: {
      forecast: [{
        time: '2026-01-01T12:00:00Z',
        spreadC: 5,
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
      }],
    },
    expectedText: 'Jet Stream Speed',
  },
  'vector-wind-shear': {
    data: {
      forecast: [{
        time: '2026-01-01T12:00:00Z',
        speed: 25,
      }],
    },
    expectedText: 'Vector Wind Shear',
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
    expectedText: '24-hour',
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
  'moon-timeline': {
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
    expectedText: 'Waxing Crescent',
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
  test('chart panels expose title information tooltips', () => {
    for (const name of ['night-forecast', 'transparency', 'dew-point', 'wind']) {
      const fixture = goodFixtures[name]
      const wrapper = mountPanel(name, fixture.data)
      expect(wrapper.find('.panel-title-info').attributes('title')).toBeTruthy()
    }
  })

  for (const name of Object.keys(vuePanels)) {
    test(`${name}: missing data renders a safe fallback`, () => {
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

  for (const [name, fixture] of Object.entries(goodFixtures)) {
    test(`${name}: renders representative good data`, () => {
      const wrapper = mountPanel(name, fixture.data)
      expect(wrapper.text()).toContain(fixture.expectedText)
    })
  }
})
