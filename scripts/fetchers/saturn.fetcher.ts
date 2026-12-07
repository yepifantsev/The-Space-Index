import { fetchJson } from '../lib/http.ts'
import { DEFAULT_LOCATION } from '../lib/location.ts'
import type { FetchContext, FetcherSource } from '../lib/fetcher.types.ts'
import {
  formatSaturnObservation,
  saturnAttribution,
  saturnTitle,
  type HorizonsEphemerisResponse,
  type SaturnObservation,
  type PlanetObserverLocation,
} from '../../src/formatters/planet-observations.formatter.ts'

function horizonsDateTime(date: Date): string {
  return date.toISOString().replace('T', ' ').replace(/\.\d{3}Z$/, '')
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
  return fetchJson<HorizonsEphemerisResponse>(
    `https://ssd.jpl.nasa.gov/api/horizons.api?${params.toString()}`,
  )
}

function formatRaw(
  raw: HorizonsEphemerisResponse,
  { now = new Date() }: FetchContext = {},
): SaturnObservation {
  return formatSaturnObservation(raw, {
    now,
    observer: configuredObserverLocation(),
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
