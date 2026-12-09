import * as Astronomy from 'astronomy-engine'
import type { AttributionLink } from '../types/attribution'
import { roundTo } from '../utils/format-helpers.ts'
import { isArrayOf, isBoolean, isFiniteNumber, isRecord, isString } from '../utils/type-guards.ts'

const AU_KM = 149597870.7
const ARCSECONDS_PER_RADIAN = 206264.80624709636
const LIGHT_SPEED_AU_PER_DAY = 173.144632674
const JUPITER_SYSTEM_II_ROTATION_PERIOD_MS = (9 * 60 * 60 + 55 * 60 + 40.6) * 1000
const SATURN_EQUATORIAL_RADIUS_KM = 60268

type EphemerisValue = number | string | null

export interface JupiterEphemerisResponse {
  data?: Array<Record<string, EphemerisValue>>
}

export interface HorizonsEphemerisResponse {
  error?: string
  result?: string
}

export interface PlanetMoonPosition {
  name: string
  xArcsec: number
  yArcsec: number
  behindPlanet: boolean
  overlappingDisk: boolean
  magnitude?: number
}

export interface JupiterObservation {
  observedAt: string
  distanceAu: number
  angularDiameterArcsec: number
  observer: PlanetObserverLocation
  altAzMag: PlanetAltAzMag
  subObserverLatitudeDeg: number
  northPolePositionAngleDeg: number
  centralMeridianLongitudeDeg: number
  greatRedSpot: {
    longitudeDeg: number
    latitudeDeg: number
    visible: boolean
    x: number
    y: number
    longitudeFromMeridianDeg: number
  }
  moons: PlanetMoonPosition[]
}

export interface SaturnObservation {
  observedAt: string
  distanceAu: number
  angularDiameterArcsec: number
  observer: PlanetObserverLocation
  altAzMag: PlanetAltAzMag
  ringOpeningAngleDeg: number
  northPolePositionAngleDeg: number
  moons: PlanetMoonPosition[]
}

export interface PlanetAltAz {
  altitude: number
  azimuth: number
}

export interface PlanetAltAzMag extends PlanetAltAz {
  magnitude: number
}

export interface SaturnMoonEphemerisInput {
  name: string
  response: HorizonsEphemerisResponse
}

export function isPlanetAltAzMag(value: unknown): value is PlanetAltAzMag {
  return isRecord(value) &&
    isFiniteNumber(value.altitude) &&
    isFiniteNumber(value.azimuth) &&
    isFiniteNumber(value.magnitude)
}

export interface PlanetObserverLocation {
  lat: number
  lon: number
}

export interface PlanetObservationOptions {
  observer: PlanetObserverLocation
  now?: Date
}

export function isPlanetObserverLocation(value: unknown): value is PlanetObserverLocation {
  if (!isRecord(value)) return false
  const record = value
  return (
    typeof record.lat === 'number' && Number.isFinite(record.lat) && record.lat >= -90 && record.lat <= 90 &&
    typeof record.lon === 'number' && Number.isFinite(record.lon) && record.lon >= -180 && record.lon <= 180
  )
}

function isPlanetMoonPosition(value: unknown): value is PlanetMoonPosition {
  return isRecord(value) &&
    isString(value.name) &&
    isFiniteNumber(value.xArcsec) &&
    isFiniteNumber(value.yArcsec) &&
    isBoolean(value.behindPlanet) &&
    isBoolean(value.overlappingDisk) &&
    (value.magnitude === undefined || isFiniteNumber(value.magnitude))
}

