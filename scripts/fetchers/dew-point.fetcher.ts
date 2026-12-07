import { fetchJson } from '../lib/http.ts'
import { configuredLocation } from '../lib/location.ts'
import { OPEN_METEO_FORECAST_ENDPOINT, openMeteoLocationParams } from '../lib/open-meteo.ts'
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
  const location = configuredLocation()
  const { lat, lon } = location
  const raw = await fetchJson<OpenMeteoDewPointResponse>(
    `${OPEN_METEO_FORECAST_ENDPOINT}?${openMeteoLocationParams(location)}` +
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