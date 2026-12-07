import { fetchJson } from '../lib/http.ts'
import { DEFAULT_LOCATION } from '../lib/location.ts'
import type { FetchContext, FetcherSource } from '../lib/fetcher.types.ts'
import {
  formatJupiterObservation,
  jupiterAttribution,
  jupiterTitle,
  type JupiterEphemerisResponse,
  type JupiterObservation,
  type PlanetObserverLocation,
} from '../../src/formatters/planet-observations.formatter.ts'

function isoDateTime(date: Date): string {
  return date.toISOString().replace(/\.\d{3}Z$/, '')
}

function configuredObserverLocation(): PlanetObserverLocation {
  const lat = Number(process.env.SITE_LAT || DEFAULT_LOCATION.lat)
  const lon = Number(process.env.SITE_LON || DEFAULT_LOCATION.lon)
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
    throw new Error('SITE_LAT must be a number between -90 and 90')
  }
  if (!Number.isFinite(lon) || lon < -180 || lon > 180) {
    throw new Error('SITE_LON must be a number between -180 and 180')
  }
  return { lat, lon }
}

async function fetchRaw({ now = new Date() }: FetchContext = {}): Promise<JupiterEphemerisResponse> {
  const epoch = encodeURIComponent(isoDateTime(now))
  const url = `https://ssp.imcce.fr/webservices/vo-tools/jgrs/ephemeris/${epoch}`
  return fetchJson<JupiterEphemerisResponse>(url)
}

function formatRaw(
  raw: JupiterEphemerisResponse,
  { now = new Date() }: FetchContext = {},
): JupiterObservation {
  return formatJupiterObservation(raw, {
    now,
    observer: configuredObserverLocation(),
  })
}

const jupiter: FetcherSource<JupiterEphemerisResponse, JupiterObservation> = {
  name: 'jupiter',
  title: jupiterTitle,
  attribution: jupiterAttribution,
  fetchRaw,
  formatRaw,
  async fetch(context: FetchContext = {}) {
    return formatRaw(await fetchRaw(context), context)
  },
}

export default jupiter