export function isJupiterObservation(value: unknown): value is JupiterObservation {
  if (!isRecord(value) || !isRecord(value.greatRedSpot)) return false
  const greatRedSpot = value.greatRedSpot
  return (
    isString(value.observedAt) &&
    Number.isFinite(Date.parse(value.observedAt)) &&
    isFiniteNumber(value.distanceAu) &&
    isFiniteNumber(value.angularDiameterArcsec) &&
    isPlanetObserverLocation(value.observer) &&
    isPlanetAltAzMag(value.altAzMag) &&
    isFiniteNumber(value.subObserverLatitudeDeg) &&
    isFiniteNumber(value.northPolePositionAngleDeg) &&
    isFiniteNumber(value.centralMeridianLongitudeDeg) &&
    isFiniteNumber(greatRedSpot.longitudeDeg) &&
    isFiniteNumber(greatRedSpot.latitudeDeg) &&
    isBoolean(greatRedSpot.visible) &&
    isFiniteNumber(greatRedSpot.x) &&
    isFiniteNumber(greatRedSpot.y) &&
    isFiniteNumber(greatRedSpot.longitudeFromMeridianDeg) &&
    isArrayOf(value.moons, isPlanetMoonPosition)
  )
}

export function isSaturnObservation(value: unknown): value is SaturnObservation {
  return isRecord(value) &&
    isString(value.observedAt) &&
    isFiniteNumber(value.distanceAu) &&
    isFiniteNumber(value.angularDiameterArcsec) &&
    isPlanetObserverLocation(value.observer) &&
    isPlanetAltAzMag(value.altAzMag) &&
    isFiniteNumber(value.ringOpeningAngleDeg) &&
    isFiniteNumber(value.northPolePositionAngleDeg) &&
    isArrayOf(value.moons, isPlanetMoonPosition)
}

export const jupiterTitle = 'Jupiter'
export const saturnTitle = 'Saturn'

export const jupiterAttribution: AttributionLink[] = [
  { label: 'IMCCE JGRS', url: 'https://ssp.imcce.fr/webservices/vo-tools/jgrs/' },
  { label: 'Astronomy', url: 'https://github.com/cosinekitty/astronomy' },
]

export const saturnAttribution: AttributionLink[] = [
  { label: 'NASA/JPL Horizons', url: 'https://ssd.jpl.nasa.gov/horizons/' },
  { label: 'Astronomy', url: 'https://github.com/cosinekitty/astronomy' },
]

function requiredNumber(value: EphemerisValue | undefined, field: string): number {
  const parsed = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : Number.NaN
  if (!Number.isFinite(parsed)) throw new Error(`Missing or invalid ephemeris value: ${field}`)
  return parsed
}

function vectorLength(vector: { x: number; y: number; z: number }): number {
  return Math.hypot(vector.x, vector.y, vector.z)
}

function dot(
  first: { x: number; y: number; z: number },
  second: { x: number; y: number; z: number },
): number {
  return first.x * second.x + first.y * second.y + first.z * second.z
}

function skyBasis(direction: { x: number; y: number; z: number }): {
  distanceAu: number
  direction: { x: number; y: number; z: number }
  east: { x: number; y: number; z: number }
  north: { x: number; y: number; z: number }
} {
  const distanceAu = vectorLength(direction)
  if (distanceAu === 0) throw new Error('Planet geocentric distance must be positive')
  const unit = { x: direction.x / distanceAu, y: direction.y / distanceAu, z: direction.z / distanceAu }
  const rightAscension = Math.atan2(unit.y, unit.x)
  const declination = Math.asin(unit.z)
  return {
    distanceAu,
    direction: unit,
    east: { x: -Math.sin(rightAscension), y: Math.cos(rightAscension), z: 0 },
    north: {
      x: -Math.sin(declination) * Math.cos(rightAscension),
      y: -Math.sin(declination) * Math.sin(rightAscension),
      z: Math.cos(declination),
    },
  }
}

const MOON_PHOTOMETRY: Record<string, { v10: number; phaseSlope: number }> = {
  Io: { v10: -1.68, phaseSlope: 0.03 },
  Europa: { v10: -1.41, phaseSlope: 0.02 },
  Ganymede: { v10: -2.09, phaseSlope: 0.03 },
  Callisto: { v10: -1.05, phaseSlope: 0.04 },
  Titan: { v10: -1.28, phaseSlope: 0.015 },
  Rhea: { v10: 0.16, phaseSlope: 0.025 },
  Tethys: { v10: 0.67, phaseSlope: 0.02 },
  Dione: { v10: 0.87, phaseSlope: 0.025 },
}

