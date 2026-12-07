/* Shared formatters for atmospheric transparency and seeing data */

import type { TooltipRow } from '../utils/panel-helpers'
import { formatChartValue, resolveClockInput, type ClockInput } from '../utils/format-helpers.ts'
import type { AttributionLink } from '../types/attribution'
import {
  hasOptionalProperty,
  isArrayOf,
  isNullableArrayOf,
  isRecord,
  isString,
} from '../utils/type-guards.ts'

export type { AttributionLink } from '../types/attribution'

/* Interfaces modeling weather data structures */

export interface TransparencyTooltipInput {
  extinction?: number | null
  aerosolOpticalDepth?: number | null
  dust?: number | null
  pm25?: number | null
}

export interface SevenTimerForecastPoint {
  time: string
  rating: number
}

export interface TransparencyHourPoint {
  time: string
  rating?: number
  baseExtinction: number
  aerosolOpticalDepth: number | null
  dust: number | null
  pm25: number | null
  extinction: number
}

export interface OpenMeteoAirQualityHourly {
  time?: Array<string | null>
  aerosol_optical_depth?: Array<number | null>
  dust?: Array<number | null>
  pm2_5?: Array<number | null>
}

export interface SevenTimerRawRow {
  timepoint?: number | string
  transparency?: number | string
  seeing?: number | string
}

export interface SevenTimerRawPayload {
  init?: string | number
  location?: unknown
  dataseries?: SevenTimerRawRow[]
  airQuality?: {
    hourly?: OpenMeteoAirQualityHourly
  }
}

export interface FormattedTransparencyData {
  location: unknown
  forecast: TransparencyHourPoint[]
  seeingForecast: SevenTimerForecastPoint[]
}

export interface FormattedSeeingData {
  location: unknown
  forecast: SevenTimerForecastPoint[]
}

function isTransparencyHourPoint(
  value: unknown,
): value is TransparencyHourPoint {
  return isRecord(value) &&
    isString(value.time) &&
    isFiniteNumber(value.baseExtinction) &&
    (value.aerosolOpticalDepth === null || isFiniteNumber(value.aerosolOpticalDepth)) &&
    (value.dust === null || isFiniteNumber(value.dust)) &&
    (value.pm25 === null || isFiniteNumber(value.pm25)) &&
    isFiniteNumber(value.extinction) &&
    hasOptionalProperty(value, 'rating', isFiniteNumber)
}

function isSeeingForecastPoint(value: unknown): value is SevenTimerForecastPoint {
  return isRecord(value) && isString(value.time) && isFiniteNumber(value.rating)
}

export function isFormattedTransparencyData(
  value: unknown,
): value is Partial<FormattedTransparencyData> {
  return isRecord(value) &&
    hasOptionalProperty(value, 'forecast', (forecast) => isArrayOf(forecast, isTransparencyHourPoint)) &&
    hasOptionalProperty(value, 'seeingForecast', (forecast) => isArrayOf(forecast, isSeeingForecastPoint))
}

function isSevenTimerRawRow(value: unknown): value is SevenTimerRawRow {
  return isRecord(value) &&
    hasOptionalProperty(value, 'timepoint', (item) => typeof item === 'number' || typeof item === 'string') &&
    hasOptionalProperty(value, 'transparency', (item) => typeof item === 'number' || typeof item === 'string') &&
    hasOptionalProperty(value, 'seeing', (item) => typeof item === 'number' || typeof item === 'string')
}

function isAirQualityHourly(value: unknown): value is OpenMeteoAirQualityHourly {
  return isRecord(value) &&
    hasOptionalProperty(value, 'time', (items) => isNullableArrayOf(items, isString)) &&
    hasOptionalProperty(value, 'aerosol_optical_depth', (items) => isNullableArrayOf(items, isFiniteNumber)) &&
    hasOptionalProperty(value, 'dust', (items) => isNullableArrayOf(items, isFiniteNumber)) &&
    hasOptionalProperty(value, 'pm2_5', (items) => isNullableArrayOf(items, isFiniteNumber))
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

export function isSevenTimerRawPayload(value: unknown): value is SevenTimerRawPayload {
  return isRecord(value) &&
    hasOptionalProperty(value, 'init', (item) => typeof item === 'number' || typeof item === 'string') &&
    hasOptionalProperty(value, 'dataseries', (rows) => isArrayOf(rows, isSevenTimerRawRow)) &&
    hasOptionalProperty(value, 'airQuality', (airQuality) =>
      isRecord(airQuality) &&
      hasOptionalProperty(airQuality, 'hourly', isAirQualityHourly),
    )
}

export type { ClockInput } from '../utils/format-helpers.ts'

export const title = 'Atmospheric Transparency'
export const seeingAttribution: AttributionLink = { label: '7Timer!', url: 'https://www.7timer.info/' }
export const attribution: AttributionLink[] = [
  seeingAttribution,
  { label: 'Open-Meteo / CAMS', url: 'https://open-meteo.com/en/docs/air-quality-api' },
]
export const seeingTitle = 'Astronomical Seeing'
export const seeingTooltipLabel = 'Seeing'


/* functions */

// Returns an array of tooltip rows for a given hour
export function transparencyTooltipRows(hour: TransparencyTooltipInput): TooltipRow[] {
  return [
    { label: 'Transparency', value: formatChartValue(hour.extinction, ' mag / air mass') },
    { label: 'AOD (550 nm)', value: formatChartValue(hour.aerosolOpticalDepth) },
    { label: 'Dust', value: formatChartValue(hour.dust, ' μg/m³', 0) },
    { label: 'Smoke/PM2.5', value: formatChartValue(hour.pm25, ' μg/m³', 0) },
  ]
}

// Converts a transparency to numeric extinction value
export function transparencyNumeric(rating: number): number | undefined {
  const values = [0.25, 0.35, 0.45, 0.55, 0.65, 0.775, 0.925, 1.1]
  return values[rating - 1]
}

// Make sure aerosol value is valid
function aerosolValue(value: number | null | undefined): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null
}

