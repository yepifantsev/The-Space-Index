import { configuredLocation, configuredLocationName } from '../lib/location.ts'
import type { FetchContext, FetcherSource } from '../lib/fetcher.types.ts'
import {
  attribution,
  title,
  formatEclipses,
  type EclipsesRawPayload,
  type FormattedEclipsesData,
} from '../../src/formatters/eclipses.formatter.ts'

export { formatEclipses }

async function fetchRaw(): Promise<EclipsesRawPayload> {
  const location = configuredLocation()
  const locationName = configuredLocationName()
  return {
    location: {
      name: locationName,
      lat: location.lat,
      lon: location.lon,
    },
  }
}

function formatRaw(
  raw: EclipsesRawPayload,
  { now = new Date() }: FetchContext = {},
): FormattedEclipsesData {
  return formatEclipses(raw, now)
}

const eclipses: FetcherSource<EclipsesRawPayload, FormattedEclipsesData> = {
  name: 'eclipses',
  title,
  attribution,
  fetchRaw,
  formatRaw,
  async fetch({ now = new Date() }: FetchContext = {}) {
    const raw = await fetchRaw()
    return formatRaw(raw, { now })
  },
}

export default eclipses
