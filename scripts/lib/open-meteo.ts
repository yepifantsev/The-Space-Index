import type { Coordinates } from './location.ts'

export const OPEN_METEO_FORECAST_ENDPOINT = 'https://api.open-meteo.com/v1/forecast'

export function openMeteoLocationParams(location: Coordinates): string {
  return `latitude=${location.lat}&longitude=${location.lon}`
}
