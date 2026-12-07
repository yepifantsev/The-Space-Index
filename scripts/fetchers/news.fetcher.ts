import { fetchJson } from '../lib/http.ts'
import { hasOptionalProperty, isArrayOf, isRecord, isString, isStringOrNumber } from '../lib/json-guards.ts'
import type { FetcherSource } from '../lib/fetcher.types.ts'
import { 
  title, 
  attribution, 
  formatRaw,
  type RawNewsArticle,
  type NewsRawPayload,
  type FormattedNewsData,
} from '../../src/formatters/news.formatter.ts'

// Spaceflight News API v4.
const ENDPOINT = 'https://api.spaceflightnewsapi.net/v4/articles/?limit=10'

function isRawNewsArticle(value: unknown): value is RawNewsArticle {
  return isRecord(value) &&
    isStringOrNumber(value.id) &&
    isString(value.title) &&
    isString(value.url) &&
    isString(value.news_site) &&
    isString(value.summary) &&
    isString(value.published_at)
}

function isNewsRawPayload(value: unknown): value is NewsRawPayload {
  return isRecord(value) &&
    hasOptionalProperty(value, 'results', (results) => isArrayOf(results, isRawNewsArticle))
}

async function fetchRaw(): Promise<NewsRawPayload> {
  return fetchJson(ENDPOINT, isNewsRawPayload)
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
