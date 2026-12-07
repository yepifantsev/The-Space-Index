import { fetchJson } from '../lib/http.ts'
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

async function fetchRaw({ now = new Date() }: FetchContext = {}): Promise<NeoRawPayload> {
  const dateStart = toUtcDateString(now)
  const dateEnd = toUtcDateString(new Date(now.getTime() + 30 * 86400000))
  const cadUrl =
      'https://ssd-api.jpl.nasa.gov/cad.api' +
      `?date-min=${dateStart}&date-max=${dateEnd}` +
      '&dist-max=0.05&limit=100'
    const sentryUrl = 'https://ssd-api.jpl.nasa.gov/sentry.api'
  const [cad, sentry] = await Promise.all([
    fetchJson<CadApiResponse>(cadUrl),
    fetchJson<SentryApiResponse>(sentryUrl).catch((error: unknown) => {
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
