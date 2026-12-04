import { fetchJson } from '../lib/http.ts'
import { DEFAULT_LOCATION } from '../lib/location.ts'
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

async function fetchRaw(): Promise<SevenTimerRawPayload> {
  const lat = Number(process.env.SITE_LAT || DEFAULT_LOCATION.lat)
  const lon = Number(process.env.SITE_LON || DEFAULT_LOCATION.lon)
  const [data, airQuality] = await Promise.all([
    fetchJson<SevenTimerApiResponse>(
        'https://www.7timer.info/bin/api.pl' +
        `?lon=${lon}&lat=${lat}&product=astro&output=json`,
    ),
    fetchJson<OpenMeteoAirQualityResponse>(
        'https://air-quality-api.open-meteo.com/v1/air-quality' +
        `?latitude=${lat}&longitude=${lon}` +
        '&hourly=aerosol_optical_depth,dust,pm2_5&timezone=UTC&past_days=1&forecast_days=5',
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
