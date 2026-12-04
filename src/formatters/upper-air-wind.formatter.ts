import type { AttributionLink, ClockInput } from './transparency.formatter'
import type { WindHourPoint } from './wind.formatter'

/* 
 * Upper Air Wind data structures and functions
 */

export interface UpperAirWindHourlyRaw {
  time?: Array<string | null>
  wind_speed_250hPa?: Array<number | null>
  wind_speed_300hPa?: Array<number | null>
  wind_speed_500hPa?: Array<number | null>
  wind_direction_250hPa?: Array<number | null>
  wind_direction_500hPa?: Array<number | null>
}

export interface UpperAirWindRawPayload {
  location?: unknown
  hourly?: UpperAirWindHourlyRaw
}

export interface FormattedUpperAirWindData {
  location: unknown
  forecast: WindHourPoint[]       // Jet Stream Speed
  shearForecast: WindHourPoint[]  // Vector Wind Shear
}

export interface FormattedVectorShearData {
  location: unknown
  forecast: WindHourPoint[]
}

export const title = 'Jet Stream Speed'
export const vectorShearTitle = 'Vector Wind Shear'
export const attribution: AttributionLink = {
  label: 'Open-Meteo',
  url: 'https://open-meteo.com',
}

// const conversion ratio
export const METERS_PER_SECOND_TO_MPH = 2.2369362920544

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

export function metersPerSecondToMph(value: number | null | undefined): number | null {
  return isFiniteNumber(value) ? value * METERS_PER_SECOND_TO_MPH : null
}

function toUtcIso(value: unknown): string | null {
  if (typeof value !== 'string' || !value) return null
  const normalized = value.trim().replace(' ', 'T')
  return /(Z|[+-]\d{2}:?\d{2})$/i.test(normalized) ? normalized : `${normalized}Z`
}

// Calculate vector wind shear from upper and lower wind speeds and directions
export function calcVectorWindShear(
  speedUpper: number | null | undefined,
  dirUpper: number | null | undefined,
  speedLower: number | null | undefined,
  dirLower: number | null | undefined,
): number | null {
  if (!isFiniteNumber(speedUpper) || !isFiniteNumber(dirUpper) || !isFiniteNumber(speedLower) || !isFiniteNumber(dirLower)) {
    return null
  }
  const degreesToRadians = Math.PI / 180
  const upperRadians = dirUpper * degreesToRadians
  const lowerRadians = dirLower * degreesToRadians
  const uUpper = -speedUpper * Math.sin(upperRadians)
  const vUpper = -speedUpper * Math.cos(upperRadians)
  const uLower = -speedLower * Math.sin(lowerRadians)
  const vLower = -speedLower * Math.cos(lowerRadians)
  return Math.hypot(uUpper - uLower, vUpper - vLower)
}

// Format raw upper air wind data
export function formatRaw(
  raw: UpperAirWindRawPayload | null | undefined,
  now: ClockInput = new Date(),
): FormattedUpperAirWindData {
  const at = now instanceof Date ? now : now?.now instanceof Date ? now.now : new Date()
  const hourly = raw?.hourly ?? {}
  const rows = (hourly.time ?? [])
    .map((time, index) => {
      const speed250 = hourly.wind_speed_250hPa?.[index] ?? null
      const speed300 = hourly.wind_speed_300hPa?.[index] ?? null
      const speed500 = hourly.wind_speed_500hPa?.[index] ?? null
      const dir250 = hourly.wind_direction_250hPa?.[index] ?? null
      const dir500 = hourly.wind_direction_500hPa?.[index] ?? null
      return {
        time: toUtcIso(time),
        jetSpeed: isFiniteNumber(speed250) && isFiniteNumber(speed300)
          ? Math.max(speed250, speed300)
          : null,
        shear: calcVectorWindShear(speed250, dir250, speed500, dir500),
      }
    })
    .filter((row): row is { time: string; jetSpeed: number | null; shear: number | null } =>
      typeof row.time === 'string' &&
      Date.parse(row.time) >= at.getTime() - 24 * 3600000,
    )

  return {
    location: raw?.location ?? null,
    forecast: rows.map(({ time, jetSpeed }) => ({
      time,
      speed: metersPerSecondToMph(jetSpeed),
    })),
    shearForecast: rows.map(({ time, shear }) => ({
      time,
      speed: metersPerSecondToMph(shear),
    })),
  }
}

// Format raw vector shear data
export function formatVectorShearRaw(
  raw: UpperAirWindRawPayload | null | undefined,
  now: ClockInput = new Date(),
): FormattedVectorShearData {
  const formatted = formatRaw(raw, now)
  return {
    location: formatted.location,
    forecast: formatted.shearForecast,
  }
}
