import { fetchJson } from '../lib/http.ts'
import { hasOptionalProperty, isRecord, isString } from '../lib/json-guards.ts'
import { configuredPlanetObserverLocation } from '../lib/location.ts'
import type { FetchContext, FetcherSource } from '../lib/fetcher.types.ts'
import {
  formatSaturnObservation,
  saturnAttribution,
  saturnTitle,
  type HorizonsEphemerisResponse,
  type SaturnObservation,
} from '../../src/formatters/planet-observations.formatter.ts'

function isHorizonsEphemerisResponse(value: unknown): value is HorizonsEphemerisResponse {
  return isRecord(value) &&
    hasOptionalProperty(value, 'error', isString) &&
    hasOptionalProperty(value, 'result', isString)
}

function horizonsDateTime(date: Date): string {
  return date.toISOString().replace('T', ' ').replace(/\.\d{3}Z$/, '')
}

async function fetchRaw({ now = new Date() }: FetchContext = {}): Promise<HorizonsEphemerisResponse> {
  const params = new URLSearchParams({
    format: 'json',
    OBJ_DATA: 'NO',
    MAKE_EPHEM: 'YES',
    EPHEM_TYPE: 'OBSERVER',
    COMMAND: "'606'",
    CENTER: "'500@699'",
    TLIST: `'${horizonsDateTime(now)}'`,
    TLIST_TYPE: 'CAL',
    QUANTITIES: "'1,20'",
    ANG_FORMAT: 'DEG',
    CSV_FORMAT: 'YES',
  })
  return fetchJson(
    `https://ssd.jpl.nasa.gov/api/horizons.api?${params.toString()}`,
    isHorizonsEphemerisResponse,
  )
}

function formatRaw(
  raw: HorizonsEphemerisResponse,
  { now = new Date() }: FetchContext = {},
): SaturnObservation {
  return formatSaturnObservation(raw, {
    now,
    observer: configuredPlanetObserverLocation(),
  })
}

const saturn: FetcherSource<HorizonsEphemerisResponse, SaturnObservation> = {
  name: 'saturn',
  title: saturnTitle,
  attribution: saturnAttribution,
  fetchRaw,
  formatRaw,
  async fetch(context: FetchContext = {}) {
    return formatRaw(await fetchRaw(context), context)
  },
}

export default saturn
