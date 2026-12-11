import type { TooltipRow } from '../utils/panel-helpers'
import type { AttributionLink } from '../types/attribution'
import { formatChartValue, normalizeUtcIso, resolveClockInput, type ClockInput } from '../utils/format-helpers.ts'

/* Dew Point interfaces and formatter */

export interface DewTooltipInput {
  spreadC?: number | null
  temperatureC?: number | null
  dewPointC?: number | null
}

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
  temperatureC: number | null
  dewPointC: number | null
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

export function dewTooltipRows(hour: DewTooltipInput, label = title): TooltipRow[] {
  const fahrenheit = (value: number | null | undefined): number | null =>
    typeof value === 'number' && Number.isFinite(value) ? value * 9 / 5 + 32 : null
  const spreadF = typeof hour.spreadC === 'number' && Number.isFinite(hour.spreadC)
    ? hour.spreadC * 9 / 5
    : null
  return [
    { label, value: formatChartValue(spreadF, ' °F', 0) },
    { label: 'Temperature', value: formatChartValue(fahrenheit(hour.temperatureC), ' °F', 0) },
    { label: 'Dew Point', value: formatChartValue(fahrenheit(hour.dewPointC), ' °F', 0) },
  ]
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
      const temperatureC = typeof temperature === 'number' && Number.isFinite(temperature) ? temperature : null
      const dewPointC = typeof dewPoint === 'number' && Number.isFinite(dewPoint) ? dewPoint : null
      return {
        time: normalizeUtcIso(time),
        spreadC: temperatureC !== null && dewPointC !== null ? temperatureC - dewPointC : null,
        temperatureC,
        dewPointC,
      }
    })
    .filter((row): row is DewPointHourPoint =>
      typeof row.time === 'string' &&
      Date.parse(row.time) >= at.getTime() - 24 * 3600000,
    )
  return { location: raw?.location ?? null, forecast }
}
