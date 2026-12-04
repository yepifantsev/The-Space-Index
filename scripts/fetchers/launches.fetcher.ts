import { fetchJson } from '../lib/http.ts'
import type { FetcherSource } from '../lib/fetcher.types.ts'
import { 
  title, 
  attribution, 
  formatRaw,
  type LaunchesRawPayload,
  type FormattedLaunchesData,
} from '../../src/formatters/launches.formatter.ts'

// The Space Devs Launch Library 2 (free tier is rate-limited to ~15 req/hour).
const ENDPOINT = 'https://ll.thespacedevs.com/2.3.0/launches/upcoming/?limit=10'

async function fetchRaw(): Promise<LaunchesRawPayload> {
  return fetchJson<LaunchesRawPayload>(ENDPOINT)
}

const launchesFetcher: FetcherSource<LaunchesRawPayload, FormattedLaunchesData> = {
  name: 'launches',
  title,
  attribution,
  fetchRaw,
  formatRaw,
  async fetch() {
    return formatRaw(await fetchRaw())
  },
}

export default launchesFetcher
