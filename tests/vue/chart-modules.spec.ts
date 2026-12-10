import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { requireDefined } from '../helpers/required'
import {
  renderNightSkyChart,
  renderNightSkyWindow,
  cloudColor,
} from '../../src/utils/night-forecast-chart'
import {
  calcVectorWindShear,
  formatRaw as formatUpperAirWindRaw,
  metersPerSecondToMph,
} from '../../src/formatters/upper-air-wind.formatter'
import { formatRaw as formatTransparencyRaw } from '../../src/formatters/transparency.formatter'
import { formatRaw as formatDewPointRaw } from '../../src/formatters/dew-point.formatter'
import {
  renderStandaloneMetric,
  renderStandaloneMetricWindow,
  transparencyColorForValue,
  seeingNumeric,
  seeingTooltip,
  seeingTooltipForValue,
  seeingColorForValue,
  dewSpreadColor,
  windSpeedColor,
  jetSpeedColor,
  windShearColor,
  type MetricChartConfig,
} from '../../src/utils/metric-chart'

const transparencyMetric = {
  type: 'transparency',
  title: 'Atmospheric Transparency',
  yLabel: 'Extinction',
  min: 0.2,
  max: 1.2,
  ticks: [{ value: 0.2, label: '0.2' }],
  legendTitle: 'Transparency',
  legendLeft: 'Exceptional',
  legendRight: 'Poor',
  gradient: [{ offset: '0%', color: '#061160' }],
} satisfies MetricChartConfig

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

    const tooltip = { hide: vi.fn() }
    const wrapper = renderNightSkyChart(hours, tooltip)
    const previous = wrapper.querySelector<HTMLButtonElement>('[aria-label="Previous 24 hours"]')
    const next = wrapper.querySelector<HTMLButtonElement>('[aria-label="Next 24 hours"]')

    expect(previous).not.toBeNull()
    expect(next).not.toBeNull()
    expect(previous!.disabled).toBe(true)
    tooltip.hide.mockClear()
    next!.click()
    expect(previous!.disabled).toBe(false)
    expect(tooltip.hide).toHaveBeenCalledOnce()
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
    expect(chart.querySelector('title')).toBeNull()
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

  test.each([
    ['jet' as const, 'Upper wind', { speed: 30, speed250: 30, speed300: 25 }, 'Wind Speed (250 hPa): 30 mph\nWind Speed (300 hPa): 25 mph'],
    ['shear' as const, undefined, { speed: 25, speed250: 20, dir250: 240, speed500: 10, dir500: 220 }, 'Custom chart: 25 mph\nWind Speed (250 hPa): 20 mph\nWind Direction (250 hPa): WSW\nWind Speed (500 hPa): 10 mph\nWind Direction (500 hPa): SW'],
    ['dew' as const, 'Spread', { spreadC: 5, temperatureC: 20, dewPointC: 15 }, 'Spread: 9 °F\nTemperature: 68 °F\nDew Point: 59 °F'],
    ['seeing' as const, 'Star blur', { seeing: 1.25 }, 'Star blur: 1.25″'],
    ['wind' as const, 'Ground wind', { speed: 10 }, 'Ground wind: 10 mph'],
  ])('%s uses configured tooltip wording rather than a hardcoded metric label', (type, tooltipLabel, reading, expected) => {
    const time = '2026-01-01T12:00:00Z'
    const chart = renderStandaloneMetricWindow([{ time, ...reading }], Date.parse(time), {
      ...transparencyMetric,
      type,
      title: 'Custom chart',
      tooltipLabel,
      min: 0,
      max: 100,
    })

    expect(chart.getAttribute('aria-label')).toBe('Custom chart forecast.')
    expect(chart.querySelector('rect.night-cell')?.getAttribute('aria-label')).toBe(expected)
  })

  test('dew point formatting preserves temperature and dew point for tooltip rows', () => {
    const formatted = formatDewPointRaw({
      hourly: {
        time: ['2026-01-01T12:00:00Z'],
        temperature_2m: [20],
        dew_point_2m: [15],
      },
    }, new Date('2026-01-01T12:00:00Z'))

    expect(formatted.forecast[0]).toEqual({
      time: '2026-01-01T12:00:00Z',
      spreadC: 5,
      temperatureC: 20,
      dewPointC: 15,
    })
  })

  test('upper-air formatting preserves wind speeds and directions for tooltips', () => {
    const formatted = formatUpperAirWindRaw({
      hourly: {
        time: ['2026-01-01T12:00:00Z'],
        wind_speed_250hPa: [20],
        wind_speed_300hPa: [18],
        wind_speed_500hPa: [10],
        wind_direction_250hPa: [240],
        wind_direction_500hPa: [220],
      },
    }, new Date('2026-01-01T12:00:00Z'))

    expect(formatted.forecast[0]).toEqual({
      time: '2026-01-01T12:00:00Z',
      speed: metersPerSecondToMph(20),
      speed250: metersPerSecondToMph(20),
      speed300: metersPerSecondToMph(18),
    })
    expect(formatted.shearForecast[0]).toEqual({
      time: '2026-01-01T12:00:00Z',
      speed: metersPerSecondToMph(calcVectorWindShear(20, 240, 10, 220)),
      speed250: metersPerSecondToMph(20),
      speed500: metersPerSecondToMph(10),
      dir250: 240,
      dir500: 220,
    })
  })

  test('navigation disables previous at the first window', () => {
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'))
    const hours = Array.from({ length: 48 }, (_, index) => ({
      time: new Date(Date.UTC(2026, 0, 1, index)).toISOString(),
      extinction: 0.45,
    }))

    const wrapper = renderStandaloneMetric(hours, transparencyMetric)
    const previous = wrapper.querySelector<HTMLButtonElement>('[aria-label="Previous 24 hours"]')
    const next = wrapper.querySelector<HTMLButtonElement>('[aria-label="Next 24 hours"]')

    expect(previous).not.toBeNull()
    expect(next).not.toBeNull()
    expect(previous!.disabled).toBe(true)
    expect(next!.disabled).toBe(false)
  })

  test('metric chart navigation restores the initial now window after a round trip', () => {
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'))
    const hours = Array.from({ length: 120 }, (_, index) => ({
      time: new Date(Date.UTC(2026, 0, 1, index)).toISOString(),
      extinction: 0.45,
    }))
    const wrapper = renderStandaloneMetric(hours, transparencyMetric)
    const initialRange = wrapper.querySelector('.night-chart-range')?.textContent
    const previous = wrapper.querySelector<HTMLButtonElement>('[aria-label="Previous 24 hours"]')
    const next = wrapper.querySelector<HTMLButtonElement>('[aria-label="Next 24 hours"]')

    expect(previous).not.toBeNull()
    expect(next).not.toBeNull()
    next!.click()
    next!.click()
    previous!.click()
    previous!.click()

    expect(wrapper.querySelector('.night-chart-range')?.textContent).toBe(initialRange)
    expect(previous!.disabled).toBe(true)
  })

  test('rounds tooltip readings to their display precision while preserving bar values', () => {
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'))
    const { forecast } = formatTransparencyRaw({
      init: '2026010100',
      dataseries: [
        { timepoint: 0, transparency: 1 },
        { timepoint: 3, transparency: 4 },
      ],
      airQuality: {
        hourly: {
          time: ['2026-01-01T01:00'],
          aerosol_optical_depth: [0.206],
          dust: [12.4],
          pm2_5: [6.7],
        },
      },
    }, new Date())

    const wrapper = renderStandaloneMetric(
      forecast.map((point) => ({ ...point })),
      transparencyMetric,
    )
    const bars = wrapper.querySelectorAll('rect.night-cell')
    expect(bars).toHaveLength(4)
    const firstBar = requireDefined(bars.item(0) ?? undefined)
    const secondBar = requireDefined(bars.item(1) ?? undefined)
    expect(secondBar.getAttribute('aria-label')?.split('\n')).toEqual([
      'Transparency: 0.44 mag / air mass',
      'AOD (550 nm): 0.21',
      'Dust: 12 μg/m³',
      'Smoke/PM2.5: 7 μg/m³',
    ])
    expect(firstBar.getAttribute('aria-label')?.split('\n')).toEqual([
      'Transparency: 0.25 mag / air mass',
      'AOD (550 nm): No data',
      'Dust: No data',
      'Smoke/PM2.5: No data',
    ])
    const firstForecast = requireDefined(forecast[0])
    const secondForecast = requireDefined(forecast[1])
    const chart = renderStandaloneMetricWindow([
      { ...secondForecast, extinction: secondForecast.baseExtinction },
    ], Date.parse(firstForecast.time), transparencyMetric)
    expect(Number(secondBar.getAttribute('height'))).toBeGreaterThan(
      Number(chart.querySelector('rect.night-cell')?.getAttribute('height')),
    )
    expect(Number(secondBar.getAttribute('height'))).toBeCloseTo(
      (secondForecast.extinction - transparencyMetric.min) / (transparencyMetric.max - transparencyMetric.min) * 190,
      10,
    )
  })

  test('tooltip readings preserve zero values and handle missing or non-finite values', () => {
    const start = Date.parse('2026-01-01T00:00:00Z')
    const chart = renderStandaloneMetricWindow([
      { time: '2026-01-01T00:00:00Z', extinction: 0.5, aerosolOpticalDepth: 0, dust: 0, pm25: 0 },
      { time: '2026-01-01T01:00:00Z', extinction: null, aerosolOpticalDepth: null, dust: NaN, pm25: Infinity },
    ], start, transparencyMetric)
    const bars = [...chart.querySelectorAll('rect.night-cell')]
    expect(requireDefined(bars[0]).getAttribute('aria-label')?.split('\n')).toEqual([
      'Transparency: 0.50 mag / air mass',
      'AOD (550 nm): 0.00',
      'Dust: 0 μg/m³',
      'Smoke/PM2.5: 0 μg/m³',
    ])
    expect(requireDefined(bars[1]).getAttribute('aria-label')?.split('\n')).toEqual([
      'Transparency: No data',
      'AOD (550 nm): No data',
      'Dust: No data',
      'Smoke/PM2.5: No data',
    ])
  })

  test('interpolates seeing codes into hourly cells', () => {
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'))
    const hours = [
      { time: '2026-01-01T00:00:00Z', rating: 1 },
      { time: '2026-01-01T02:00:00Z', rating: 5 },
    ]
    const seeingMetric: MetricChartConfig = {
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

  test.each([
    ['transparency', { extinction: 0.6 }],
    ['seeing', { seeing: 1.5 }],
    ['dew', { spreadC: 5 }],
    ['jet', { speed: 50 }],
    ['shear', { speed: 25 }],
    ['wind', { speed: 10 }],
  ] as const)('current-hour outline shares %s value mapping with its chart bar', (type, reading) => {
    const time = '2026-01-01T12:00:00Z'
    const chart = renderStandaloneMetricWindow([
      { time, ...reading },
    ], Date.parse(time), {
      ...transparencyMetric,
      type,
      min: 0,
      max: 100,
    })
    const bar = chart.querySelector('rect.night-cell')
    const currentHour = chart.querySelector('rect.night-current-hour')

    expect(bar).not.toBeNull()
    expect(currentHour).not.toBeNull()
    expect(currentHour!.getAttribute('y')).toBe(bar!.getAttribute('y'))
    expect(currentHour!.getAttribute('height')).toBe(bar!.getAttribute('height'))
  })

  test('metric helpers handle numeric boundaries and missing values', () => {
    expect(transparencyColorForValue(NaN)).toBe('#343b50')
    expect(seeingNumeric(1)).toBe(0.25)
    expect(seeingNumeric(8)).toBe(2.75)
    expect(seeingNumeric(undefined)).toBeNull()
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