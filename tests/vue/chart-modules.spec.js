import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import {
  renderNightSkyChart,
  renderNightSkyWindow,
  cloudColor,
} from '../../src/components/panels/night-forecast-chart.js'
import { calcVectorWindShear, metersPerSecondToMph } from '../../src/formatters/upper-air-wind.formatter.js'
import {
  renderStandaloneMetric,
  renderStandaloneMetricWindow,
  transparencyNumeric,
  transparencyColorForValue,
  seeingNumeric,
  seeingTooltip,
  seeingTooltipForValue,
  seeingColorForValue,
  dewSpreadColor,
  windSpeedColor,
  jetSpeedColor,
  windShearColor,
} from '../../src/components/panels/metric-chart.js'

const transparencyMetric = {
  type: 'transparency',
  title: 'Atmosphere Transparency',
  yLabel: 'Extinction',
  min: 0.2,
  max: 1.2,
  ticks: [{ value: 0.2, label: '0.2' }],
  legendTitle: 'Transparency',
  legendLeft: 'Exceptional',
  legendRight: 'Poor',
  gradient: [{ offset: '0%', color: '#061160' }],
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-01-01T12:00:00Z'))
})

afterEach(() => {
  vi.useRealTimers()
})

describe('night forecast chart', () => {
  test('renders a fallback when there are no valid hours', () => {
    const result = renderNightSkyChart([
      { time: 'not-a-date', cloudCoverHigh: 20 },
    ])

    expect(result.className).toBe('muted')
    expect(result.textContent).toBe('No hourly forecast available.')
  })

  test('navigation reaches the previous and next boundaries', () => {
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'))
    const hours = Array.from({ length: 48 }, (_, index) => ({
      time: new Date(Date.UTC(2026, 0, 1, index)).toISOString(),
      cloudCoverHigh: index,
      cloudCoverMid: index,
      cloudCoverLow: index,
      isDay: index % 24 >= 6 && index % 24 < 18,
    }))

    const wrapper = renderNightSkyChart(hours)
    const previous = wrapper.querySelector('[aria-label="Previous 24 hours"]')
    const next = wrapper.querySelector('[aria-label="Next 24 hours"]')

    expect(previous.disabled).toBe(true)
    next.click()
    expect(previous.disabled).toBe(false)
  })

  test('renders the 24-hour SVG window with high, middle, and low rows', () => {
    const start = Date.parse('2026-01-01T00:00:00Z')
    const chart = renderNightSkyWindow([
      {
        time: new Date(start).toISOString(),
        cloudCoverHigh: 10,
        cloudCoverMid: 40,
        cloudCoverLow: 70,
        isDay: false,
      },
    ], start)

    expect(chart.tagName.toLowerCase()).toBe('svg')
    expect(chart.querySelectorAll('rect.night-cell')).toHaveLength(3)
  })

  test('cloud colors handle missing and boundary values', () => {
    expect(cloudColor(NaN, true)).toBe('#343b50')
    expect(cloudColor(0, true)).toBe('rgb(255, 242, 0)')
    expect(cloudColor(100, false)).toBe('#9595a7')
  })
})

