import { h } from '../h'
import { METRIC_COLORS, type MetricGradientStop } from '../constants/metric-chart'
import {
  bindChartTooltip,
  formatChartValue,
  formatEasternClock,
  formatEasternNavigation,
  svgElement,
  type ChartTooltipController,
  type TooltipRow,
} from './panel-helpers'
import { transparencyTooltipRows } from '../formatters/transparency.formatter.ts'
import { dewTooltipRows } from '../formatters/dew-point.formatter.ts'
import { jetTooltipRows, vectorShearTooltipRows } from '../formatters/upper-air-wind.formatter.ts'

export type { MetricGradientStop } from '../constants/metric-chart'

export type MetricType = 'transparency' | 'seeing' | 'dew' | 'jet' | 'shear' | 'wind'


/* Metric interfaces */

export interface MetricTick {
  value: number
  label: string
}

export interface MetricChartConfig {
  type: MetricType
  title: string
  tooltipLabel?: string
  yLabel: string
  min?: number
  max: number
  ticks: MetricTick[]
  gradient: readonly MetricGradientStop[]
  legendTitle: string
  legendLeft: string
  legendRight: string
}

export interface MetricHourPoint {
  time: string
  extinction?: number | null
  seeing?: number | null
  rating?: number | null
  spreadC?: number | null
  temperatureC?: number | null
  dewPointC?: number | null
  speed250?: number | null
  speed300?: number | null
  speed500?: number | null
  dir250?: number | null
  dir500?: number | null
  speed?: number | null
  aerosolOpticalDepth?: number | null
  dust?: number | null
  pm25?: number | null
}

const SEEING_VALUES = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 2.75] as const
const COLOR_START = [6, 22, 70] as const
const COLOR_END = [170, 170, 170] as const


/* Metric chart helper functions */

function interpolateMetricColor(value: number, min: number, max: number, exponent: number): string {
  const normalized = Math.max(0, Math.min(1, (value - min) / (max - min)))
  const amount = normalized ** exponent
  const channels = COLOR_START.map((channel, index) => {
    const endChannel = COLOR_END[index]
    if (endChannel === undefined) throw new Error('Metric color palettes must have matching channels')
    return Math.round(channel + (endChannel - channel) * amount)
  })
  return `rgb(${channels.join(', ')})`
}

export function transparencyColorForValue(value: number | null | undefined): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return METRIC_COLORS.empty
  return interpolateMetricColor(value, 0.2, 1.2, 1.3)
}

export function seeingNumeric(rating: number | string | null | undefined): number | null {
  const numericRating = Number(rating)
  if (!Number.isFinite(numericRating)) return null
  const index = Math.max(0, Math.min(SEEING_VALUES.length - 1, Math.round(numericRating) - 1))
  const value = SEEING_VALUES[index]
  if (value === undefined) throw new RangeError(`Invalid seeing rating: ${rating}`)
  return value
}

export function seeingTooltip(code: number | null | undefined): string {
  if (typeof code !== 'number' || !Number.isFinite(code)) return 'No data'
  const descriptions = [
    { range: '< 0.5″', quality: 'Exceptional' },
    { range: '0.5″ – 0.75″', quality: 'Very good' },
    { range: '0.75″ – 1.0″', quality: 'Good' },
    { range: '1.0″ – 1.25″', quality: 'Fair' },
    { range: '1.25″ – 1.5″', quality: 'Moderate' },
    { range: '1.5″ – 2.0″', quality: 'Poor' },
    { range: '2.0″ – 2.5″', quality: 'Poor' },
    { range: '> 2.5″', quality: 'Poor' },
  ]
  const index = Math.max(0, Math.min(7, Math.round(code) - 1))
  const description = descriptions[Math.max(0, Math.min(7, index))]
  if (!description) throw new RangeError(`Invalid seeing code: ${code}`)
  return `${description.range} (${description.quality})`
}

export function seeingTooltipForValue(value: number | null | undefined): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 'No data'
  let closestIndex = 0
  const firstValue = SEEING_VALUES[0]
  if (firstValue === undefined) throw new Error('Seeing values must not be empty')
  let closestValue: number = firstValue
  for (let index = 1; index < SEEING_VALUES.length; index += 1) {
    const candidate = SEEING_VALUES[index]
    if (candidate === undefined) throw new Error(`Missing seeing value at index ${index}`)
    if (Math.abs(candidate - value) < Math.abs(closestValue - value)) {
      closestIndex = index
      closestValue = candidate
    }
  }
  return seeingTooltip(closestIndex + 1)
}

