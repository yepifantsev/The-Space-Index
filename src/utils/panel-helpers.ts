import { METRIC_COLORS } from '../constants/metric-chart.ts'
import { reactiveObserverLocation } from '../composables/use-observer-location.ts'

const EASTERN_TIME_ZONE = 'America/New_York'

export { formatChartValue } from './format-helpers.ts'

export const SVG_NS = 'http://www.w3.org/2000/svg'

// Chart tooltip row interface
export interface TooltipRow {
  label: string
  value: string | number
}

// show/hide tooltip controller interface
export interface ChartTooltipController {
  show?: (event: Event, rows: TooltipRow[], time?: DateInput, title?: string) => void
  hide?: () => void
}

export type DateInput = string | number | Date

// Shared helper function
export function svgElement<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number> = {},
  text?: string | null,
): SVGElementTagNameMap[K] {
  const element = document.createElementNS(SVG_NS, tag)
  for (const [name, value] of Object.entries(attrs)) element.setAttribute(name, String(value))
  if (text != null) element.textContent = text
  return element
}

// Tooltip event handlers for chart elements
export function chartTooltipEvents(
  tooltip: ChartTooltipController | null | undefined,
  rows: TooltipRow[],
  time?: DateInput,
  title?: string,
): Record<string, EventListener> {
  const show: EventListener = (event) => tooltip?.show?.(event, rows, time, title)
  const hover: EventListener = (event) => {
    // Only show tooltip for non-touch events
    if ('pointerType' in event && event.pointerType !== 'touch') show(event)
  }

  return {
    pointerenter: hover,
    pointermove: hover,
    pointerleave: (event) => {
      // Only hide tooltip for non-touch events
      if ('pointerType' in event && event.pointerType !== 'touch') tooltip?.hide?.()
    },
    click: (event) => {
      event.stopPropagation()
      show(event)
    },
    focus: show,
    blur: () => tooltip?.hide?.(),
  }
}

// Bind tooltip event handlers to a chart element
export function bindChartTooltip(
  element: Element,
  tooltip: ChartTooltipController | null | undefined,
  rows: TooltipRow[],
  time?: DateInput,
): void {
  element.setAttribute('tabindex', '0')
  element.setAttribute('role', 'img')
  element.setAttribute('aria-label', rows.map((row) => `${row.label}: ${row.value}`).join('\n'))
  for (const [event, handler] of Object.entries(chartTooltipEvents(tooltip, rows, time))) {
    element.addEventListener(event, handler)
  }
}

// Format time as H[:MM] AM/PM
export function formatEasternClock(value: DateInput): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: EASTERN_TIME_ZONE,
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value)).replace(':00', '')
}

// Format date/time to Month Date, H[:MM] AM/PM
export function formatEasternNavigation(value: DateInput | null | undefined): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  const month = new Intl.DateTimeFormat('en-US', { timeZone: EASTERN_TIME_ZONE, month: 'short' }).format(date)
  const day = new Intl.DateTimeFormat('en-US', { timeZone: EASTERN_TIME_ZONE, day: 'numeric' }).format(date)
  return `${month} ${day}, ${formatEasternClock(date)}`
}

// Format date/time with short timezone badge (e.g., "Dec 26, 11:24 PM EST" / "MST")
export function formatObserverDateTime(
  value: DateInput | null | undefined,
  timeZone = reactiveObserverLocation.timeZone,
): string {
  if (value == null || value === '') return '—'
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-US', {
    timeZone,
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  }).format(date)
}

// Format date/time to Month Date, H[:MM] AM/PM in active observer time zone
export function formatLocationNavigation(
  value: DateInput | null | undefined,
  timeZone = reactiveObserverLocation.timeZone,
): string {
  if (!value) return '—'
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  const month = new Intl.DateTimeFormat('en-US', { timeZone, month: 'short' }).format(date)
  const day = new Intl.DateTimeFormat('en-US', { timeZone, day: 'numeric' }).format(date)
  const time = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour: 'numeric',
    minute: '2-digit',
  }).format(date).replace(':00', '')
  return `${month} ${day}, ${time}`
}

// Format as Month Date in Eastern Time Zone
export function formatEasternDate(value: DateInput): string {
  const date = new Date(value)
  const month = new Intl.DateTimeFormat('en-US', { timeZone: EASTERN_TIME_ZONE, month: 'short' }).format(date)
  const day = new Intl.DateTimeFormat('en-US', { timeZone: EASTERN_TIME_ZONE, day: 'numeric' }).format(date)
  return `${month} ${day}`
}

// Launch status code to human-readable label
export function formatLaunchStatus(status: string): string {
  const labels: Record<string, string> = {
    Go: 'Go for launch',
    Success: 'Succeeded',
    TBC: 'To be confirmed',
    TBD: 'To be determined',
    Hold: 'On hold',
    Failure: 'Failed',
    'In Flight': 'In flight',
  }
  return labels[status] ?? status
}

// Launch status code to CSS color style
export function launchStatusStyle(status: string): string | undefined {
  const colors: Record<string, string> = {
    Go: METRIC_COLORS.green,
    Success: METRIC_COLORS.green,
    Hold: METRIC_COLORS.amber,
    Failure: METRIC_COLORS.coral,
    'In Flight': METRIC_COLORS.amber,
  }
  return colors[status] ? `color: ${colors[status]}` : undefined
}

// Format CNEOS date string to Eastern Time Zone date and time
export function formatCneosDate(value: string): string {
  // Parse CNEOS date string in the format "YYYY-MMM-DD HH:MM"
  const match = /^(\d{4})-([A-Z][a-z]{2})-(\d{2}) (\d{2}:\d{2})$/.exec(value)
  if (!match) return String(value)
  const [, year, month, day, time] = match
  if (!year || !month || !day || !time) return String(value)
  const monthIndex = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].indexOf(month)
  if (monthIndex < 0) return String(value)
  // Construct a Date object in UTC based on the parsed components
  const date = new Date(Date.UTC(
    Number(year),
    monthIndex,
    Number(day),
    Number(time.slice(0, 2)),
    Number(time.slice(3, 5)),
  ))
  return new Intl.DateTimeFormat('en-US', {
    timeZone: EASTERN_TIME_ZONE,
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
}

// Kp index to CSS color style
export function kpColor(kp: number | null | undefined): string {
  if (typeof kp !== 'number' || !Number.isFinite(kp)) return METRIC_COLORS.empty
  if (kp >= 9) return METRIC_COLORS.KP9
  if (kp >= 7.67) return METRIC_COLORS.KP8
  if (kp >= 6.67) return METRIC_COLORS.KP7
  if (kp >= 5.67) return METRIC_COLORS.KP6
  if (kp >= 4.67) return METRIC_COLORS.KP5
  return METRIC_COLORS.KP0
}

export function azimuthToCompass(azimuth: number): string {
  if (!Number.isFinite(azimuth)) throw new RangeError(`Invalid azimuth: ${azimuth}`)
  const directions = [
    'N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE',
    'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW',
  ]
  const normalized = ((azimuth % 360) + 360) % 360
  const direction = directions[Math.floor((normalized + 11.25) / 22.5) % 16]
  if (direction === undefined) throw new RangeError(`Invalid azimuth: ${azimuth}`)
  return direction
}

export function altitudeStatus(altitude: number): string {
  return altitude >= 0 ? 'Above horizon' : 'Below horizon'
}
