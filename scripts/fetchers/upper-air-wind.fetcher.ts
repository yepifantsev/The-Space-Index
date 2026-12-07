import { fetchJson } from '../lib/http.ts'
import { configuredLocation } from '../lib/location.ts'
import { OPEN_METEO_FORECAST_ENDPOINT, openMeteoLocationParams } from '../lib/open-meteo.ts'
import type { FetcherSource } from '../lib/fetcher.types.ts'
import { 
  title, 
  attribution, 
  formatRaw,
  type UpperAirWindRawPayload,
  type FormattedUpperAirWindData,
} from '../../src/formatters/upper-air-wind.formatter.ts'

// Simlar to the Wind fetcher
interface OpenMeteoWindResponse {
  hourly?: UpperAirWindRawPayload['hourly']
}

// Also trying standalone fetch function
async function fetchRaw(): Promise<UpperAirWindRawPayload> {
  const location = configuredLocation()
  const { lat, lon } = location
  const raw = await fetchJson<OpenMeteoWindResponse>(
    `${OPEN_METEO_FORECAST_ENDPOINT}?${openMeteoLocationParams(location)}` +
    '&hourly=wind_speed_250hPa,wind_speed_300hPa,wind_speed_500hPa,wind_direction_250hPa,wind_direction_500hPa' +
    '&wind_speed_unit=ms&timezone=UTC&past_hours=24&forecast_hours=72',
  )
  return { location: { lat, lon }, hourly: raw.hourly ?? {} }
}

const upperAirWind: FetcherSource<UpperAirWindRawPayload, FormattedUpperAirWindData> = {
  name: 'upper-air-wind',
  title,
  attribution,
  fetchRaw,
  formatRaw,
  async fetch({ now = new Date() } = {}) {
    return formatRaw(await fetchRaw(), now)
  },
}

export default upperAirWind
