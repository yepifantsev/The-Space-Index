import { fetchJson } from '../lib/http.ts'
import { hasOptionalProperty, isNullableArrayOf, isNumber, isRecord, isString } from '../lib/json-guards.ts'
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

function isOpenMeteoDewPointResponse(value: unknown): value is OpenMeteoDewPointResponse {
  if (!isRecord(value)) return false
  return hasOptionalProperty(value, 'hourly', (hourly) =>
    isRecord(hourly) &&
    hasOptionalProperty(hourly, 'time', (items) => isNullableArrayOf(items, isString)) &&
    hasOptionalProperty(hourly, 'temperature_2m', (items) => isNullableArrayOf(items, isNumber)) &&
    hasOptionalProperty(hourly, 'dew_point_2m', (items) => isNullableArrayOf(items, isNumber)),
  )
}

async function fetchRaw(): Promise<DewPointRawPayload> {
  const location = configuredLocation()
  const { lat, lon } = location
  const raw = await fetchJson(
    `${OPEN_METEO_FORECAST_ENDPOINT}?${openMeteoLocationParams(location)}` +
    '&hourly=temperature_2m,dew_point_2m&temperature_unit=celsius&timezone=UTC&past_hours=24&forecast_hours=72',
    isOpenMeteoDewPointResponse,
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