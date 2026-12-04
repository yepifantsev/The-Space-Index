import { fetchJson } from '../lib/http.ts'
import { DEFAULT_LOCATION } from '../lib/location.ts'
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
  const lat = Number(process.env.SITE_LAT || DEFAULT_LOCATION.lat)
  const lon = Number(process.env.SITE_LON || DEFAULT_LOCATION.lon)
  const locationName = (process.env.SITE_LOCATION_NAME || 'Greenwich, UK')
    .replace(/^["']|["']$/g, '')
    .trim()
  const url =
      'https://api.open-meteo.com/v1/forecast' +
      `?latitude=${lat}&longitude=${lon}` +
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