describe('metric chart', () => {
  test('calculates vector wind shear from speed and direction', () => {
    expect(calcVectorWindShear(10, 0, 10, 0)).toBe(0)
    expect(calcVectorWindShear(10, 0, 10, 180)).toBeCloseTo(20, 5)
    expect(calcVectorWindShear(10, null, 10, 180)).toBeNull()
    expect(metersPerSecondToMph(10)).toBeCloseTo(22.369, 3)
  })

  test('renders a fallback when there are no valid hours', () => {
    const result = renderStandaloneMetric([
      { time: 'not-a-date', rating: 3 },
    ], transparencyMetric)

    expect(result.className).toBe('muted')
    expect(result.textContent).toBe('No hourly forecast available.')
  })

  test('navigation disables previous at the first window', () => {
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'))
    const hours = Array.from({ length: 48 }, (_, index) => ({
      time: new Date(Date.UTC(2026, 0, 1, index)).toISOString(),
      rating: 3,
    }))

    const wrapper = renderStandaloneMetric(hours, transparencyMetric)
    const previous = wrapper.querySelector('[aria-label="Previous 24 hours"]')
    const next = wrapper.querySelector('[aria-label="Next 24 hours"]')

    expect(previous.disabled).toBe(true)
    expect(next.disabled).toBe(false)
  })

  test('metric chart navigation restores the initial now window after a round trip', () => {
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'))
    const hours = Array.from({ length: 120 }, (_, index) => ({
      time: new Date(Date.UTC(2026, 0, 1, index)).toISOString(),
      rating: 3,
    }))
    const wrapper = renderStandaloneMetric(hours, transparencyMetric)
    const initialRange = wrapper.querySelector('.night-chart-range').textContent
    const previous = wrapper.querySelector('[aria-label="Previous 24 hours"]')
    const next = wrapper.querySelector('[aria-label="Next 24 hours"]')

    next.click()
    next.click()
    previous.click()
    previous.click()

    expect(wrapper.querySelector('.night-chart-range').textContent).toBe(initialRange)
    expect(previous.disabled).toBe(true)
  })

  test('interpolates transparency ratings into hourly cells', () => {
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'))
    const hours = [
      { time: '2026-01-01T00:00:00Z', rating: 1 },
      { time: '2026-01-01T02:00:00Z', rating: 5 },
    ]

    const wrapper = renderStandaloneMetric(hours, transparencyMetric)
    expect(wrapper.querySelectorAll('rect.night-cell').length).toBeGreaterThan(0)
  })

  test('interpolates seeing codes into hourly cells', () => {
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'))
    const hours = [
      { time: '2026-01-01T00:00:00Z', rating: 1 },
      { time: '2026-01-01T02:00:00Z', rating: 5 },
    ]
    const seeingMetric = {
      type: 'seeing',
      title: 'Astronomical Seeing',
      yLabel: 'Seeing',
      min: 1,
      max: 8,
      ticks: [{ value: 1, label: '<0.5"' }, { value: 8, label: '>2.5"' }],
      legendTitle: 'Seeing',
      legendLeft: 'Exceptional',
      legendRight: 'Poor',
      gradient: [{ offset: '0%', color: '#061160' }],
    }

    const wrapper = renderStandaloneMetric(hours, seeingMetric)
    expect(wrapper.querySelectorAll('rect.night-cell').length).toBeGreaterThan(0)
  })

  test('seeing current-hour outline matches the chart bar height', () => {
    vi.setSystemTime(new Date('2026-01-01T00:30:00Z'))
    const start = Date.parse('2026-01-01T00:00:00Z')
    const seeingMetric = {
      type: 'seeing',
      title: 'Astronomical Seeing',
      yLabel: 'Seeing',
      min: 0.25,
      max: 2.75,
      ticks: [{ value: 0.25, label: '<0.5″' }, { value: 2.75, label: '>2.5″' }],
      legendTitle: 'Seeing',
      legendLeft: 'Exceptional',
      legendRight: 'Poor',
      gradient: [{ offset: '0%', color: '#061160' }],
    }
    const chart = renderStandaloneMetricWindow([
      { time: '2026-01-01T00:00:00Z', seeing: 0.5 },
    ], start, seeingMetric)
    const bar = chart.querySelector('rect.night-cell')
    const currentHour = chart.querySelector('rect.night-current-hour')

    expect(currentHour).not.toBeNull()
    expect(currentHour.getAttribute('y')).toBe(bar.getAttribute('y'))
    expect(currentHour.getAttribute('height')).toBe(bar.getAttribute('height'))
  })

  test('metric helpers handle numeric boundaries and missing values', () => {
    expect(transparencyNumeric(1)).toBe(0.2)
    expect(transparencyNumeric(8)).toBe(1.1)
    expect(transparencyColorForValue(NaN)).toBe('#343b50')
    expect(seeingNumeric(1)).toBe(0.25)
    expect(seeingNumeric(8)).toBe(2.75)
    expect(seeingTooltip(1)).toBe('< 0.5″ (Exceptional)')
    expect(seeingTooltip(8)).toBe('> 2.5″ (Poor)')
    expect(seeingTooltipForValue(1.25)).toBe('1.25″ – 1.5″ (Moderate)')
    expect(seeingColorForValue(NaN)).toBe('#343b50')
    expect(dewSpreadColor(NaN)).toBe('#343b50')
    expect(windSpeedColor(NaN)).toBe('#343b50')
    expect(jetSpeedColor(NaN)).toBe('#343b50')
    expect(windShearColor(NaN)).toBe('#343b50')
  })
})
