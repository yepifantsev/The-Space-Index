import { fetchJson } from '../lib/http.ts'
import type { FetcherSource } from '../lib/fetcher.types.ts'
import { 
  title, 
  attribution, 
  formatRaw,
  type NewsRawPayload,
  type FormattedNewsData,
} from '../../src/formatters/news.formatter.ts'

// Spaceflight News API v4.
const ENDPOINT = 'https://api.spaceflightnewsapi.net/v4/articles/?limit=10'

async function fetchRaw(): Promise<NewsRawPayload> {
  return fetchJson<NewsRawPayload>(ENDPOINT)
}

const newsFetcher: FetcherSource<NewsRawPayload, FormattedNewsData> = {
  name: 'news',
  title,
  attribution,
  fetchRaw,
  formatRaw,
  async fetch() {
    return formatRaw(await fetchRaw())
  },
}

export default newsFetcher
