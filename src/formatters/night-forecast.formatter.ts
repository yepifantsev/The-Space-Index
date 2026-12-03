import type { AttributionLink, ClockInput } from './transparency.formatter'

/* Cloud Cover forecast data structures and formatter */

export interface NightForecastHourlyRaw {
  time?: Array<string | null>
  cloud_cover?: Array<number | null>
  cloud_cover_high?: Array<number | null>
  cloud_cover_mid?: Array<number | null>
  cloud_cover_low?: Array<number | null>
  visibility?: Array<number | null>
  is_day?: Array<number | null>
}

export interface NightForecastRawPayload {
  location?: unknown
  hourly?: NightForecastHourlyRaw
}

export interface NightForecastHourPoint {
  time: string
  cloudCover: number | null
  cloudCoverHigh: number | null
  cloudCoverMid: number | null
  cloudCoverLow: number | null
  visibility: number | null
  isDay: boolean
}

export interface FormattedNightForecastData {
  location: unknown
  forecastHours: NightForecastHourPoint[]
}

export const title = 'Cloud Cover'
export const attribution: AttributionLink = {
  label: 'Open-Meteo',
  url: 'https://open-meteo.com',
}

function toUtcIso(value: unknown): string | null {
  if (typeof value !== 'string' || !value) return null
  const normalized = value.trim().replace(' ', 'T')
  return /(Z|[+-]\d{2}:?\d{2})$/i.test(normalized) ? normalized : `${normalized}Z`
}

export function formatRaw(
  raw: NightForecastRawPayload | null | undefined,
  now: ClockInput = new Date(),
): FormattedNightForecastData {
  const at = now instanceof Date ? now : now?.now instanceof Date ? now.now : new Date()
  const hourly = raw?.hourly ?? {}
  const location = raw?.location ?? null
  const forecastHours = (hourly.time ?? [])
    .map((time, index) => ({
      time: toUtcIso(time),
      cloudCover: hourly.cloud_cover?.[index] ?? null,
      cloudCoverHigh: hourly.cloud_cover_high?.[index] ?? null,
      cloudCoverMid: hourly.cloud_cover_mid?.[index] ?? null,
      cloudCoverLow: hourly.cloud_cover_low?.[index] ?? null,
      visibility: hourly.visibility?.[index] ?? null,
      isDay: hourly.is_day?.[index] === 1,
    }))
    .filter((hour): hour is NightForecastHourPoint =>
      typeof hour.time === 'string' &&
      Date.parse(hour.time) > at.getTime() - 25 * 3600 * 1000,
    )
  return { location, forecastHours }
}
