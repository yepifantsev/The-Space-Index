import * as Astronomy from 'astronomy-engine'
import * as satellite from 'satellite.js'
import type { AttributionLink } from '../types/attribution'
import { normalizeUtcIso, resolveClockInput, type ClockInput } from '../utils/format-helpers.ts'
import { isArrayOf, isFiniteNumber, isRecord, isString } from '../utils/type-guards.ts'

export interface SatelliteObserverLocation {
  lat: number
  lon: number
}

export interface SatelliteSunDaily {
  sunrise?: string[]
  sunset?: string[]
}

export interface SatellitesRawPayload {
  location: SatelliteObserverLocation
  tle: string
  sun: SatelliteSunDaily
}

export interface SatellitePass {
  time: string
  maxAltitude: number
  direction: string
}

export interface FormattedSatellite {
  name: string
  noradId: string
  nextPass: SatellitePass
}

export interface FormattedSatellitesData {
  satellites: FormattedSatellite[]
  location?: SatelliteObserverLocation
}

export const title = 'Upcoming Satellite Passes'
export const attribution: AttributionLink = {
  label: 'CelesTrak',
  url: 'https://celestrak.org',
}

const MAX_PASS_SEARCH_MINUTES = 48 * 60
const SOLAR_TWILIGHT_ALTITUDE_DEG = -6

interface ActivePassState {
  time: Date
  maxAltitude: number
  azimuth: number
}

export function isSatelliteObserverLocation(value: unknown): value is SatelliteObserverLocation {
  return isRecord(value) &&
    isFiniteNumber(value.lat) && value.lat >= -90 && value.lat <= 90 &&
    isFiniteNumber(value.lon) && value.lon >= -180 && value.lon <= 180
}

function isSatelliteSunDaily(value: unknown): value is SatelliteSunDaily {
  return isRecord(value) &&
    (!('sunrise' in value) || isArrayOf(value.sunrise, isString)) &&
    (!('sunset' in value) || isArrayOf(value.sunset, isString))
}

export function isSatellitesRawPayload(value: unknown): value is SatellitesRawPayload {
  return isRecord(value) &&
    isSatelliteObserverLocation(value.location) &&
    isString(value.tle) &&
    isSatelliteSunDaily(value.sun)
}

function isFormattedSatellite(value: unknown): value is FormattedSatellite {
  return isRecord(value) &&
    isString(value.name) &&
    isString(value.noradId) &&
    isRecord(value.nextPass) &&
    isString(value.nextPass.time) &&
    isFiniteNumber(value.nextPass.maxAltitude) &&
    isString(value.nextPass.direction)
}

export function isFormattedSatellitesData(value: unknown): value is FormattedSatellitesData {
  return isRecord(value) &&
    isArrayOf(value.satellites, isFormattedSatellite) &&
    (!('location' in value) || isSatelliteObserverLocation(value.location))
}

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
  observer: SatelliteObserverLocation,
  now: Date,
  isVisibleAtPass: (time: Date) => boolean,
): SatellitePass | null {
  const site = {
    latitude: satellite.degreesToRadians(observer.lat),
    longitude: satellite.degreesToRadians(observer.lon),
    height: 0,
  }
  let previousElevation: number | null = null
  let activePass: ActivePassState | null = null

  for (let minutes = 1; minutes <= MAX_PASS_SEARCH_MINUTES; minutes += 1) {
    const time = new Date(now.getTime() + minutes * 60 * 1000)
    const propagated = satellite.propagate(satrec, time)
    if (!propagated || propagated.position == null || typeof propagated.position === 'boolean') continue

    const gmst = satellite.gstime(time)
    const ecf = satellite.eciToEcf(propagated.position, gmst)
    const look = satellite.ecfToLookAngles(site, ecf)
    const elevationDegrees = satellite.radiansToDegrees(look.elevation)

    if (previousElevation != null && previousElevation < 0 && look.elevation >= 0) {
      activePass = {
        time,
        maxAltitude: elevationDegrees,
        azimuth: satellite.radiansToDegrees(look.azimuth),
      }
    }
    if (activePass) {
      if (elevationDegrees > activePass.maxAltitude) {
        activePass = {
          time,
          maxAltitude: elevationDegrees,
          azimuth: satellite.radiansToDegrees(look.azimuth),
        }
      }
      if (previousElevation != null && previousElevation >= 0 && look.elevation < 0) {
        if (activePass.maxAltitude >= 15 && isVisibleAtPass(activePass.time)) {
          return {
            time: activePass.time.toISOString(),
            maxAltitude: activePass.maxAltitude,
            direction: compassDirection(activePass.azimuth),
          }
        }
        activePass = null
      }
    }
    previousElevation = look.elevation
  }
  return null
}

function formatSatelliteCatalog(
  tle: string,
  observer: SatelliteObserverLocation,
  now: Date,
  isVisibleAtPass: (time: Date) => boolean,
): FormattedSatellitesData {
  const satellites: FormattedSatellite[] = []
  const lines = tle.split(/\r?\n/)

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
        observer,
        now,
        isVisibleAtPass,
      )
      if (nextPass) {
        satellites.push({ name, noradId: firstLine.slice(2, 7).trim(), nextPass })
      }
    } catch {
      // Ignore malformed TLE records.
    }
  }
  return { satellites }
}

export function formatRaw(
  raw: SatellitesRawPayload,
  now: ClockInput = new Date(),
): FormattedSatellitesData {
  const at = resolveClockInput(now)
  const twilightWindows: Array<[number, number]> = []

  for (const value of raw.sun.sunset ?? []) {
    const iso = normalizeUtcIso(value)
    if (!iso) continue
    const sunset = Date.parse(iso)
    if (Number.isFinite(sunset)) twilightWindows.push([sunset + 30 * 60 * 1000, sunset + 90 * 60 * 1000])
  }
  for (const value of raw.sun.sunrise ?? []) {
    const iso = normalizeUtcIso(value)
    if (!iso) continue
    const sunrise = Date.parse(iso)
    if (Number.isFinite(sunrise)) twilightWindows.push([sunrise - 90 * 60 * 1000, sunrise - 30 * 60 * 1000])
  }

  return {
    ...formatSatelliteCatalog(raw.tle, raw.location, at, (time) =>
      twilightWindows.some(([start, end]) => time.getTime() >= start && time.getTime() <= end),
    ),
    location: raw.location,
  }
}

export function computeSatellitePasses(
  raw: SatellitesRawPayload,
  observer: SatelliteObserverLocation,
  now: ClockInput = new Date(),
): FormattedSatellitesData {
  if (!isSatelliteObserverLocation(observer)) {
    throw new RangeError('Observer latitude and longitude must be valid coordinates.')
  }

  const at = resolveClockInput(now)
  const site = new Astronomy.Observer(observer.lat, observer.lon, 0)
  return {
    ...formatSatelliteCatalog(raw.tle, observer, at, (time) => {
      const sun = Astronomy.Equator(Astronomy.Body.Sun, time, site, true, true)
      const horizontal = Astronomy.Horizon(time, site, sun.ra, sun.dec, 'normal')
      return horizontal.altitude <= SOLAR_TWILIGHT_ALTITUDE_DEG
    }),
    location: { lat: observer.lat, lon: observer.lon },
  }
}
