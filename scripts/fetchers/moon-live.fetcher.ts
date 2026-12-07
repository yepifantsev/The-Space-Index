import { fetchJson } from '../lib/http.ts'
import { configuredLocation, configuredLocationName } from '../lib/location.ts'
import { OPEN_METEO_FORECAST_ENDPOINT, openMeteoLocationParams } from '../lib/open-meteo.ts'
import type { FetchContext, FetcherSource } from '../lib/fetcher.types.ts'
import {
  attribution,
  title,
  formatMoonLive,
  type MoonLiveRawPayload,
  type FormattedMoonLiveData,
} from '../../src/formatters/moon-live.formatter.ts'

export { formatMoonLive }

interface OpenMeteoMoonDailyResponse {
  daily?: MoonLiveRawPayload['daily']
}

async function fetchRaw(): Promise<MoonLiveRawPayload> {
  const location = configuredLocation()
  const { lat, lon } = location
  const locationName = configuredLocationName()
  const url =
      `${OPEN_METEO_FORECAST_ENDPOINT}?${openMeteoLocationParams(location)}` +
      '&daily=sunrise,sunset,moonrise,moonset&timezone=UTC&forecast_days=7'
  const raw = await fetchJson<OpenMeteoMoonDailyResponse>(url)
  return {
    location: { name: locationName, lat, lon },
    daily: raw.daily ?? {},
  }
}

function formatRaw(raw: MoonLiveRawPayload, { now = new Date() }: FetchContext = {}): FormattedMoonLiveData {
  return formatMoonLive(raw, now)
}

const moonLive: FetcherSource<MoonLiveRawPayload, FormattedMoonLiveData> = {
  name: 'moon-live',
  title,
  attribution,
  fetchRaw,
  formatRaw,
  async fetch({ now = new Date() }: FetchContext = {}) {
    const raw = await fetchRaw()
    return formatRaw(raw, { now })
  },
}

export default moonLive

