import { fetchJson } from '../lib/http.ts'
import {
  hasOptionalProperty,
  isArrayOf,
  isNumber,
  isRecord,
  isString,
} from '../lib/json-guards.ts'
import type { FetchContext, FetcherSource } from '../lib/fetcher.types.ts'
import { toUtcDateString } from '../lib/time.ts'
import {
  title,
  attribution,
  formatRaw,
  type NeoRawPayload,
  type FormattedNeoData,
} from '../../src/formatters/neo.formatter.ts'

type CadApiResponse = NonNullable<NeoRawPayload['cad']>
type SentryApiResponse = NonNullable<NeoRawPayload['sentry']>

function isNeoApiValue(value: unknown): value is string | number | null {
  return value === null || isString(value) || isNumber(value)
}

function isSentryRow(value: unknown): value is NonNullable<SentryApiResponse['data']>[number] {
  return isArrayOf(value, isNeoApiValue) ||
    (isRecord(value) && Object.values(value).every(isNeoApiValue))
}

function isCadApiResponse(value: unknown): value is CadApiResponse {
  return isRecord(value) &&
    hasOptionalProperty(value, 'fields', (fields) => isArrayOf(fields, isString)) &&
    hasOptionalProperty(value, 'data', (data) => isArrayOf(data, (row) => isArrayOf(row, isNeoApiValue)))
}

function isSentryApiResponse(value: unknown): value is SentryApiResponse {
  return isRecord(value) &&
    hasOptionalProperty(value, 'fields', (fields) => isArrayOf(fields, isString)) &&
    hasOptionalProperty(value, 'data', (data) => isArrayOf(data, isSentryRow))
}

async function fetchRaw({ now = new Date() }: FetchContext = {}): Promise<NeoRawPayload> {
  const dateStart = toUtcDateString(now)
  const dateEnd = toUtcDateString(new Date(now.getTime() + 30 * 86400000))
  const cadUrl =
      'https://ssd-api.jpl.nasa.gov/cad.api' +
      `?date-min=${dateStart}&date-max=${dateEnd}` +
      '&dist-max=0.05&limit=100'
    const sentryUrl = 'https://ssd-api.jpl.nasa.gov/sentry.api'
  const [cad, sentry] = await Promise.all([
      fetchJson(cadUrl, isCadApiResponse),
      fetchJson(sentryUrl, isSentryApiResponse).catch((error: unknown) => {
      const message = error instanceof Error ? error.message : String(error)
      console.warn(`NEO Sentry data unavailable: ${message}`)
      return { fields: [], data: [] }
    }),
  ])
  return { cad, sentry }
}

const neo: FetcherSource<NeoRawPayload, FormattedNeoData> = {
  name: 'neo',
  title,
  attribution,
  fetchRaw,
  formatRaw,
  async fetch({ now = new Date() }: FetchContext = {}) {
    return formatRaw(await fetchRaw({ now }))
  },
}

export default neo
