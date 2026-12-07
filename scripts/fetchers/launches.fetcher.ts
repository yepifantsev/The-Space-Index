import { fetchJson } from '../lib/http.ts'
import { hasOptionalProperty, isArrayOf, isRecord, isString, isStringOrNull } from '../lib/json-guards.ts'
import type { FetcherSource } from '../lib/fetcher.types.ts'
import { 
  title, 
  attribution, 
  formatRaw,
  type RawLaunchItem,
  type LaunchesRawPayload,
  type FormattedLaunchesData,
} from '../../src/formatters/launches.formatter.ts'

// The Space Devs Launch Library 2 (free tier is rate-limited to ~15 req/hour).
const ENDPOINT = 'https://ll.thespacedevs.com/2.3.0/launches/upcoming/?limit=10'

function isOptionalTextRecord(value: unknown, keys: string[]): boolean {
  return value === null || (
    isRecord(value) &&
    keys.every((key) => hasOptionalProperty(value, key, isStringOrNull))
  )
}

function isRawLaunchItem(value: unknown): value is RawLaunchItem {
  return isRecord(value) &&
    isString(value.id) &&
    isString(value.name) &&
    isString(value.net) &&
    hasOptionalProperty(value, 'status', (status) => isOptionalTextRecord(status, ['abbrev', 'name'])) &&
    hasOptionalProperty(
      value,
      'launch_service_provider',
      (provider) => isOptionalTextRecord(provider, ['name']),
    ) &&
    hasOptionalProperty(value, 'pad', (pad) => {
      if (pad === null) return true
      return isRecord(pad) &&
        hasOptionalProperty(pad, 'name', isStringOrNull) &&
        hasOptionalProperty(pad, 'location', (location) => isOptionalTextRecord(location, ['name']))
    })
}

function isLaunchesRawPayload(value: unknown): value is LaunchesRawPayload {
  return isRecord(value) &&
    hasOptionalProperty(value, 'results', (results) => isArrayOf(results, isRawLaunchItem))
}

async function fetchRaw(): Promise<LaunchesRawPayload> {
  return fetchJson(ENDPOINT, isLaunchesRawPayload)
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
