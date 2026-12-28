import * as Astronomy from 'astronomy-engine'
import type { AttributionLink } from '../types/attribution'
import { resolveClockInput, type ClockInput } from '../utils/format-helpers.ts'

/* 
 * This formatter processes raw data from NASA/JPL Horizons to produce
 * a list of visible planets with their rise, set, and maximum elevation times.
 */

export interface HorizonsPosition {
  time: string
  ra: number
  dec: number
  azimuth: number
  altitude: number
  apparentMagnitude: number | null
}

export interface FormattedPlanet {
  name: string
  icon: string
  aboveHorizon: boolean
  altitude: number | null
  azimuth: number | null
  constellation: string | null
  rise: string | null
  set: string | null
  maximumElevation: number | null
  maximumElevationTime: string | null
  apparentMagnitude: number | null
}

export interface VisiblePlanetsRawPayload {
  location?: unknown
  horizons?: Array<{
    name: string
    text: string
  }>
}

export interface FormattedVisiblePlanetsData {
  location: unknown
  planets: FormattedPlanet[]
}

export const title = 'Visible Planets Tonight'
export const attribution: AttributionLink = {
  label: 'Astronomy',
  url: 'https://github.com/cosinekitty/astronomy',
}

const PLANETS = [
  { name: 'Mercury', id: '199', icon: '☿', body: Astronomy.Body.Mercury },
  { name: 'Venus', id: '299', icon: '♀', body: Astronomy.Body.Venus },
  { name: 'Mars', id: '499', icon: '♂', body: Astronomy.Body.Mars },
  { name: 'Jupiter', id: '599', icon: '♃', body: Astronomy.Body.Jupiter },
  { name: 'Saturn', id: '699', icon: '♄', body: Astronomy.Body.Saturn },
  { name: 'Uranus', id: '799', icon: '⛢', body: Astronomy.Body.Uranus },
  { name: 'Neptune', id: '899', icon: '♆', body: Astronomy.Body.Neptune },
] as const

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function constellationFromRa(raHours: number): string {
  if (raHours < 2) return 'Pisces'
  if (raHours < 4) return 'Aries'
  if (raHours < 6) return 'Taurus'
  if (raHours < 8) return 'Gemini'
  if (raHours < 10) return 'Cancer'
  if (raHours < 12) return 'Leo'
  if (raHours < 14) return 'Virgo'
  if (raHours < 16) return 'Libra'
  if (raHours < 18) return 'Scorpius'
  if (raHours < 20) return 'Sagittarius'
  if (raHours < 22) return 'Capricornus'
  if (raHours < 24) return 'Aquarius'
  return 'Pisces'
}

// Parses the raw Horizons text data
function parseHorizons(text: string): HorizonsPosition[] {
  const positions: HorizonsPosition[] = []
  const re = /^ (\d{4}-[A-Z][a-z]{2}-\d{2})\s+(\d{2}:\d{2})\s+(.*)$/gm
  let match: RegExpExecArray | null
  while ((match = re.exec(text)) !== null) {
    const [, datePart, timePart, dataPart] = match
    if (!datePart || !timePart || !dataPart) continue
    const monthIndex = MONTHS.indexOf(datePart.slice(5, 8))
    if (monthIndex < 0) continue
    const [year, , day] = datePart.split('-')
    const [hour, minute] = timePart.split(':').map(Number)
    if (year === undefined || day === undefined || hour === undefined || minute === undefined) continue
    
    // Strip optional solar/lunar presence flags (e.g., "*", "*m", "C", "N", "A") at the start of dataPart
    const tokens = dataPart.trim().replace(/^[*CNAm]+\s+/, '').split(/\s+/)
    if (tokens.length < 5) continue

    const rightAscension = Number(tokens[0])
    const declination = Number(tokens[1])
    const azimuth = Number(tokens[2])
    const altitude = Number(tokens[3])
    const apMagRaw = Number(tokens[4])

    if (
      !Number.isFinite(rightAscension) ||
      !Number.isFinite(declination) ||
      !Number.isFinite(azimuth) ||
      !Number.isFinite(altitude)
    ) continue

    positions.push({
      time: new Date(Date.UTC(Number(year), monthIndex, Number(day), hour, minute)).toISOString(),
      ra: rightAscension,
      dec: declination,
      azimuth,
      altitude,
      apparentMagnitude: Number.isFinite(apMagRaw) ? apMagRaw : null,
    })

  }
  return positions
}