export function seeingColorForValue(value: number | null | undefined): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return METRIC_COLORS.empty
  return interpolateMetricColor(value, 0.25, 2.75, 1.5)
}

export function dewSpreadColor(fahrenheit: number | null | undefined): string {
  if (typeof fahrenheit !== 'number' || !Number.isFinite(fahrenheit)) return METRIC_COLORS.empty
  if (fahrenheit > 12) return METRIC_COLORS.navy
  if (fahrenheit >= 8) return METRIC_COLORS.blue
  if (fahrenheit >= 5) return METRIC_COLORS.sky
  if (fahrenheit >= 2) return METRIC_COLORS.amber
  return METRIC_COLORS.coral
}

export function windSpeedColor(mph: number | null | undefined): string {
  if (typeof mph !== 'number' || !Number.isFinite(mph)) return METRIC_COLORS.empty
  if (mph <= 5) return METRIC_COLORS.navy
  if (mph <= 8) return METRIC_COLORS.blue
  if (mph <= 11) return METRIC_COLORS.sky
  if (mph <= 14) return METRIC_COLORS.amber
  return METRIC_COLORS.coral
}

export function jetSpeedColor(mph: number | null | undefined): string {
  if (typeof mph !== 'number' || !Number.isFinite(mph)) return METRIC_COLORS.empty
  if (mph < 45) return METRIC_COLORS.navy
  if (mph < 56) return METRIC_COLORS.blue
  if (mph < 67) return METRIC_COLORS.sky
  if (mph < 78) return METRIC_COLORS.amber
  return METRIC_COLORS.coral
}

export function windShearColor(mph: number | null | undefined): string {
  if (typeof mph !== 'number' || !Number.isFinite(mph)) return METRIC_COLORS.empty
  if (mph < 22) return METRIC_COLORS.navy
  if (mph < 45) return METRIC_COLORS.blue
  if (mph < 67) return METRIC_COLORS.sky
  if (mph < 90) return METRIC_COLORS.amber
  return METRIC_COLORS.coral
}

function metricValueForHour(hour: MetricHourPoint, type: MetricType): number | null {
  const rawValue = type === 'transparency'
    ? Number(hour.extinction)
    : type === 'seeing'
      ? Number(hour.seeing)
      : type === 'dew'
        ? Number(hour.spreadC)
        : Number(hour.speed)
  const value = type === 'dew' ? rawValue * 9 / 5 : rawValue
  return Number.isFinite(value) ? value : null
}

function metricColorForValue(value: number, type: MetricType): string {
  if (type === 'transparency') return transparencyColorForValue(value)
  if (type === 'seeing') return seeingColorForValue(value)
  if (type === 'dew') return dewSpreadColor(value)
  if (type === 'jet') return jetSpeedColor(value)
  if (type === 'shear') return windShearColor(value)
  return windSpeedColor(value)
}

/**
 * Renders a standalone metric window as an SVG element.
 * @param hours - Array of metric hour points.
 * @param start - Start time in milliseconds.
 * @param metric - Metric chart configuration.
 * @param tooltip - Tooltip controller.
 * @returns SVG element representing the metric chart.
 */
