import { fetchJson } from '../lib/http.ts'
import type { FetcherSource } from '../lib/fetcher.types.ts'
import { 
  title, 
  attribution, 
  formatRaw,
  isSpaceWeatherRawPayload,
  type SpaceWeatherRawPayload,
  type FormattedSpaceWeatherData,
} from '../../src/formatters/space-weather.formatter.ts'

// NOAA SWPC planetary K-index (3-hour values, last ~7 days). time_tag values are UTC.
const ENDPOINT = 'https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json'

async function fetchRaw(): Promise<SpaceWeatherRawPayload> {
  return fetchJson(ENDPOINT, isSpaceWeatherRawPayload)
}

const kpFetcher: FetcherSource<SpaceWeatherRawPayload, FormattedSpaceWeatherData> = {
  name: 'space-weather',
  title,
  attribution,
  fetchRaw,
  formatRaw,
  async fetch() {
    return formatRaw(await fetchRaw())
  },
}

export default kpFetcher