function calculateMoonMagnitude(name: string, illumination: Astronomy.IlluminationInfo): number | undefined {
  const photometry = MOON_PHOTOMETRY[name]
  if (!photometry) return undefined
  const distanceTerm = 5 * Math.log10(illumination.helio_dist * illumination.geo_dist)
  return roundTo(photometry.v10 + distanceTerm + photometry.phaseSlope * illumination.phase_angle, 2)
}

function projectedMoon(
  name: string,
  relativePosition: { x: number; y: number; z: number },
  basis: ReturnType<typeof skyBasis>,
  angularDiameterArcsec: number,
  illumination?: Astronomy.IlluminationInfo,
): PlanetMoonPosition {
  const xArcsec = (dot(relativePosition, basis.east) / basis.distanceAu) * ARCSECONDS_PER_RADIAN
  const yArcsec = (dot(relativePosition, basis.north) / basis.distanceAu) * ARCSECONDS_PER_RADIAN
  const behindPlanet = dot(relativePosition, basis.direction) > 0
  const overlappingDisk = Math.hypot(xArcsec, yArcsec) <= angularDiameterArcsec / 2
  const magnitude = illumination ? calculateMoonMagnitude(name, illumination) : undefined
  return {
    name,
    xArcsec,
    yArcsec,
    behindPlanet,
    overlappingDisk,
    ...(magnitude !== undefined ? { magnitude } : {}),
  }
}

function normalizedLongitudeDifference(longitude: number, reference: number): number {
  return ((longitude - reference + 180) % 360 + 360) % 360 - 180
}

export function calculateLiveJupiterGreatRedSpot(
  observation: JupiterObservation,
  now = new Date(),
): JupiterObservation['greatRedSpot'] {
  const observedAtMs = Date.parse(observation.observedAt)
  if (!Number.isFinite(observedAtMs)) {
    throw new Error('Jupiter observation timestamp is invalid')
  }

  const elapsedMs = now.getTime() - observedAtMs
  const rotationSinceObservationDeg = elapsedMs / JUPITER_SYSTEM_II_ROTATION_PERIOD_MS * 360
  const longitudeFromMeridianDeg = normalizedLongitudeDifference(
    observation.greatRedSpot.longitudeFromMeridianDeg,
    rotationSinceObservationDeg,
  )
  const grsLatitude = observation.greatRedSpot.latitudeDeg * Math.PI / 180
  const observerLatitude = observation.subObserverLatitudeDeg * Math.PI / 180
  const longitudeOffset = longitudeFromMeridianDeg * Math.PI / 180
  const x = Math.cos(grsLatitude) * Math.sin(longitudeOffset)
  const y =
    Math.sin(grsLatitude) * Math.cos(observerLatitude) -
    Math.cos(grsLatitude) * Math.cos(longitudeOffset) * Math.sin(observerLatitude)
  const visible =
    Math.sin(grsLatitude) * Math.sin(observerLatitude) +
    Math.cos(grsLatitude) * Math.cos(longitudeOffset) * Math.cos(observerLatitude) > 0

  return {
    ...observation.greatRedSpot,
    visible,
    x,
    y,
    longitudeFromMeridianDeg,
  }
}