export function renderStandaloneMetricWindow(
  hours: MetricHourPoint[],
  start: number,
  metric: MetricChartConfig,
  tooltip: ChartTooltipController = {},
): SVGSVGElement {
  const width = 400
  const height = 280
  const left = 58
  const right = 396
  const top = 10
  const bottom = 200
  const plotHeight = bottom - top
  const end = start + 24 * 60 * 60 * 1000
  const x = (time: number) => left + ((time - start) / (end - start)) * (right - left)
  const min = typeof metric.min === 'number' && Number.isFinite(metric.min) ? metric.min : 0
  const max = Number.isFinite(metric.max) && metric.max > min ? metric.max : min + 1
  const y = typeof metric.min === 'number' && Number.isFinite(metric.min)
    ? (value: number) => bottom - ((Math.max(min, Math.min(max, value)) - min) / (max - min)) * plotHeight
    : (value: number) => bottom - (Math.max(0, Math.min(max, value)) / max) * plotHeight
  const chart = svgElement('svg', {
    class: 'night-chart',
    viewBox: `0 0 ${width} ${height}`,
    role: 'group',
    'aria-label': `${metric.title} forecast.`,
  })

  metric.ticks.forEach((tick) => {
    const tickY = y(tick.value)
    chart.append(
      svgElement('line', { x1: left, x2: right, y1: tickY, y2: tickY, class: 'night-grid' }),
      svgElement('text', { x: left - 8, y: tickY + 4, class: 'night-tick', 'text-anchor': 'end' }, tick.label),
    )
  })
  chart.append(svgElement(
    'text',
    { x: 10, y: (top + bottom) / 2, class: 'night-axis-label', 'text-anchor': 'middle', transform: `rotate(-90 10 ${(top + bottom) / 2})` },
    metric.yLabel,
  ))

  hours.forEach((hour) => {
    const hourStart = Date.parse(hour.time)
    const value = metricValueForHour(hour, metric.type)
    if (value == null) return
    const fill = metricColorForValue(value, metric.type)

    const duration = 60 * 60 * 1000
    const barWidth = duration / (24 * 60 * 60 * 1000) * (right - left)
    const barY = y(value)
    const bar = svgElement('rect', {
      x: x(hourStart) + 1,
      y: barY,
      width: Math.max(1, barWidth - 2),
      height: bottom - barY,
      rx: 2,
      fill,
      class: 'night-cell',
    })
    const label = metric.tooltipLabel ?? metric.title
    let rows: TooltipRow[]
    if (metric.type === 'transparency') rows = transparencyTooltipRows(hour)
    else if (metric.type === 'seeing') rows = [{ label, value: formatChartValue(hour.seeing, '″') }]
    else if (metric.type === 'dew') rows = dewTooltipRows(hour, label)
    else if (metric.type === 'jet') rows = jetTooltipRows(hour)
    else if (metric.type === 'shear') rows = vectorShearTooltipRows(hour, label)
    else {
      rows = [{ label, value: formatChartValue(hour.speed, ' mph', 0) }]
    }
    bindChartTooltip(bar, tooltip, rows, hour.time)
    chart.append(bar)
  })

  const currentHourStart = Math.floor(Date.now() / (60 * 60 * 1000)) * 60 * 60 * 1000
  if (currentHourStart >= start && currentHourStart < end) {
    const currentHour = hours.find((hour) => {
      const hourStart = Date.parse(hour.time)
      return hourStart <= currentHourStart && hourStart + 60 * 60 * 1000 > currentHourStart
    })
    const currentValue = currentHour ? metricValueForHour(currentHour, metric.type) : null
    const currentBarY = currentValue == null ? bottom : y(currentValue)
    chart.append(svgElement('rect', {
      x: x(currentHourStart) + 1,
      y: currentBarY,
      width: Math.max(1, (60 * 60 * 1000 / (24 * 60 * 60 * 1000)) * (right - left) - 2),
      height: bottom - currentBarY,
      rx: 2,
      class: 'night-current-hour',
    }))
  }

  for (let i = 0; i < hours.length; i += 4) {
    const hour = hours[i]
    if (!hour) continue
    const hourStart = Date.parse(hour.time)
    chart.append(
      svgElement('line', { x1: x(hourStart), x2: x(hourStart), y1: top, y2: bottom, class: 'night-grid night-grid-vertical' }),
      svgElement('text', { x: x(hourStart), y: bottom + 18, class: 'night-time-label', 'text-anchor': 'middle' }, formatEasternClock(hourStart)),
    )
  }

  const defs = svgElement('defs')
  const gradient = svgElement('linearGradient', { id: `${metric.type}-metric-gradient`, x1: '0%', x2: '100%' })
  metric.gradient.forEach((stop) => {
    gradient.append(svgElement('stop', { offset: stop.offset, 'stop-color': stop.color }))
  })
  defs.append(gradient)
  chart.append(defs)

  const legendY = 250
  chart.append(
    svgElement('text', { x: left, y: 240, class: 'night-legend-title' }, metric.legendTitle),
    svgElement('rect', { x: left, y: legendY, width: right - left, height: 12, rx: 2, fill: `url(#${metric.type}-metric-gradient)` }),
    svgElement('text', { x: left, y: legendY + 27, class: 'night-time-label' }, metric.legendLeft),
    svgElement('text', { x: right, y: legendY + 27, class: 'night-time-label', 'text-anchor': 'end' }, metric.legendRight),
  )
  return chart
}

/**
 * Renders a standalone metric chart for the given hours and metric configuration.
 * @param hours - Array of hourly metric data points.
 * @param metric - Configuration for the metric chart.
 * @param tooltip - Optional tooltip controller for displaying additional information.
 * @returns An HTML element containing the rendered metric chart.
 */
