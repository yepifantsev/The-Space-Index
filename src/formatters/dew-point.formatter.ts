import type { AttributionLink } from './transparency.formatter'
import { normalizeUtcIso, resolveClockInput, type ClockInput } from '../utils/format-helpers.ts'

/* Dew Point interfaces and formatter */

export interface DewPointHourlyRaw {
  time?: Array<string | null>
  temperature_2m?: Array<number | null>
  dew_point_2m?: Array<number | null>
}

export interface DewPointRawPayload {
  location?: unknown
  hourly?: DewPointHourlyRaw
}

export interface DewPointHourPoint {
  time: string
  spreadC: number | null
}

export interface FormattedDewPointData {
  location: unknown
  forecast: DewPointHourPoint[]
}

export const chartTitle = 'Dew Point Spread'
export const title = chartTitle
export const attribution: AttributionLink = {
  label: 'Open-Meteo',
  url: 'https://open-meteo.com',
}

export function formatRaw(
  raw: DewPointRawPayload | null | undefined,
  now: ClockInput = new Date(),
): FormattedDewPointData {
  const at = resolveClockInput(now)
  const hourly = raw?.hourly ?? {}
  const forecast = (hourly.time ?? [])
    .map((time, index) => {
      const temperature = hourly.temperature_2m?.[index]
      const dewPoint = hourly.dew_point_2m?.[index]
      return {
        time: normalizeUtcIso(time),
        spreadC:
          typeof temperature === 'number' &&
          Number.isFinite(temperature) &&
          typeof dewPoint === 'number' &&
          Number.isFinite(dewPoint)
            ? temperature - dewPoint
            : null,
      }
    })
    .filter((row): row is DewPointHourPoint =>
      typeof row.time === 'string' &&
      Date.parse(row.time) >= at.getTime() - 24 * 3600000,
    )
  return { location: raw?.location ?? null, forecast }
}
