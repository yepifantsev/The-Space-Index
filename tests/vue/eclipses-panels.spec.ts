import { afterEach, describe, expect, test } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import { nextTick } from 'vue'
import SolarEclipsesPanel from '../../src/components/panels/SolarEclipsesPanel.vue'
import MoonEclipsesPanel from '../../src/components/panels/MoonEclipsesPanel.vue'
import type {
  FormattedEclipsesData,
  LocalSolarEclipseItem,
  LocalLunarEclipseItem,
} from '../../src/formatters/eclipses.formatter'

const wrappers: VueWrapper[] = []

afterEach(() => {
  for (const w of wrappers) w.unmount()
  wrappers.length = 0
})

function makeSolar(
  kind: LocalSolarEclipseItem['kind'],
  max: string,
  xMax = 0.25,
  yMax = -0.5,
): LocalSolarEclipseItem {
  const hasCentral = kind === 'total' || kind === 'annular'
  return {
    kind,
    obscurationPct: kind === 'total' ? 100 : kind === 'annular' ? 92.4 : 41.2,
    start: '2028-01-26T13:20:00Z',
    totalBegin: hasCentral ? '2028-01-26T14:18:00Z' : null,
    max,
    totalEnd: hasCentral ? '2028-01-26T14:24:00Z' : null,
    end: '2028-01-26T15:28:00Z',
    peakSunAltitudeDeg: 21.7,
    peakSunAzimuthDeg: 135,
    moonToSunRadiusRatio: 0.95,
    pathAngleDeg: -157,
    path: [
      { label: 'start', time: '2028-01-26T13:20:00Z', xSolarRadii: -1.6, ySolarRadii: -0.9, sunAltitudeDeg: 15 },
      { label: 'mid-1', time: '2028-01-26T13:50:00Z', xSolarRadii: -0.7, ySolarRadii: -0.7, sunAltitudeDeg: 18 },
      { label: 'max', time: max, xSolarRadii: xMax, ySolarRadii: yMax, sunAltitudeDeg: 21.7 },
      { label: 'mid-2', time: '2028-01-26T14:55:00Z', xSolarRadii: 0.9, ySolarRadii: -0.2, sunAltitudeDeg: 24 },
      { label: 'end', time: '2028-01-26T15:28:00Z', xSolarRadii: 1.7, ySolarRadii: 0.2, sunAltitudeDeg: 26 },
    ],
  }
}

function makeLunar(
  kind: LocalLunarEclipseItem['kind'],
  max: string,
  overrides: Partial<LocalLunarEclipseItem> = {},
): LocalLunarEclipseItem {
  const hasPartial = kind === 'partial' || kind === 'total'
  const hasTotal = kind === 'total'
  return {
    kind,
    obscuration: hasTotal ? 100 : hasPartial ? 35 : 0,
    penumbralBegin: '2027-02-20T21:11:00Z',
    partialBegin: hasPartial ? '2027-02-20T22:15:00Z' : null,
    totalBegin: hasTotal ? '2027-02-20T23:00:00Z' : null,
    max,
    totalEnd: hasTotal ? '2027-02-20T23:24:00Z' : null,
    partialEnd: hasPartial ? '2027-02-21T00:09:00Z' : null,
    penumbralEnd: '2027-02-21T01:13:00Z',
    peakMoonAltitudeDeg: 45,
    peakMoonAzimuthDeg: 110,
    visibleAtStart: true,
    visibleAtMax: true,
    visibleAtEnd: true,
    umbraToMoonRadiusRatio: 2.6,
    penumbraToMoonRadiusRatio: 4.6,
    pathAngleDeg: 20,
    path: [
      { label: 'start', time: '2027-02-20T21:11:00Z', xMoonRadii: -3.5, yMoonRadii: -1.8, moonAltitudeDeg: 10 },
      { label: 'mid-1', time: '2027-02-20T22:11:00Z', xMoonRadii: -1.8, yMoonRadii: -1.4, moonAltitudeDeg: 28 },
      { label: 'max', time: max, xMoonRadii: -1.2, yMoonRadii: 1.5, moonAltitudeDeg: 45 },
      { label: 'mid-2', time: '2027-02-21T00:12:00Z', xMoonRadii: 1.5, yMoonRadii: -0.6, moonAltitudeDeg: 55 },
      { label: 'end', time: '2027-02-21T01:13:00Z', xMoonRadii: 3.4, yMoonRadii: 0.4, moonAltitudeDeg: 62 },
    ],
    ...overrides,
  }
}