export function renderStandaloneMetric(
  hours: MetricHourPoint[] = [],
  metric: MetricChartConfig,
  tooltip: ChartTooltipController = {},
): HTMLElement {
  const validHours = hours
    .filter((hour) => Number.isFinite(Date.parse(hour.time)))
    .sort((first, second) => Date.parse(first.time) - Date.parse(second.time))
  const firstHour = validHours[0]
  const lastHour = validHours.at(-1)
  if (!firstHour || !lastHour) return h('p', { class: 'muted' }, 'No hourly forecast available.')

  const hourMs = 60 * 60 * 1000
  const windowMs = 24 * hourMs
  const earliest = Date.parse(firstHour.time)
  const latest = Date.parse(lastHour.time)
  const nowMs = Date.now()
  const currentHour = Math.floor(nowMs / hourMs) * hourMs
  const earliestHour = Math.floor(earliest / hourMs) * hourMs
  const latestHour = Math.floor(latest / hourMs) * hourMs
  const firstWindow = earliestHour
  const lastWindow = Math.max(firstWindow, latestHour - windowMs + hourMs)
  const initialWindowStartTime = Math.max(firstWindow, Math.min(currentHour, lastWindow))
  const maxWindowOffset = Math.max(0, lastWindow - initialWindowStartTime)
  let windowOffset = 0
  const previous = h('button', { class: 'night-chart-nav', type: 'button', title: 'Previous 24 hours', 'aria-label': 'Previous 24 hours' }, '‹')
  const next = h('button', { class: 'night-chart-nav', type: 'button', title: 'Next 24 hours', 'aria-label': 'Next 24 hours' }, '›')
  const range = h('span', { class: 'night-chart-range', 'aria-live': 'polite' })
  const chartHost = h('div', { class: 'night-chart-host' })
  const controls = h('div', { class: 'night-chart-controls' }, previous, range, next)

  function updateWindow(): void {
    tooltip.hide?.()
    const windowStartTime = initialWindowStartTime + windowOffset
    const windowEndTime = windowStartTime + windowMs
    const windowHours = validHours.filter((hour) => {
      const time = Date.parse(hour.time)
      return time >= windowStartTime && time < windowEndTime
    })
    if (windowHours.length === 0) return
    let chartHours: MetricHourPoint[] = windowHours
    if (metric.type === 'seeing') {
      chartHours = []
      for (let time = windowStartTime; time < windowEndTime; time += hourMs) {
        if (time < earliest) continue
        const exact = validHours.find((hour) => Date.parse(hour.time) === time)
        if (exact) {
          const seeing = seeingNumeric(exact.rating)
          if (seeing !== null) chartHours.push({ time: new Date(time).toISOString(), seeing })
          continue
        }
        const before = validHours.filter((hour) => Date.parse(hour.time) < time).at(-1)
        const after = validHours.find((hour) => Date.parse(hour.time) > time)
        let seeing: number | null = null
        if (before && after) {
          const beforeTime = Date.parse(before.time)
          const afterTime = Date.parse(after.time)
          const beforeSeeing = seeingNumeric(before.rating)
          const afterSeeing = seeingNumeric(after.rating)
          if (beforeSeeing !== null && afterSeeing !== null) {
            seeing = beforeSeeing +
              (afterSeeing - beforeSeeing) *
              ((time - beforeTime) / (afterTime - beforeTime))
          }
        } else if (before) {
          seeing = seeingNumeric(before.rating)
        } else if (after) {
          seeing = seeingNumeric(after.rating)
        }
        if (seeing !== null && Number.isFinite(seeing)) {
          chartHours.push({ time: new Date(time).toISOString(), seeing })
        }
      }
    }
    previous.disabled = windowOffset <= 0
    next.disabled = windowOffset >= maxWindowOffset
    range.textContent = `${formatEasternNavigation(windowStartTime)} – ${formatEasternNavigation(windowEndTime)}`
    chartHost.replaceChildren(renderStandaloneMetricWindow(chartHours, windowStartTime, metric, tooltip))
  }

  previous.addEventListener('click', () => {
    if (windowOffset > 0) {
      windowOffset = Math.max(0, windowOffset - windowMs)
      updateWindow()
    }
  })
  next.addEventListener('click', () => {
    if (windowOffset < maxWindowOffset) {
      windowOffset = Math.min(maxWindowOffset, windowOffset + windowMs)
      updateWindow()
    }
  })
  updateWindow()
  return h('div', { class: 'night-chart-wrap' }, controls, chartHost)
}
