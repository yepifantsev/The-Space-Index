import type { AttributionLink, ClockInput } from './transparency.formatter'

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

// convert date to UTC format.
// TODO: this function is copied to several files - needs to be centralized
function toUtcIso(value: unknown): string | null {
  if (typeof value !== 'string' || !value) return null
  const normalized = value.trim().replace(' ', 'T')
  return /(Z|[+-]\d{2}:?\d{2})$/i.test(normalized) ? normalized : `${normalized}Z`
}

// Format raw wind data
export function formatRaw(
  raw: WindRawPayload | null | undefined,
  now: ClockInput = new Date(),
): FormattedWindData {
  const at = now instanceof Date ? now : now?.now instanceof Date ? now.now : new Date()
  const hourly = raw?.hourly ?? {}
  const forecast = (hourly.time ?? [])
    .map((time, index) => ({
      time: toUtcIso(time),
      speed: hourly.wind_speed_10m?.[index] ?? null,
    }))
    .filter((row): row is WindHourPoint =>
      typeof row.time === 'string' &&
      Date.parse(row.time) >= at.getTime() - 24 * 3600000,
    )
  return { location: raw?.location ?? null, forecast }
}
