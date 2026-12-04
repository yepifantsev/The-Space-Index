import type { AttributionLink } from '../../src/formatters/transparency.formatter.ts'

/* All fetchers will share one clean type definition */

export interface FetchContext {
  now?: Date
}

export interface FetcherSource<TRaw = any, TFormatted = any> {
  name: string
  title: string
  attribution?: AttributionLink | AttributionLink[] | null
  fetchRaw?: () => Promise<TRaw>
  formatRaw?: (raw: TRaw, context?: FetchContext) => TFormatted
  fetch: (context?: FetchContext) => Promise<TFormatted>
}
