import type { AttributionLink, ClockInput } from './transparency.formatter'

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

function toUtcIso(value: unknown): string | null {
  if (typeof value !== 'string' || !value) return null
  const normalized = value.trim().replace(' ', 'T')
  return /(Z|[+-]\d{2}:?\d{2})$/i.test(normalized) ? normalized : `${normalized}Z`
}

export function formatRaw(
  raw: DewPointRawPayload | null | undefined,
  now: ClockInput = new Date(),
): FormattedDewPointData {
  const at = now instanceof Date ? now : now?.now instanceof Date ? now.now : new Date()
  const hourly = raw?.hourly ?? {}
  const forecast = (hourly.time ?? [])
    .map((time, index) => {
      const temperature = hourly.temperature_2m?.[index]
      const dewPoint = hourly.dew_point_2m?.[index]
      return {
        time: toUtcIso(time),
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