export function formatJupiterObservation(
  raw: JupiterEphemerisResponse,
  { observer, now = new Date() }: PlanetObservationOptions,
): JupiterObservation {
  const ephemeris = raw.data?.[0]
  if (!ephemeris) throw new Error('IMCCE Jupiter ephemeris did not include an observation')

  const illumination = Astronomy.Illumination(Astronomy.Body.Jupiter, now)
  const altAzMag = {
    ...calculatePlanetAltAzMag(
      observer.lat,
      observer.lon,
      Astronomy.Body.Jupiter,
      now,
    ),
    magnitude: illumination.mag,
  }
  const distanceAu = requiredNumber(ephemeris.Dobs, 'Jupiter distance')
  const angularDiameterArcsec = requiredNumber(ephemeris['App. Radius'], 'Jupiter apparent radius') * 2
  const subObserverLatitudeDeg = requiredNumber(ephemeris['SEP lat'], 'Jupiter sub-observer latitude')
  const northPolePositionAngleDeg = requiredNumber(ephemeris.NP, 'Jupiter north-pole position angle')
  const centralMeridianLongitudeDeg = requiredNumber(ephemeris['SEP long'], 'Jupiter central meridian')
  const longitudeDeg = requiredNumber(ephemeris['GRS long'], 'Great Red Spot longitude')
  const latitudeDeg = requiredNumber(ephemeris['GRS lat'], 'Great Red Spot latitude')
  const longitudeFromMeridianDeg = normalizedLongitudeDifference(longitudeDeg, centralMeridianLongitudeDeg)

  const grsLatitude = latitudeDeg * Math.PI / 180
  const observerLatitude = subObserverLatitudeDeg * Math.PI / 180
  const longitudeOffset = longitudeFromMeridianDeg * Math.PI / 180
  const x = Math.cos(grsLatitude) * Math.sin(longitudeOffset)
  const y =
    Math.sin(grsLatitude) * Math.cos(observerLatitude) -
    Math.cos(grsLatitude) * Math.cos(longitudeOffset) * Math.sin(observerLatitude)
  const visible =
    Math.sin(grsLatitude) * Math.sin(observerLatitude) +
    Math.cos(grsLatitude) * Math.cos(longitudeOffset) * Math.cos(observerLatitude) > 0

  const planetPosition = Astronomy.GeoVector(Astronomy.Body.Jupiter, now, true)
  const basis = skyBasis(planetPosition)
  const lightTimeMs = (basis.distanceAu / LIGHT_SPEED_AU_PER_DAY) * 86400000
  const moonEpoch = new Date(now.getTime() - lightTimeMs)
  const moonVectors = Astronomy.JupiterMoons(moonEpoch)
  const moons = [
    { name: 'Io', position: moonVectors.io },
    { name: 'Europa', position: moonVectors.europa },
    { name: 'Ganymede', position: moonVectors.ganymede },
    { name: 'Callisto', position: moonVectors.callisto },
  ].map(({ name, position }) =>
    projectedMoon(name, position, basis, angularDiameterArcsec, illumination),
  )

  return {
    observedAt: now.toISOString(),
    distanceAu,
    angularDiameterArcsec,
    observer: { ...observer },
    altAzMag,
    subObserverLatitudeDeg,
    northPolePositionAngleDeg,
    centralMeridianLongitudeDeg,
    greatRedSpot: {
      longitudeDeg,
      latitudeDeg,
      visible,
      x,
      y,
      longitudeFromMeridianDeg,
    },
    moons,
  }
}

function parseHorizonsVector(result: string | undefined): { x: number; y: number; z: number } {
  if (!result) throw new Error('Horizons response did not contain ephemeris text')
  const block = result.match(/\$\$SOE\s*([\s\S]*?)\s*\$\$EOE/)
  const vectorText = block?.[1]
  if (!vectorText) throw new Error('Horizons response did not contain an ephemeris row')
  const row = vectorText.trim().split(/\r?\n/)[0]
  if (!row) throw new Error('Horizons response did not contain an ephemeris row')

  const columns = row.split(',').map((column) => column.trim())
  const rightAscensionColumn = columns[3]
  const declinationColumn = columns[4]
  const distanceColumn = columns[5]
  if (rightAscensionColumn === undefined || declinationColumn === undefined || distanceColumn === undefined) {
    throw new Error('Horizons response did not contain complete satellite coordinates')
  }
  const rightAscension = Number(rightAscensionColumn)
  const declination = Number(declinationColumn)
  const distanceAu = Number(distanceColumn)
  if (![rightAscension, declination, distanceAu].every(Number.isFinite) || distanceAu <= 0) {
    throw new Error('Horizons response contains invalid satellite coordinates')
  }

  const ra = rightAscension * Math.PI / 180
  const dec = declination * Math.PI / 180
  return {
    x: distanceAu * Math.cos(dec) * Math.cos(ra),
    y: distanceAu * Math.cos(dec) * Math.sin(ra),
    z: distanceAu * Math.sin(dec),
  }
}

