import { fetchJson } from '../lib/http.ts'
import { DEFAULT_LOCATION } from '../lib/location.ts'
import type { FetcherSource } from '../lib/fetcher.types.ts'
import { 
  title, 
  attribution, 
  formatRaw,
  type NightForecastRawPayload,
  type FormattedNightForecastData
} from '../../src/formatters/night-forecast.formatter.ts'

interface OpenMeteoCloudResponse {
  hourly?: NightForecastRawPayload['hourly']
}

// standalone fetch function
async function fetchRaw(): Promise<NightForecastRawPayload> {
  const lat = Number(process.env.SITE_LAT || DEFAULT_LOCATION.lat)
  const lon = Number(process.env.SITE_LON || DEFAULT_LOCATION.lon)
  const locationName = (process.env.SITE_LOCATION_NAME || 'Greenwich, UK')
      .replace(/^["']|["']$/g, '')
      .trim()
  const url =
    'https://api.open-meteo.com/v1/forecast' +
      `?latitude=${lat}&longitude=${lon}` +
      '&hourly=cloud_cover,cloud_cover_high,cloud_cover_mid,cloud_cover_low,visibility,is_day' +
      '&timezone=UTC&past_hours=24&forecast_hours=72'

  const raw = await fetchJson<OpenMeteoCloudResponse>(url)
  return {
    location: { name: locationName, lat, lon },
    hourly: raw.hourly ?? {},
  }
}

// Open-Meteo hourly cloud cover for the configured observing location.
// Override with SITE_LAT / SITE_LON / SITE_LOCATION_NAME environment variables.
// Times are requested in UTC and stored as ISO strings so browsers display them correctly.
const cloudFetcher: FetcherSource<NightForecastRawPayload, FormattedNightForecastData> = {
  name: 'night-forecast',
  title,
  attribution,
  fetchRaw,
  formatRaw,
  async fetch({ now = new Date() } = {}) {
    return formatRaw(await fetchRaw(), now)
  },
}

export default cloudFetcher
