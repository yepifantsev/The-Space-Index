import type { AttributionLink } from './transparency.formatter'
import { normalizeUtcIso, resolveClockInput, type ClockInput } from '../utils/format-helpers.ts'

/**
 * Wind formatter
 */

export interface WindHourlyRaw {
  time?: Array<string | null>
  wind_speed_10m?: Array<number | null>
}

export interface WindRawPayload {
  location?: unknown
  hourly?: WindHourlyRaw
}

export interface WindHourPoint {
  time: string
  speed: number | null
}

export interface FormattedWindData {
  location: unknown
  forecast: WindHourPoint[]
}

export const chartTitle = 'Wind speed'
export const title = 'Wind Speed'
export const tooltipLabel = 'Wind Speed'
export const attribution: AttributionLink = {
  label: 'Open-Meteo',
  url: 'https://open-meteo.com',
}

// Format raw wind data
export function formatRaw(
  raw: WindRawPayload | null | undefined,
  now: ClockInput = new Date(),
): FormattedWindData {
  const at = resolveClockInput(now)
  const hourly = raw?.hourly ?? {}
  const forecast = (hourly.time ?? [])
    .map((time, index) => ({
      time: normalizeUtcIso(time),
      speed: hourly.wind_speed_10m?.[index] ?? null,
    }))
    .filter((row): row is WindHourPoint =>
      typeof row.time === 'string' &&
      Date.parse(row.time) >= at.getTime() - 24 * 3600000,
    )
  return { location: raw?.location ?? null, forecast }
}
