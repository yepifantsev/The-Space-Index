export interface TelemetryLocation {
  readonly lat: number
  readonly lon: number
}

export const OPEN_METEO_FORECAST_ENDPOINT = 'https://api.open-meteo.com/v1/forecast'
export const OPEN_METEO_AIR_QUALITY_ENDPOINT = 'https://air-quality-api.open-meteo.com/v1/air-quality'
export const SEVEN_TIMER_ASTRO_ENDPOINT = 'https://www.7timer.info/bin/api.pl'

export function openMeteoLocationParams(location: TelemetryLocation): string {
  return `latitude=${location.lat}&longitude=${location.lon}`
}

export function buildOpenMeteoForecastUrl(location: TelemetryLocation, query: string): string {
  return `${OPEN_METEO_FORECAST_ENDPOINT}?${openMeteoLocationParams(location)}&${query}`
}

export function buildOpenMeteoAirQualityUrl(location: TelemetryLocation, query: string): string {
  return `${OPEN_METEO_AIR_QUALITY_ENDPOINT}?${openMeteoLocationParams(location)}&${query}`
}

export function buildSevenTimerAstroUrl(location: TelemetryLocation): string {
  return `${SEVEN_TIMER_ASTRO_ENDPOINT}?lon=${location.lon}&lat=${location.lat}&product=astro&output=json`
}
