import { fetchJson } from '../lib/http.ts'
import { DEFAULT_LOCATION } from '../lib/location.ts'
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
  const lat = Number(process.env.SITE_LAT || DEFAULT_LOCATION.lat)
  const lon = Number(process.env.SITE_LON || DEFAULT_LOCATION.lon)
  const raw = await fetchJson<OpenMeteoWindResponse>(
    'https://api.open-meteo.com/v1/forecast' +
    `?latitude=${lat}&longitude=${lon}` +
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