// Determines the next rise and set times
function nextRiseSet(positions: HorizonsPosition[], nowMs: number): { rise: string | null; set: string | null } {
  let rise: string | null = null
  let set: string | null = null
  for (let index = 1; index < positions.length; index += 1) {
    const previous = positions[index - 1]
    const current = positions[index]
    if (!previous || !current) continue
    const time = Date.parse(current.time)
    if (time < nowMs) continue
    if (previous.altitude <= 0 && current.altitude > 0 && !rise) {
      const previousTime = Date.parse(previous.time)
      rise = new Date(
        previousTime + (time - previousTime) * (-previous.altitude / (current.altitude - previous.altitude)),
      ).toISOString()
    }
    if (previous.altitude >= 0 && current.altitude < 0 && !set) {
      const previousTime = Date.parse(previous.time)
      set = new Date(
        previousTime + (time - previousTime) * (previous.altitude / (previous.altitude - current.altitude)),
      ).toISOString()
    }
  }
  return { rise, set }
}

export function formatRaw(
  raw: VisiblePlanetsRawPayload,
  now: ClockInput = new Date(),
): FormattedVisiblePlanetsData {
  const at = resolveClockInput(now)
  const planets = (raw.horizons ?? []).map((planet) => {
    const positions = parseHorizons(planet.text)
    const nearest = positions.reduce<(HorizonsPosition & { distance: number }) | null>((best, position) => {
      const distance = Math.abs(Date.parse(position.time) - at.getTime())
      return !best || distance < best.distance ? { ...position, distance } : best
    }, null)
    const { rise, set } = nextRiseSet(positions, at.getTime())
    const upcoming = positions.filter((position) => Date.parse(position.time) >= at.getTime())
    const maximum = upcoming.reduce<HorizonsPosition | null>(
      (best, position) => (!best || position.altitude > best.altitude ? position : best),
      null,
    )
    const definition = PLANETS.find((candidate) => candidate.name === planet.name)
    return {
      name: planet.name,
      icon: definition?.icon ?? '•',
      aboveHorizon: nearest ? nearest.altitude > 0 : false,
      altitude: nearest?.altitude ?? null,
      azimuth: nearest?.azimuth ?? null,
      constellation: nearest ? constellationFromRa(nearest.ra / 15) : null,
      rise,
      set,
      maximumElevation: maximum?.altitude ?? null,
      maximumElevationTime: maximum?.time ?? null,
      apparentMagnitude: nearest?.apparentMagnitude ?? null,
    }
  })
  return { location: raw.location, planets }
}

export function computeVisiblePlanets(
  observer: { lat: number; lon: number },
  now = new Date(),
): FormattedVisiblePlanetsData {
  if (
    !Number.isFinite(observer.lat) || observer.lat < -90 || observer.lat > 90 ||
    !Number.isFinite(observer.lon) || observer.lon < -180 || observer.lon > 180
  ) {
    throw new RangeError('Observer latitude and longitude must be valid coordinates.')
  }
  if (!Number.isFinite(now.getTime())) throw new RangeError('Observation time must be valid.')

  const site = new Astronomy.Observer(observer.lat, observer.lon, 0)
  const planets = PLANETS.map(({ name, icon, body }) => {
    const equatorial = Astronomy.Equator(body, now, site, true, true)
    const horizontal = Astronomy.Horizon(now, site, equatorial.ra, equatorial.dec, 'normal')
    const rise = Astronomy.SearchRiseSet(body, site, 1, now, 2)
    const set = Astronomy.SearchRiseSet(body, site, -1, now, 2)
    const transit = Astronomy.SearchHourAngle(body, site, 0, now, 1)

    return {
      name,
      icon,
      aboveHorizon: horizontal.altitude > 0,
      altitude: horizontal.altitude,
      azimuth: horizontal.azimuth,
      constellation: constellationFromRa(equatorial.ra / 15),
      rise: rise?.date.toISOString() ?? null,
      set: set?.date.toISOString() ?? null,
      maximumElevation: transit.hor.altitude,
      maximumElevationTime: transit.time.date.toISOString(),
      apparentMagnitude: Astronomy.Illumination(body, now).mag,
    }
  })

  return { location: { lat: observer.lat, lon: observer.lon }, planets }
}
