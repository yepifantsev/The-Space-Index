import { fetchJson } from '../lib/http.ts'
import {
  hasOptionalProperty,
  isArrayOf,
  isNullableArrayOf,
  isNumber,
  isRecord,
  isString,
  isStringOrNumber,
} from '../lib/json-guards.ts'
import { configuredLocation } from '../lib/location.ts'
import { openMeteoLocationParams } from '../lib/open-meteo.ts'
import type { FetchContext, FetcherSource } from '../lib/fetcher.types.ts'
import {
  title,
  attribution,
  formatRaw,
  type SevenTimerRawPayload,
  type FormattedTransparencyData,
} from '../../src/formatters/transparency.formatter.ts'

type SevenTimerApiResponse = Omit<SevenTimerRawPayload, 'airQuality' | 'location'>
type OpenMeteoAirQualityResponse = NonNullable<SevenTimerRawPayload['airQuality']>

function isSevenTimerRawRow(value: unknown): value is NonNullable<SevenTimerRawPayload['dataseries']>[number] {
  return isRecord(value) &&
    hasOptionalProperty(value, 'timepoint', isStringOrNumber) &&
    hasOptionalProperty(value, 'transparency', isStringOrNumber) &&
    hasOptionalProperty(value, 'seeing', isStringOrNumber)
}

function isSevenTimerApiResponse(value: unknown): value is SevenTimerApiResponse {
  return isRecord(value) &&
    hasOptionalProperty(value, 'init', isStringOrNumber) &&
    hasOptionalProperty(value, 'dataseries', (rows) => isArrayOf(rows, isSevenTimerRawRow))
}

function isOpenMeteoAirQualityResponse(value: unknown): value is OpenMeteoAirQualityResponse {
  if (!isRecord(value)) return false
  return hasOptionalProperty(value, 'hourly', (hourly) =>
    isRecord(hourly) &&
    hasOptionalProperty(hourly, 'time', (items) => isNullableArrayOf(items, isString)) &&
    hasOptionalProperty(hourly, 'aerosol_optical_depth', (items) => isNullableArrayOf(items, isNumber)) &&
    hasOptionalProperty(hourly, 'dust', (items) => isNullableArrayOf(items, isNumber)) &&
    hasOptionalProperty(hourly, 'pm2_5', (items) => isNullableArrayOf(items, isNumber)),
  )
}

async function fetchRaw(): Promise<SevenTimerRawPayload> {
  const location = configuredLocation()
  const { lat, lon } = location
  const [data, airQuality] = await Promise.all([
    fetchJson(
        'https://www.7timer.info/bin/api.pl' +
        `?lon=${lon}&lat=${lat}&product=astro&output=json`,
        isSevenTimerApiResponse,
    ),
    fetchJson(
        'https://air-quality-api.open-meteo.com/v1/air-quality' +
        `?${openMeteoLocationParams(location)}` +
        '&hourly=aerosol_optical_depth,dust,pm2_5&timezone=UTC&past_days=1&forecast_days=5',
        isOpenMeteoAirQualityResponse,
    ),
  ])
  return { ...data, airQuality, location: { lat, lon } }
}

const transparency: FetcherSource<SevenTimerRawPayload, FormattedTransparencyData> = {
  name: 'transparency',
  title,
  attribution,
  fetchRaw,
  formatRaw,
  async fetch({ now = new Date() }: FetchContext = {}) {
    return formatRaw(await fetchRaw(), now)
  },
}

export default transparency
