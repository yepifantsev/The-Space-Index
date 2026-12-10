import type { AttributionLink } from '../types/attribution'
import type { WindHourPoint } from './wind.formatter'
import { azimuthToCompass, type TooltipRow } from '../utils/panel-helpers.ts'
import { formatChartValue, normalizeUtcIso, resolveClockInput, type ClockInput } from '../utils/format-helpers.ts'
import {
  hasOptionalProperty,
  isArrayOf,
  isNullableArrayOf,
  isRecord,
  isString,
} from '../utils/type-guards.ts'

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

export interface UpperAirWindHourPoint extends WindHourPoint {
  speed250?: number | null
  speed300?: number | null
  speed500?: number | null
  dir250?: number | null
  dir500?: number | null
}

export interface UpperAirWindTooltipInput {
  speed?: number | null
  speed250?: number | null
  speed300?: number | null
  speed500?: number | null
  dir250?: number | null
  dir500?: number | null
}

function isFiniteNumberOrNull(value: unknown): value is number | null {
  return value === null || (typeof value === 'number' && Number.isFinite(value))
}

function isUpperAirWindHourly(value: unknown): value is UpperAirWindHourlyRaw {
  return isRecord(value) &&
    hasOptionalProperty(value, 'time', (items) => isNullableArrayOf(items, isString)) &&
    hasOptionalProperty(value, 'wind_speed_250hPa', (items) => isNullableArrayOf(items, isFiniteNumberOrNull)) &&
    hasOptionalProperty(value, 'wind_speed_300hPa', (items) => isNullableArrayOf(items, isFiniteNumberOrNull)) &&
    hasOptionalProperty(value, 'wind_speed_500hPa', (items) => isNullableArrayOf(items, isFiniteNumberOrNull)) &&
    hasOptionalProperty(value, 'wind_direction_250hPa', (items) => isNullableArrayOf(items, isFiniteNumberOrNull)) &&
    hasOptionalProperty(value, 'wind_direction_500hPa', (items) => isNullableArrayOf(items, isFiniteNumberOrNull))
}

export function isUpperAirWindRawPayload(value: unknown): value is UpperAirWindRawPayload {
  return isRecord(value) &&
    hasOptionalProperty(value, 'hourly', isUpperAirWindHourly)
}

export interface FormattedUpperAirWindData {
  location: unknown
  forecast: UpperAirWindHourPoint[]       // Jet Stream Speed
  shearForecast: UpperAirWindHourPoint[]  // Vector Wind Shear
}

export interface FormattedVectorShearData {
  location: unknown
  forecast: UpperAirWindHourPoint[]
}

function isWindHourPoint(value: unknown): value is UpperAirWindHourPoint {
  return isRecord(value) &&
    isString(value.time) &&
    isFiniteNumberOrNull(value.speed) &&
    hasOptionalProperty(value, 'speed250', isFiniteNumberOrNull) &&
    hasOptionalProperty(value, 'speed300', isFiniteNumberOrNull) &&
    hasOptionalProperty(value, 'speed500', isFiniteNumberOrNull) &&
    hasOptionalProperty(value, 'dir250', isFiniteNumberOrNull) &&
    hasOptionalProperty(value, 'dir500', isFiniteNumberOrNull)
}

export function isFormattedUpperAirWindData(
  value: unknown,
): value is Partial<FormattedUpperAirWindData> {
  return isRecord(value) &&
    hasOptionalProperty(value, 'forecast', (forecast) => isArrayOf(forecast, isWindHourPoint)) &&
    hasOptionalProperty(value, 'shearForecast', (forecast) => isArrayOf(forecast, isWindHourPoint))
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

export function jetTooltipRows(hour: UpperAirWindTooltipInput): TooltipRow[] {
  return [
    { label: 'Wind Speed (250 hPa)', value: formatChartValue(hour.speed250, ' mph', 0) },
    { label: 'Wind Speed (300 hPa)', value: formatChartValue(hour.speed300, ' mph', 0) },
  ]
}

function compassDirection(value: number | null | undefined): string {
  return isFiniteNumber(value) ? azimuthToCompass(value) : 'No data'
}

export function vectorShearTooltipRows(
  hour: UpperAirWindTooltipInput,
  label = vectorShearTitle,
): TooltipRow[] {
  return [
    { label, value: formatChartValue(hour.speed, ' mph', 0) },
    { label: 'Wind Speed (250 hPa)', value: formatChartValue(hour.speed250, ' mph', 0) },
    { label: 'Wind Direction (250 hPa)', value: compassDirection(hour.dir250) },
    { label: 'Wind Speed (500 hPa)', value: formatChartValue(hour.speed500, ' mph', 0) },
    { label: 'Wind Direction (500 hPa)', value: compassDirection(hour.dir500) },
  ]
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
  const at = resolveClockInput(now)
  const hourly = raw?.hourly ?? {}
  const rows = (hourly.time ?? [])
    .map((time, index) => {
      const speed250 = hourly.wind_speed_250hPa?.[index] ?? null
      const speed300 = hourly.wind_speed_300hPa?.[index] ?? null
      const speed500 = hourly.wind_speed_500hPa?.[index] ?? null
      const dir250 = hourly.wind_direction_250hPa?.[index] ?? null
      const dir500 = hourly.wind_direction_500hPa?.[index] ?? null
      return {
        time: normalizeUtcIso(time),
        jetSpeed: isFiniteNumber(speed250) && isFiniteNumber(speed300)
          ? Math.max(speed250, speed300)
          : null,
        shear: calcVectorWindShear(speed250, dir250, speed500, dir500),
        speed250: metersPerSecondToMph(speed250),
        speed300: metersPerSecondToMph(speed300),
        speed500: metersPerSecondToMph(speed500),
        dir250: isFiniteNumber(dir250) ? dir250 : null,
        dir500: isFiniteNumber(dir500) ? dir500 : null,
      }
    })
    .filter((row): row is {
      time: string
      jetSpeed: number | null
      shear: number | null
      speed250: number | null
      speed300: number | null
      speed500: number | null
      dir250: number | null
      dir500: number | null
    } =>
      typeof row.time === 'string' &&
      Date.parse(row.time) >= at.getTime() - 24 * 3600000,
    )

  return {
    location: raw?.location ?? null,
    forecast: rows.map(({ time, jetSpeed, speed250, speed300 }) => ({
      time,
      speed: metersPerSecondToMph(jetSpeed),
      speed250,
      speed300,
    })),
    shearForecast: rows.map(({ time, shear, speed250, speed500, dir250, dir500 }) => ({
      time,
      speed: metersPerSecondToMph(shear),
      speed250,
      speed500,
      dir250,
      dir500,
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
