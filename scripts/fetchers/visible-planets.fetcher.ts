import { fetchText } from '../lib/http.ts'
import { configuredLocation } from '../lib/location.ts'
import type { FetchContext, FetcherSource } from '../lib/fetcher.types.ts'
import {
  title,
  attribution,
  formatRaw,
  type VisiblePlanetsRawPayload,
  type FormattedVisiblePlanetsData,
} from '../../src/formatters/visible-planets.formatter.ts'

const PLANETS = [
  { name: 'Mercury', id: '199', icon: '☿' },
  { name: 'Venus', id: '299', icon: '♀' },
  { name: 'Mars', id: '499', icon: '♂' },
  { name: 'Jupiter', id: '599', icon: '♃' },
  { name: 'Saturn', id: '699', icon: '♄' },
  { name: 'Uranus', id: '799', icon: '⛢' },
  { name: 'Neptune', id: '899', icon: '♆' },
] as const

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function formatHorizonsDate(date: Date): string {
  return (
    `${date.getUTCFullYear()}-${MONTHS[date.getUTCMonth()]}-` +
    `${String(date.getUTCDate()).padStart(2, '0')} ${String(date.getUTCHours()).padStart(2, '0')}:00`
  )
}

async function fetchRaw({ now = new Date() }: FetchContext = {}): Promise<VisiblePlanetsRawPayload> {
  const { lat, lon } = configuredLocation()
  const eastLon = lon >= 0 ? lon : 360 + lon
  const start = formatHorizonsDate(new Date(Math.floor(now.getTime() / 3600000) * 3600000))
  const stop = formatHorizonsDate(new Date(now.getTime() + 36 * 3600000))

  const horizons: Array<{ name: string; text: string }> = []
  for (const planet of PLANETS) {
    const url =
      'https://ssd.jpl.nasa.gov/api/horizons.api' +
      '?format=text&OBJ_DATA=NO&MAKE_EPHEM=YES&EPHEM_TYPE=OBSERVER' +
      `&COMMAND='${planet.id}'&CENTER='coord@399'` +
      `&SITE_COORD='${eastLon},${lat},0'` +
      `&START_TIME='${start}'&STOP_TIME='${stop}'&STEP_SIZE='10 min'` +
      "&QUANTITIES=1,4,9,20&ANG_FORMAT='DEG'"
    // Once QUANTITIES=1,4,9,20&ANG_FORMAT='DEG' is set, Horizons outputs columns in this exact order: 
    // R.A._(ICRF), DEC__(ICRF), Azi_(a-app), Elev_(a-app), APmag, S-brt, delta, deldot,
    // which maps 1-to-1 to values[0] through values[4] in parseHorizons function.
    const text = await fetchText(url)
    horizons.push({ name: planet.name, text })
  }
  return { location: { lat, lon }, horizons }
}

const visiblePlanets: FetcherSource<VisiblePlanetsRawPayload, FormattedVisiblePlanetsData> = {
  name: 'visible-planets',
  title,
  attribution,
  fetchRaw,
  formatRaw,
  async fetch({ now = new Date() }: FetchContext = {}) {
    return formatRaw(await fetchRaw({ now }), now)
  },
}

export default visiblePlanets
