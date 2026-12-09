import { fetchJson } from '../lib/http.ts'
import { hasOptionalProperty, isRecord, isString } from '../lib/json-guards.ts'
import { configuredPlanetObserverLocation } from '../lib/location.ts'
import type { FetchContext, FetcherSource } from '../lib/fetcher.types.ts'
import {
  formatSaturnObservation,
  saturnAttribution,
  saturnTitle,
  type HorizonsEphemerisResponse,
  type SaturnMoonEphemerisInput,
  type SaturnObservation,
} from '../../src/formatters/planet-observations.formatter.ts'

const SATURN_MOONS = [
  { name: 'Titan', command: "'606'" },
  { name: 'Rhea', command: "'605'" },
  { name: 'Dione', command: "'604'" },
  { name: 'Tethys', command: "'603'" },
] as const

function isHorizonsEphemerisResponse(value: unknown): value is HorizonsEphemerisResponse {
  return isRecord(value) &&
    hasOptionalProperty(value, 'error', isString) &&
    hasOptionalProperty(value, 'result', isString)
}

function horizonsDateTime(date: Date): string {
  return date.toISOString().replace('T', ' ').replace(/\.\d{3}Z$/, '')
}

async function fetchMoonRaw(
  command: string,
  now: Date,
): Promise<HorizonsEphemerisResponse> {
  const params = new URLSearchParams({
    format: 'json',
    OBJ_DATA: 'NO',
    MAKE_EPHEM: 'YES',
    EPHEM_TYPE: 'OBSERVER',
    COMMAND: command,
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

async function fetchRaw({ now = new Date() }: FetchContext = {}): Promise<SaturnMoonEphemerisInput[]> {
  return Promise.all(
    SATURN_MOONS.map(async ({ name, command }) => ({
      name,
      response: await fetchMoonRaw(command, now),
    })),
  )
}

function formatRaw(
  raw: SaturnMoonEphemerisInput[],
  { now = new Date() }: FetchContext = {},
): SaturnObservation {
  return formatSaturnObservation(raw, {
    now,
    observer: configuredPlanetObserverLocation(),
  })
}

const saturn: FetcherSource<SaturnMoonEphemerisInput[], SaturnObservation> = {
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