function mountSolar(data: FormattedEclipsesData | null) {
  const w = mount(SolarEclipsesPanel, {
    props: { source: { name: 'solar-eclipses', title: 'Solar Eclipses', data } },
  })
  wrappers.push(w)
  return w
}

function mountLunar(data: FormattedEclipsesData | null) {
  const w = mount(MoonEclipsesPanel, {
    props: { source: { name: 'moon-eclipses', title: 'Lunar Eclipses', data } },
  })
  wrappers.push(w)
  return w
}

describe('SolarEclipsesPanel', () => {
  test('paginates across partial, annular, and total eclipses and resets on shorter list', async () => {
    const w = mountSolar({
      location: { lat: 30.1, lon: -81.62 },
      solar: [
        makeSolar('partial', '2028-01-26T14:21:00Z'),
        makeSolar('annular', '2029-01-14T16:45:00Z'),
        makeSolar('total', '2031-11-14T18:00:00Z'),
      ],
      lunar: [],
    })

    const prev = w.get('[aria-label="Previous solar eclipse"]')
    const next = w.get('[aria-label="Next solar eclipse"]')

    expect(w.get('.night-chart-range').text()).toContain('(1 of 3)')
    expect(prev.attributes('disabled')).toBeDefined()
    expect(w.text()).toContain('Partial Solar Eclipse')
    expect(w.text()).not.toContain('Annularity begins')
    expect(w.text()).not.toContain('Totality begins')

    await next.trigger('click')
    expect(w.get('.night-chart-range').text()).toContain('(2 of 3)')
    expect(w.text()).toContain('Annular Solar Eclipse')
    expect(w.text()).toContain('Annularity begins')
    expect(w.text()).toContain('Annularity ends')

    await next.trigger('click')
    expect(w.get('.night-chart-range').text()).toContain('(3 of 3)')
    expect(next.attributes('disabled')).toBeDefined()
    expect(w.text()).toContain('Total Solar Eclipse')
    expect(w.text()).toContain('Totality begins')
    expect(w.text()).toContain('Totality ends')

    await prev.trigger('click')
    expect(w.get('.night-chart-range').text()).toContain('(2 of 3)')

    // Shrinking the list resets selectedIndex to 0
    await w.setProps({
      source: {
        name: 'solar-eclipses',
        title: 'Solar Eclipses',
        data: { location: null, solar: [makeSolar('partial', '2028-01-26T14:21:00Z')], lunar: [] },
      },
    })
    await nextTick()
    expect(w.get('.night-chart-range').text()).toContain('(1 of 1)')
  })

  test('projects Moon silhouette coordinates and radius proportionally in SVG', () => {
    // SVG_SIZE = 136 -> CENTER = 68, SUN_RADIUS = 24
    const w = mountSolar({
      location: null,
      solar: [makeSolar('partial', '2028-01-26T14:21:00Z', 0.5, -0.25)],
      lunar: [],
    })
    const circles = w.findAll('svg circle')
    // Circle 0: Sun (68, 68, r=24), Circle 1: Moon max (68 + 0.5*24 = 80, 68 - (-0.25)*24 = 74, r=24*0.95)
    expect(Number(circles[0]?.attributes('cx'))).toBe(68)
    expect(Number(circles[0]?.attributes('r'))).toBe(24)
    expect(Number(circles[1]?.attributes('cx'))).toBeCloseTo(80, 1)
    expect(Number(circles[1]?.attributes('cy'))).toBeCloseTo(74, 1)
    expect(Number(circles[1]?.attributes('r'))).toBeCloseTo(24 * 0.95, 2)
  })

  test('renders empty state when no solar eclipses are available', () => {
    const w = mountSolar({ location: null, solar: [], lunar: [] })
    expect(w.text()).toContain('No upcoming local solar eclipses found.')
    expect(w.find('.night-chart-controls').exists()).toBe(false)
  })
})