export function formatSaturnObservation(
  rawMoons: SaturnMoonEphemerisInput[],
  { observer, now = new Date() }: PlanetObservationOptions,
): SaturnObservation {
  if (rawMoons.length === 0) throw new Error('Horizons Saturn moons ephemeris did not include any moons')

  const illumination = Astronomy.Illumination(Astronomy.Body.Saturn, now)
  const altAzMag = {
    ...calculatePlanetAltAzMag(
      observer.lat,
      observer.lon,
      Astronomy.Body.Saturn,
      now,
    ),
    magnitude: illumination.mag,
  }
  const saturnPosition = Astronomy.GeoVector(Astronomy.Body.Saturn, now, true)
  const basis = skyBasis(saturnPosition)
  const axis = Astronomy.RotationAxis(Astronomy.Body.Saturn, now).north
  const poleNorthComponent = dot(axis, basis.north)
  const poleEastComponent = dot(axis, basis.east)
  const northPolePositionAngleDeg =
    (Math.atan2(poleEastComponent, poleNorthComponent) * 180 / Math.PI + 360) % 360
  const ringOpeningAngleDeg =
    Math.asin(Math.max(-1, Math.min(1, dot(axis, {
      x: -basis.direction.x,
      y: -basis.direction.y,
      z: -basis.direction.z,
    })))) * 180 / Math.PI
  const angularDiameterArcsec =
    2 * Math.atan((SATURN_EQUATORIAL_RADIUS_KM / AU_KM) / basis.distanceAu) * ARCSECONDS_PER_RADIAN

  const moons = rawMoons.map(({ name, response }) => {
    if (response.error) throw new Error(`Horizons ${name} ephemeris failed: ${response.error}`)
    const moonGeocentric = parseHorizonsVector(response.result)
    const moonRelative = {
      x: moonGeocentric.x - saturnPosition.x,
      y: moonGeocentric.y - saturnPosition.y,
      z: moonGeocentric.z - saturnPosition.z,
    }
    return projectedMoon(name, moonRelative, basis, angularDiameterArcsec, illumination)
  })

  return {
    observedAt: now.toISOString(),
    distanceAu: basis.distanceAu,
    angularDiameterArcsec,
    observer: { ...observer },
    altAzMag,
    ringOpeningAngleDeg,
    northPolePositionAngleDeg,
    moons,
  }
}

export function calculatePlanetAltAz(lat: number, lon: number, body: Astronomy.Body, now = new Date()): PlanetAltAz {
  const observer = new Astronomy.Observer(lat, lon, 0)
  const equatorial = Astronomy.Equator(body, now, observer, true, true)
  const horizontal = Astronomy.Horizon(now, observer, equatorial.ra, equatorial.dec, 'normal')
  return {
    altitude: roundTo(horizontal.altitude, 1),
    azimuth: roundTo(horizontal.azimuth, 1),
  }
}

export function calculatePlanetAltAzMag(lat: number, lon: number, body: Astronomy.Body, now = new Date()): PlanetAltAzMag {
  return {
    ...calculatePlanetAltAz(lat, lon, body, now),
    magnitude: Astronomy.Illumination(body, now).mag,
  }
}
