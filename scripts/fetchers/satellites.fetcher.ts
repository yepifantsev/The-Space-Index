import { fetchJson, fetchText } from '../lib/http.ts'
import { hasOptionalProperty, isArrayOf, isRecord, isString } from '../lib/json-guards.ts'
import * as satellite from 'satellite.js'
import { configuredLocation, type Coordinates } from '../lib/location.ts'
import { OPEN_METEO_FORECAST_ENDPOINT, openMeteoLocationParams } from '../lib/open-meteo.ts'
import type { FetchContext, FetcherSource } from '../lib/fetcher.types.ts'
import {
  title,
  attribution,
  type FormattedSatellitesData,
  type FormattedSatellite,
  type SatellitePass,
} from '../../src/formatters/satellites.formatter.ts'
import { resolveClockInput, toUtcIso, type ClockInput } from '../lib/time.ts'

export interface SatelliteSunDaily {
  sunrise?: string[]
  sunset?: string[]
}

export interface SatellitesRawPayload {
  location: Coordinates
  tle: string
  sun: SatelliteSunDaily
}

interface OpenMeteoSunResponse {
  daily?: SatelliteSunDaily
}

function isOpenMeteoSunResponse(value: unknown): value is OpenMeteoSunResponse {
  if (!isRecord(value)) return false
  return hasOptionalProperty(value, 'daily', (daily) =>
    isRecord(daily) &&
    hasOptionalProperty(daily, 'sunrise', (items) => isArrayOf(items, isString)) &&
    hasOptionalProperty(daily, 'sunset', (items) => isArrayOf(items, isString)),
  )
}

interface ActivePassState {
  time: Date
  maxAltitude: number
  azimuth: number
}

// CelesTrak general perturbations (GP) elements for the visual-satellite group.
const ENDPOINT = 'https://celestrak.org/NORAD/elements/gp.php?GROUP=visual&FORMAT=TLE'
const SUN_ENDPOINT =
  OPEN_METEO_FORECAST_ENDPOINT +
  '?daily=sunrise,sunset&timezone=UTC&forecast_days=7'

function compassDirection(azimuthDegrees: number): string {
  const normalized = (azimuthDegrees + 360) % 360
  if (normalized < 22.5 || normalized >= 337.5) return 'N'
  if (normalized < 67.5) return 'NE'
  if (normalized < 112.5) return 'E'
  if (normalized < 157.5) return 'SE'
  if (normalized < 202.5) return 'S'
  if (normalized < 247.5) return 'SW'
  if (normalized < 292.5) return 'W'
  return 'NW'
}

function findNextPass(
  satrec: satellite.SatRec,
  lat: number,
  lon: number,
  now: Date,
  twilightWindows: Array<[number, number]>,
): SatellitePass | null {
  const observer = {
    latitude: satellite.degreesToRadians(lat),
    longitude: satellite.degreesToRadians(lon),
    height: 0,
  }
  let previousElevation: number | null = null
  let activePass: ActivePassState | null = null
  for (let minutes = 1; minutes <= 48 * 60; minutes += 1) {
    const time = new Date(now.getTime() + minutes * 60 * 1000)
    const propagated = satellite.propagate(satrec, time)
    if (!propagated || propagated.position == null || typeof propagated.position === 'boolean') continue
    const gmst = satellite.gstime(time)
    const ecf = satellite.eciToEcf(propagated.position, gmst)
    const look = satellite.ecfToLookAngles(observer, ecf)
    const elevationDegrees = satellite.radiansToDegrees(look.elevation)
    if (previousElevation != null && previousElevation < 0 && look.elevation >= 0) {
      activePass = { time, maxAltitude: elevationDegrees, azimuth: satellite.radiansToDegrees(look.azimuth) }
    }
    if (activePass) {
      if (elevationDegrees > activePass.maxAltitude) {
        activePass = { time, maxAltitude: elevationDegrees, azimuth: satellite.radiansToDegrees(look.azimuth) }
      }
      if (previousElevation != null && previousElevation >= 0 && look.elevation < 0) {
        const passTimeMs = activePass.time.getTime()
        if (twilightWindows.some(([start, end]) => passTimeMs >= start && passTimeMs <= end)) {
          return {
            time: activePass.time.toISOString(),
            maxAltitude: activePass.maxAltitude,
            direction: compassDirection(activePass.azimuth),
          }
        }
      }
    }
    previousElevation = look.elevation
  }
  return null
}

function formatSatelliteRaw(raw: SatellitesRawPayload, now: ClockInput = new Date()): FormattedSatellitesData {
  const at = resolveClockInput(now)
  const lat = raw.location.lat
  const lon = raw.location.lon
  const twilightWindows: Array<[number, number]> = []
  for (const value of raw.sun.sunset ?? []) {
    const iso = toUtcIso(value)
    if (!iso) continue
    const sunset = Date.parse(iso)
    if (Number.isFinite(sunset)) twilightWindows.push([sunset + 30 * 60 * 1000, sunset + 90 * 60 * 1000])
  }
  for (const value of raw.sun.sunrise ?? []) {
    const iso = toUtcIso(value)
    if (!iso) continue
    const sunrise = Date.parse(iso)
    if (Number.isFinite(sunrise)) twilightWindows.push([sunrise - 90 * 60 * 1000, sunrise - 30 * 60 * 1000])
  }
  const upcoming = twilightWindows.filter(([, end]) => end >= at.getTime())
  const satellites: FormattedSatellite[] = []
  const lines = raw.tle.split(/\r?\n/)
  for (let index = 0; index + 2 < lines.length; index += 3) {
    const nameLine = lines[index]
    const line1 = lines[index + 1]
    const line2 = lines[index + 2]
    if (nameLine === undefined || line1 === undefined || line2 === undefined) continue
    const name = nameLine.trim()
    const firstLine = line1.trim()
    const secondLine = line2.trim()
    if (!name || !firstLine.startsWith('1 ') || !secondLine.startsWith('2 ')) continue
    try {
      const nextPass = findNextPass(
        satellite.twoline2satrec(firstLine, secondLine),
        lat,
        lon,
        at,
        upcoming,
      )
      if (nextPass && nextPass.maxAltitude >= 15) {
        satellites.push({ name, noradId: firstLine.slice(2, 7).trim(), nextPass })
      }
    } catch {
      // Ignore malformed TLE records.
    }
  }
  return { satellites }
}

async function fetchRaw(): Promise<SatellitesRawPayload> {
  const location = configuredLocation()
  const { lat, lon } = location
  const [raw, sunRaw] = await Promise.all([
    fetchText(ENDPOINT),
    fetchJson(
      `${SUN_ENDPOINT}&${openMeteoLocationParams(location)}`,
      isOpenMeteoSunResponse,
    ),
  ])
  return { location: { lat, lon }, tle: raw, sun: sunRaw.daily ?? {} }
}

const satellites: FetcherSource<SatellitesRawPayload, FormattedSatellitesData> = {
  name: 'satellites',
  title,
  attribution,
  fetchRaw,
  formatRaw: formatSatelliteRaw,
  async fetch({ now = new Date() }: FetchContext = {}) {
    return formatSatelliteRaw(await fetchRaw(), now)
  },
}

export default satellites
