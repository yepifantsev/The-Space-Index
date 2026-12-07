import type { AttributionLink } from '../../src/types/attribution.ts'

/* All fetchers will share one clean type definition */

export interface FetchContext {
  now?: Date
}

export interface FetcherSource<TRaw = unknown, TFormatted = unknown> {
  name: string
  title: string
  attribution?: AttributionLink | AttributionLink[] | null
  fetchRaw?: () => Promise<TRaw>
  formatRaw?(raw: TRaw, context?: FetchContext): TFormatted
  fetch: (context?: FetchContext) => Promise<TFormatted>
}
