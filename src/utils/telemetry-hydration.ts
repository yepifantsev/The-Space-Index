import {
  formatRaw as formatNightForecast,
  type FormattedNightForecastData,
} from '../formatters/night-forecast.formatter'
import {
  formatRaw as formatTransparency,
  formatSeeingRaw,
  isSevenTimerRawPayload,
  type FormattedSeeingData,
  type FormattedTransparencyData,
} from '../formatters/transparency.formatter'
import {
  formatRaw as formatDewPoint,
  type FormattedDewPointData,
} from '../formatters/dew-point.formatter'
import {
  formatRaw as formatWind,
  type FormattedWindData,
} from '../formatters/wind.formatter'
import {
  formatRaw as formatUpperAirWind,
  METERS_PER_SECOND_TO_MPH,
  type FormattedUpperAirWindData,
  type FormattedVectorShearData,
} from '../formatters/upper-air-wind.formatter'
import {
  isFiniteNumber,
  isNullableArrayOf,
  isRecord,
  isString,
} from './type-guards'

export interface TelemetryLocation {
  lat: number
  lon: number
  label: string
}

interface HourlyTelemetryData {
  time: Array<string | null>
  cloud_cover: Array<number | null>
  cloud_cover_high: Array<number | null>
  cloud_cover_mid: Array<number | null>
  cloud_cover_low: Array<number | null>
  visibility: Array<number | null>
  is_day: Array<number | null>
  temperature_2m: Array<number | null>
  dew_point_2m: Array<number | null>
  wind_speed_10m: Array<number | null>
  wind_speed_250hPa: Array<number | null>
  wind_speed_300hPa: Array<number | null>
  wind_speed_500hPa: Array<number | null>
  wind_direction_250hPa: Array<number | null>
  wind_direction_500hPa: Array<number | null>
}

interface HourlyWorkerPayload {
  hourly: {
    hourly: HourlyTelemetryData
  }
}

interface ThreeHourWorkerPayload {
  sevenTimer: Record<string, unknown>
  airQuality: Record<string, unknown>
}

export interface HydratedTelemetry {
  'night-forecast': FormattedNightForecastData
  transparency: FormattedTransparencyData
  'astronomical-seeing': FormattedSeeingData
  'dew-point': FormattedDewPointData
  wind: FormattedWindData
  'upper-air-wind': FormattedUpperAirWindData
  'vector-wind-shear': FormattedVectorShearData
}

function isHourlyTelemetryData(value: unknown): value is HourlyTelemetryData {
  return isRecord(value) &&
    isNullableArrayOf(value.time, isString) &&
    isNullableArrayOf(value.cloud_cover, isFiniteNumber) &&
    isNullableArrayOf(value.cloud_cover_high, isFiniteNumber) &&
    isNullableArrayOf(value.cloud_cover_mid, isFiniteNumber) &&
    isNullableArrayOf(value.cloud_cover_low, isFiniteNumber) &&
    isNullableArrayOf(value.visibility, isFiniteNumber) &&
    isNullableArrayOf(value.is_day, isFiniteNumber) &&
    isNullableArrayOf(value.temperature_2m, isFiniteNumber) &&
    isNullableArrayOf(value.dew_point_2m, isFiniteNumber) &&
    isNullableArrayOf(value.wind_speed_10m, isFiniteNumber) &&
    isNullableArrayOf(value.wind_speed_250hPa, isFiniteNumber) &&
    isNullableArrayOf(value.wind_speed_300hPa, isFiniteNumber) &&
    isNullableArrayOf(value.wind_speed_500hPa, isFiniteNumber) &&
    isNullableArrayOf(value.wind_direction_250hPa, isFiniteNumber) &&
    isNullableArrayOf(value.wind_direction_500hPa, isFiniteNumber)
}

function isHourlyWorkerPayload(value: unknown): value is HourlyWorkerPayload {
  if (!isRecord(value) || !isRecord(value.hourly)) return false
  return isHourlyTelemetryData(value.hourly.hourly)
}

