import { fetchJson } from '../lib/http.ts'
import { configuredLocation, configuredLocationName } from '../lib/location.ts'
import { OPEN_METEO_FORECAST_ENDPOINT, openMeteoLocationParams } from '../lib/open-meteo.ts'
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
  const location = configuredLocation()
  const { lat, lon } = location
  const locationName = configuredLocationName()
  const url =
    `${OPEN_METEO_FORECAST_ENDPOINT}?${openMeteoLocationParams(location)}` +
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