describe('MoonEclipsesPanel', () => {
  test('renders conditional contacts and visibility notes for penumbral, partial, and total eclipses', async () => {
    const w = mountLunar({
      location: { lat: 30.1, lon: -81.62 },
      solar: [],
      lunar: [
        makeLunar('penumbral', '2027-02-20T23:12:00Z', {
          visibleAtStart: false,
          visibleAtMax: false,
          visibleAtEnd: true,
        }),
        makeLunar('partial', '2028-01-12T04:13:00Z'),
        makeLunar('total', '2029-06-26T03:22:00Z'),
      ],
    })

    const next = w.get('[aria-label="Next lunar eclipse"]')

    expect(w.text()).toContain('Penumbral Lunar Eclipse')
    expect(w.text()).toContain('Visible at end')
    expect(w.text()).not.toContain('Partial begins')
    expect(w.text()).not.toContain('Totality begins')

    await next.trigger('click')
    expect(w.text()).toContain('Partial Lunar Eclipse')
    expect(w.text()).toContain('Entire eclipse visible')
    expect(w.text()).toContain('Partial begins')
    expect(w.text()).not.toContain('Totality begins')

    await next.trigger('click')
    expect(w.text()).toContain('Total Lunar Eclipse')
    expect(w.text()).toContain('Totality begins')
    expect(w.text()).toContain('Totality ends')
  })

  test('projects Earth shadow circles and valid quadratic curve path even on central eclipses', () => {
    // Central eclipse where shadow offset at max is (0, 0) -> tests rLen === 0 fallback without NaN
    const w = mountLunar({
      location: null,
      solar: [],
      lunar: [
        makeLunar('total', '2029-06-26T03:22:00Z', {
          path: [
            { label: 'start', time: '2029-06-26T01:00:00Z', xMoonRadii: -3, yMoonRadii: 0, moonAltitudeDeg: 40 },
            { label: 'max', time: '2029-06-26T03:22:00Z', xMoonRadii: 0, yMoonRadii: 0, moonAltitudeDeg: 50 },
            { label: 'end', time: '2029-06-26T05:40:00Z', xMoonRadii: 3, yMoonRadii: 0, moonAltitudeDeg: 42 },
          ],
        }),
      ],
    })

    const circles = w.findAll('svg circle')
    // Circle 0: Moon (r=24), Circle 1: Penumbra (r=24*4.6), Circle 2: Umbra (r=24*2.6)
    expect(Number(circles[0]?.attributes('r'))).toBe(24)
    expect(Number(circles[1]?.attributes('r'))).toBeCloseTo(24 * 4.6, 1)
    expect(Number(circles[2]?.attributes('r'))).toBeCloseTo(24 * 2.6, 1)

    const d = w.get('svg path[marker-end]').attributes('d') ?? ''
    expect(d).toMatch(/^M [\d.-]+ [\d.-]+ Q [\d.-]+ [\d.-]+ [\d.-]+ [\d.-]+$/)
    expect(d).not.toContain('NaN')
  })

  test('renders empty state when no lunar eclipses are available', () => {
    const w = mountLunar({ location: null, solar: [], lunar: [] })
    expect(w.text()).toContain('No upcoming local lunar eclipses found.')
    expect(w.find('.night-chart-controls').exists()).toBe(false)
  })
})