// Combines and formats Transparency chart data
export function formatTransparencyForecast(
  forecast: SevenTimerForecastPoint[],
  hourly: OpenMeteoAirQualityHourly = {},
): TransparencyHourPoint[] {
  const hourMs = 3600000
  const samples = forecast
    .map((row) => ({ ...row, timestamp: Date.parse(row.time), baseExtinction: transparencyNumeric(row.rating) }))
    .filter((row): row is SevenTimerForecastPoint & { timestamp: number; baseExtinction: number } =>
      Number.isFinite(row.timestamp) && typeof row.baseExtinction === 'number' && Number.isFinite(row.baseExtinction),
    )
    .sort((a, b) => a.timestamp - b.timestamp)
  const firstSample = samples[0]
  const lastSample = samples.at(-1)
  if (!firstSample || !lastSample) return []

  // Open-Meteo is requested in UTC; its ISO timestamps omit the zone suffix.
  const aerosols = new Map((hourly.time ?? []).map((time, index) => [
    typeof time === 'string' ? Date.parse(time.endsWith('Z') ? time : `${time}Z`) : NaN,
    {
      aerosolOpticalDepth: aerosolValue(hourly.aerosol_optical_depth?.[index]),
      dust: aerosolValue(hourly.dust?.[index]),
      pm25: aerosolValue(hourly.pm2_5?.[index]),
    },
  ]))
  const hours: TransparencyHourPoint[] = []
  let index = 0
  for (let time = firstSample.timestamp; time <= lastSample.timestamp; time += hourMs) {
    while (index + 1 < samples.length) {
      const nextSample = samples[index + 1]
      if (!nextSample || nextSample.timestamp > time) break
      index += 1
    }
    const before = samples[index]
    if (!before) break
    const after = samples[index + 1] ?? before
    const fraction = after.timestamp === before.timestamp ? 0 : (time - before.timestamp) / (after.timestamp - before.timestamp)
    const baseExtinction = before.baseExtinction + (after.baseExtinction - before.baseExtinction) * fraction
    const aerosol = aerosols.get(time) ?? { aerosolOpticalDepth: null, dust: null, pm25: null }
    const excessAodPenalty = aerosol.aerosolOpticalDepth == null
      ? 0
      : Math.max(0, (aerosol.aerosolOpticalDepth - 0.12) * 1.086)
    hours.push({
      time: new Date(time).toISOString(),
      ...(time === before.timestamp ? { rating: before.rating } : {}),
      baseExtinction,
      ...aerosol,
      extinction: baseExtinction + excessAodPenalty,
    })
  }
  return hours
}

// Formats the raw 7Timer forecast data into an array of 
// SevenTimerForecastPoint objects, filtering out points older 
// than 24 hours from the reference time.
function formatSevenTimerForecast(
  raw: SevenTimerRawPayload | null | undefined,
  ratingField: 'transparency' | 'seeing',
  now?: ClockInput,
): SevenTimerForecastPoint[] {
  const at = resolveClockInput(now)
  const init = String(raw?.init ?? '')
  const initIso = init.length === 10
    ? `${init.slice(0, 4)}-${init.slice(4, 6)}-${init.slice(6, 8)}T${init.slice(8, 10)}:00:00Z`
    : null
  const initMs = initIso ? Date.parse(initIso) : NaN
  return (raw?.dataseries ?? [])
    .map((row) => ({
      time: Number.isFinite(initMs)
        ? new Date(initMs + Number(row.timepoint) * 3600000).toISOString()
        : null,
      rating: Number(row[ratingField]),
    }))
    .filter((row): row is SevenTimerForecastPoint =>
      typeof row.time === 'string' &&
      Date.parse(row.time) >= at.getTime() - 24 * 3600000,
    )
}

// Formats raw 7Timer forecast into FormattedTransparencyData
export function formatRaw(raw: SevenTimerRawPayload | null | undefined, now: ClockInput = new Date()): FormattedTransparencyData {
  const forecast = formatTransparencyForecast(
    formatSevenTimerForecast(raw, 'transparency', now),
    raw?.airQuality?.hourly,
  )
  const seeingForecast = formatSevenTimerForecast(raw, 'seeing', now)
  return { location: raw?.location ?? null, forecast, seeingForecast }
}

// Formats raw 7Timer forecast into FormattedSeeingData
export function formatSeeingRaw(raw: SevenTimerRawPayload | null | undefined, now: ClockInput = new Date()): FormattedSeeingData {
  const forecast = formatSevenTimerForecast(raw, 'seeing', now)
  return { location: raw?.location ?? null, forecast }
}
