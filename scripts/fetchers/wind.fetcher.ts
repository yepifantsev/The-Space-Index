import { fetchJson } from '../lib/http.ts'
import { DEFAULT_LOCATION } from '../lib/location.ts'
import type { FetcherSource } from '../lib/fetcher.types.ts'
import { WIND_SPEED_UNIT } from '../../src/constants/units.ts'
import { 
  title, 
  attribution, 
  formatRaw,
  type WindRawPayload,
  type FormattedWindData,
} from '../../src/formatters/wind.formatter.ts'

// Helper interface for the raw JSON shape returned directly by the Open-Meteo endpoint
interface OpenMeteoWindResponse {
  hourly?: WindRawPayload['hourly']
}

// standalone fetch function
async function fetchRaw(): Promise<WindRawPayload> {
  const lat = Number(process.env.SITE_LAT || DEFAULT_LOCATION.lat)
  const lon = Number(process.env.SITE_LON || DEFAULT_LOCATION.lon)
  const raw = await fetchJson<OpenMeteoWindResponse>(
    'https://api.open-meteo.com/v1/forecast' +
    `?latitude=${lat}&longitude=${lon}` +
    `&hourly=wind_speed_10m&wind_speed_unit=${WIND_SPEED_UNIT}&timezone=UTC&past_hours=24&forecast_hours=72`,
  )
  return { location: { lat, lon }, hourly: raw.hourly ?? {} }
}

// Typing the exported object with FetcherSource<TRaw, TFormatted> tells TypeScript
// to verify that fetchRaw(), formatRaw(), and fetch() all agree on input/output types.
const windFetcher: FetcherSource<WindRawPayload, FormattedWindData> = {
  name: 'wind',
  title,
  attribution,
  fetchRaw,
  formatRaw,
  async fetch({ now = new Date() } = {}) {
    return formatRaw(await fetchRaw(), now)
  },
}

export default windFetcher
