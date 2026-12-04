import { fetchJson } from '../lib/http.ts'
import { DEFAULT_LOCATION } from '../lib/location.ts'
import type { FetcherSource } from '../lib/fetcher.types.ts'
import { 
  title, 
  attribution, 
  formatRaw,
  type DewPointRawPayload,
  type FormattedDewPointData,
} from '../../src/formatters/dew-point.formatter.ts'

interface OpenMeteoDewPointResponse {
  hourly?: DewPointRawPayload['hourly']
}

async function fetchRaw(): Promise<DewPointRawPayload> {
  const lat = Number(process.env.SITE_LAT || DEFAULT_LOCATION.lat)
  const lon = Number(process.env.SITE_LON || DEFAULT_LOCATION.lon)
  const raw = await fetchJson<OpenMeteoDewPointResponse>(
    'https://api.open-meteo.com/v1/forecast' +
    `?latitude=${lat}&longitude=${lon}` +
    '&hourly=temperature_2m,dew_point_2m&temperature_unit=celsius&timezone=UTC&past_hours=24&forecast_hours=72',
  )
  return { location: { lat, lon }, hourly: raw.hourly ?? {} }
}

const dewPoint: FetcherSource<DewPointRawPayload, FormattedDewPointData> = {
  name: 'dew-point',
  title,
  attribution,
  fetchRaw,
  formatRaw,
  async fetch({ now = new Date() } = {}) {
    return formatRaw(await fetchRaw(), now)
  },
}

export default dewPoint