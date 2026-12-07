import { fetchJson } from '../lib/http.ts'
import { configuredPlanetObserverLocation } from '../lib/location.ts'
import type { FetchContext, FetcherSource } from '../lib/fetcher.types.ts'
import {
  formatJupiterObservation,
  jupiterAttribution,
  jupiterTitle,
  type JupiterEphemerisResponse,
  type JupiterObservation,
} from '../../src/formatters/planet-observations.formatter.ts'

function isoDateTime(date: Date): string {
  return date.toISOString().replace(/\.\d{3}Z$/, '')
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
    observer: configuredPlanetObserverLocation(),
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