function isThreeHourWorkerPayload(value: unknown): value is ThreeHourWorkerPayload {
  return isRecord(value) &&
    isRecord(value.sevenTimer) &&
    isRecord(value.airQuality)
}

function snappedCoordinate(value: number): string {
  return (Math.round(value * 10) / 10).toFixed(1)
}

async function fetchJson(
  url: URL,
  signal: AbortSignal,
  fetcher: typeof fetch,
): Promise<unknown> {
  const response = await fetcher(url, { signal })
  if (!response.ok) {
    throw new Error(`Telemetry request failed with HTTP ${response.status}: ${url.pathname}`)
  }
  const payload: unknown = await response.json()
  return payload
}

export async function fetchTelemetryForLocation(
  location: TelemetryLocation,
  edgeApiUrl: string,
  signal: AbortSignal,
  fetcher: typeof fetch = fetch,
  now: Date = new Date(),
): Promise<HydratedTelemetry> {
  const lat = snappedCoordinate(location.lat)
  const lon = snappedCoordinate(location.lon)
  const hourlyUrl = new URL('/api/hourly', edgeApiUrl)
  hourlyUrl.searchParams.set('lat', lat)
  hourlyUrl.searchParams.set('lon', lon)
  const threeHourUrl = new URL('/api/three-hour', edgeApiUrl)
  threeHourUrl.searchParams.set('lat', lat)
  threeHourUrl.searchParams.set('lon', lon)

  const [hourlyPayload, threeHourPayload] = await Promise.all([
    fetchJson(hourlyUrl, signal, fetcher),
    fetchJson(threeHourUrl, signal, fetcher),
  ])
  if (!isHourlyWorkerPayload(hourlyPayload)) {
    throw new TypeError('The telemetry Worker returned an invalid hourly payload.')
  }
  if (!isThreeHourWorkerPayload(threeHourPayload)) {
    throw new TypeError('The telemetry Worker returned an invalid three-hour payload.')
  }

  const panelLocation = { name: location.label, lat: location.lat, lon: location.lon }
  const hourly = hourlyPayload.hourly.hourly
  const rawTransparency: unknown = {
    ...threeHourPayload.sevenTimer,
    airQuality: threeHourPayload.airQuality,
    location: panelLocation,
  }
  if (!isSevenTimerRawPayload(rawTransparency)) {
    throw new TypeError('The telemetry Worker returned invalid transparency data.')
  }

  // The Worker requests mph for surface wind; the upper-air formatter expects m/s.
  const rawUpperAir = {
    location: panelLocation,
    hourly: {
      time: hourly.time,
      wind_speed_250hPa: hourly.wind_speed_250hPa.map((speed) =>
        speed === null ? null : speed / METERS_PER_SECOND_TO_MPH,
      ),
      wind_speed_300hPa: hourly.wind_speed_300hPa.map((speed) =>
        speed === null ? null : speed / METERS_PER_SECOND_TO_MPH,
      ),
      wind_speed_500hPa: hourly.wind_speed_500hPa.map((speed) =>
        speed === null ? null : speed / METERS_PER_SECOND_TO_MPH,
      ),
      wind_direction_250hPa: hourly.wind_direction_250hPa,
      wind_direction_500hPa: hourly.wind_direction_500hPa,
    },
  }
  const formattedUpperAir = formatUpperAirWind(rawUpperAir, now)
  const formattedTransparency = formatTransparency(rawTransparency, now)

  return {
    'night-forecast': formatNightForecast({ location: panelLocation, hourly }, now),
    transparency: formattedTransparency,
    'astronomical-seeing': formatSeeingRaw(rawTransparency, now),
    'dew-point': formatDewPoint({ location: panelLocation, hourly }, now),
    wind: formatWind({ location: panelLocation, hourly }, now),
    'upper-air-wind': formattedUpperAir,
    'vector-wind-shear': {
      location: formattedUpperAir.location,
      forecast: formattedUpperAir.shearForecast,
    },
  }
}
