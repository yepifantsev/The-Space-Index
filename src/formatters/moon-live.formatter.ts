import * as Astronomy from 'astronomy-engine'
import type { AttributionLink } from './transparency.formatter'

const SYNODIC_MONTH_DAYS = 29.53058867
const KNOWN_NEW_MOON_MS = Date.parse('2000-01-06T18:14:00Z')

/* 
  This is a large one with lots of calculaations for Moon coordinates
  TODO: Look into moon angle formula - still seems smethign is off
*/

export interface MoonPhaseInfo {
  name: string
  glyph: string
  illumination: number
  fraction: number
}

export interface MoonAltAz {
  altitude: number
  azimuth: number
}

export interface MoonLimbTilt {
  brightLimbPositionAngle: number
  parallacticAngle: number
  tiltRelativeToHorizon: number
}

export interface PrimaryLunarPhase {
  name: string
  time: string
}

export interface PrimaryLunarPhasesResult {
  previous: PrimaryLunarPhase | null
  next: PrimaryLunarPhase | null
}

export interface SkyGlowOptions {
  extinction?: number
  darkSkySqm?: number
}

export interface LunarSkyGlow {
  phaseAngleDeg: number
  apparentMag: number
  extinctedMag: number | null
  zenithSkySqm: number
}

export interface MoonLocation {
  lat?: number | string
  lon?: number | string
  [key: string]: unknown
}

export interface MoonLiveRawPayload {
  location?: MoonLocation | null
  daily?: {
    sunrise?: Array<string | null>
    sunset?: Array<string | null>
    moonrise?: Array<string | null>
    moonset?: Array<string | null>
  }
}

export interface FormattedMoonLiveData {
  location: MoonLocation | null
  sunrise: string | null
  sunset: string | null
  moonrise: string | null
  moonset: string | null
  moon: MoonPhaseInfo & {
    ageDays: number
    altitude: number | null
    aboveHorizon: boolean | null
    azimuth: number | null
    apparentMag: number
    zenithSkySqm: number
    phaseAngleDeg: number
    previousPhase: PrimaryLunarPhase | null
    nextPhase: PrimaryLunarPhase | null
  }
}

export interface LiveMoonData extends MoonPhaseInfo, MoonLimbTilt {
  ageDays: number
  altitude: number
  aboveHorizon: boolean
  azimuth: number
  apparentMag: number
  zenithSkySqm: number
}

export const title = 'Moon Live'
export const attribution: AttributionLink[] = [
  { label: 'Astronomy', url: 'https://github.com' },
  { label: 'Open-Meteo', url: 'https://open-meteo.com' },
]

export function azimuthToCompass(azimuth: number): string {
  const directions = [
    'N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE',
    'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW',
  ]
  const normalized = ((azimuth % 360) + 360) % 360
  return directions[Math.floor((normalized + 11.25) / 22.5) % 16]
}

export function altitudeStatus(altitude: number): string {
  return altitude >= 0 ? 'Above horizon' : 'Below horizon'
}

function normalizeUtcIso(value: unknown): string | null {
  if (typeof value !== 'string' || !value) return null
  const normalized = value.trim().replace(' ', 'T')
  return /(Z|[+-]\d{2}:?\d{2})$/i.test(normalized) ? normalized : `${normalized}Z`
}

function calculateMoonAge(now: Date): number {
  // Include a new Moon at the search boundary without counting a future event.
  const searchFrom = new Date(now.getTime() + 1000)
  let newMoon = Astronomy.SearchMoonPhase(0, searchFrom, -40)
  if (newMoon && newMoon.date > now) {
    newMoon = Astronomy.SearchMoonPhase(0, now, -40)
  }
  if (!newMoon) throw new Error('Unable to find the previous new Moon')
  return (now.getTime() - newMoon.date.getTime()) / 86400000
}

export function moonPhase(now = new Date()): MoonPhaseInfo {
  const elapsedDays = (now.getTime() - KNOWN_NEW_MOON_MS) / 86400000
  const ageDays = ((elapsedDays % SYNODIC_MONTH_DAYS) + SYNODIC_MONTH_DAYS) % SYNODIC_MONTH_DAYS
  const fraction = ageDays / SYNODIC_MONTH_DAYS
  const illumination = ((1 - Math.cos(2 * Math.PI * fraction)) / 2) * 100

  let name: string
  let glyph: string
  if (fraction < 0.0625 || fraction >= 0.9375) {
    name = 'New Moon'
    glyph = '🌑'
  } else if (fraction < 0.1875) {
    name = 'Waxing Crescent'
    glyph = '🌒'
  } else if (fraction < 0.3125) {
    name = 'First Quarter'
    glyph = '🌓'
  } else if (fraction < 0.4375) {
    name = 'Waxing Gibbous'
    glyph = '🌔'
  } else if (fraction < 0.5625) {
    name = 'Full Moon'
    glyph = '🌕'
  } else if (fraction < 0.6875) {
    name = 'Waning Gibbous'
    glyph = '🌖'
  } else if (fraction < 0.8125) {
    name = 'Last Quarter'
    glyph = '🌗'
  } else {
    name = 'Waning Crescent'
    glyph = '🌘'
  }
  return { name, glyph, illumination: Math.round(illumination), fraction }
}

export function calculateMoonAltAz(lat: number, lon: number, now = new Date()): MoonAltAz {
  const observer = new Astronomy.Observer(lat, lon, 0)
  const equatorial = Astronomy.Equator(Astronomy.Body.Moon, now, observer, true, true)
  const horizontal = Astronomy.Horizon(now, observer, equatorial.ra, equatorial.dec, 'normal')
  return {
    altitude: Number(horizontal.altitude.toFixed(1)),
    azimuth: Number(horizontal.azimuth.toFixed(1)),
  }
}

export function calculateParallacticAngle(lat: number, lon: number, now = new Date()): number {
  const observer = new Astronomy.Observer(lat, lon, 0)
  const moonEquatorial = Astronomy.Equator(Astronomy.Body.Moon, now, observer, true, true)

  // Get hour angle of Moon
  const moonHourAngleResult = Astronomy.HourAngle(Astronomy.Body.Moon, now, observer)
  const H = moonHourAngleResult * Astronomy.HOUR2RAD

  // Convert latitude to radians
  const phi = lat * Astronomy.DEG2RAD

  // Convert declination to radians
  const delta = moonEquatorial.dec * Astronomy.DEG2RAD

  // q = atan2(sin(H), tan(φ)cos(δ_moon) - sin(δ_moon)cos(H))
  const numerator = Math.sin(H)
  const denominator = Math.tan(phi) * Math.cos(delta) - Math.sin(delta) * Math.cos(H)
  const q = Math.atan2(numerator, denominator)

  return q * Astronomy.RAD2DEG
}

export function calculateBrightLimbAngle(lat: number, lon: number, now = new Date()): number {
  const observer = new Astronomy.Observer(lat, lon, 0)

  // Get equatorial coordinates of Moon and Sun
  const moonEquatorial = Astronomy.Equator(Astronomy.Body.Moon, now, observer, true, true)
  const sunEquatorial = Astronomy.Equator(Astronomy.Body.Sun, now, observer, true, true)

  // Convert coordinates to radians
  const alpha_moon = moonEquatorial.ra * Astronomy.HOUR2RAD
  const delta_moon = moonEquatorial.dec * Astronomy.DEG2RAD

  const alpha_sun = sunEquatorial.ra * Astronomy.HOUR2RAD
  const delta_sun = sunEquatorial.dec * Astronomy.DEG2RAD

  // χ = atan2(cos(δ_sun)sin(α_sun - α_moon), sin(δ_sun)cos(δ_moon) - cos(δ_sun)sin(δ_moon)cos(α_sun - α_moon))
  const alpha_diff = alpha_sun - alpha_moon
  const numerator = Math.cos(delta_sun) * Math.sin(alpha_diff)
  const denominator =
    Math.sin(delta_sun) * Math.cos(delta_moon) -
    Math.cos(delta_sun) * Math.sin(delta_moon) * Math.cos(alpha_diff)
  const chi = Math.atan2(numerator, denominator)

  let angle = chi * Astronomy.RAD2DEG
  while (angle < 0) angle += 360

  return angle
}

export function calculateMoonLimbTilt(lat: number, lon: number, now = new Date()): MoonLimbTilt {
  const chi = calculateBrightLimbAngle(lat, lon, now)
  const q = calculateParallacticAngle(lat, lon, now)

  // θ = χ - q (tilt relative to the horizon)
  let theta = chi - q

  // Normalize to -180 to 180 range
  while (theta > 180) theta -= 360
  while (theta < -180) theta += 360

  return {
    brightLimbPositionAngle: Number(chi.toFixed(1)),
    parallacticAngle: Number(q.toFixed(1)),
    tiltRelativeToHorizon: Number(theta.toFixed(1)),
  }
}

export function calculatePrimaryLunarPhases(now = new Date()): PrimaryLunarPhasesResult {
  const phaseNames = ['New Moon', 'First Quarter', 'Full Moon', 'Last Quarter']
  const phases: PrimaryLunarPhase[] = []
  let searchFrom = new Date(now.getTime() - 40 * 86400000)

  for (let index = 0; index < 8; index += 1) {
    const quarter = Astronomy.SearchMoonQuarter(searchFrom)
    const time = quarter.time.date
    phases.push({ name: phaseNames[quarter.quarter], time: time.toISOString() })
    searchFrom = new Date(time.getTime() + 1000)
  }

  return {
    previous: phases.filter((phase) => Date.parse(phase.time) < now.getTime()).at(-1) ?? null,
    next: phases.find((phase) => Date.parse(phase.time) >= now.getTime()) ?? null,
  }
}

export function calculateGeneralLunarSkyGlow(
  illumination: number,
  moonAltDeg: number,
  options: SkyGlowOptions = {},
): LunarSkyGlow {
  const { extinction = 0.25, darkSkySqm = 21.5 } = options
  const deg2rad = Math.PI / 180
  const rad2deg = 180 / Math.PI
  const k = Math.max(0, Math.min(1, illumination))
  const alphaDeg = Math.acos(2 * k - 1) * rad2deg
  const apparentMag = -12.73 + 0.026 * Math.abs(alphaDeg) + 4e-9 * Math.pow(alphaDeg, 4)

  if (moonAltDeg <= 0 || k <= 0.001) {
    return {
      phaseAngleDeg: Number(alphaDeg.toFixed(1)),
      apparentMag: Number(apparentMag.toFixed(2)),
      extinctedMag: null,
      zenithSkySqm: Number(darkSkySqm.toFixed(2)),
    }
  }

  const zenithDistDeg = Math.max(5, 90 - moonAltDeg)
  const zenithDistRad = zenithDistDeg * deg2rad
  const moonAirMass = Math.pow(1 - 0.96 * Math.pow(Math.sin(zenithDistRad), 2), -0.5)
  const illuminance = Math.pow(10, -0.4 * (apparentMag + 16.57))
  const rayleigh = Math.pow(10, 5.36) * (1.06 + Math.pow(Math.cos(zenithDistRad), 2))
  const mie = Math.pow(10, 6.15 - zenithDistDeg / 40)
  const moonBrightness =
    (rayleigh + mie) *
    illuminance *
    Math.pow(10, -0.4 * extinction * moonAirMass) *
    (1 - Math.pow(10, -0.4 * extinction))
  const darkBrightness = 34.08 * Math.exp(20.7233 - 0.92104 * darkSkySqm)
  const zenithSkySqm = (20.7233 - Math.log((darkBrightness + moonBrightness) / 34.08)) / 0.92104

  return {
    phaseAngleDeg: Number(alphaDeg.toFixed(1)),
    apparentMag: Number(apparentMag.toFixed(2)),
    extinctedMag: Number((apparentMag + extinction * moonAirMass).toFixed(2)),
    zenithSkySqm: Number(zenithSkySqm.toFixed(2)),
  }
}

export function formatMoonLive(
  raw: MoonLiveRawPayload | null | undefined,
  now = new Date(),
): FormattedMoonLiveData {
  const location = raw?.location ?? null
  const lat = Number(location?.lat)
  const lon = Number(location?.lon)
  const daily = raw?.daily ?? {}
  const findNext = (values?: Array<string | null>): string | null =>
    (values ?? []).map(normalizeUtcIso).find((time) => time && Date.parse(time) >= now.getTime()) ?? null
  const localAltAz = Number.isFinite(lat) && Number.isFinite(lon)
    ? calculateMoonAltAz(lat, lon, now)
    : { altitude: null, azimuth: null }
  const phase = moonPhase(now)
  const lunar = calculateGeneralLunarSkyGlow(
    phase.fraction,
    localAltAz.altitude ?? -1,
  )
  const primaryPhases = calculatePrimaryLunarPhases(now)

  return {
    location,
    sunrise: findNext(daily.sunrise),
    sunset: findNext(daily.sunset),
    moonrise: findNext(daily.moonrise),
    moonset: findNext(daily.moonset),
    moon: {
      ...phase,
      ageDays: calculateMoonAge(now),
      altitude: localAltAz.altitude,
      aboveHorizon: localAltAz.altitude != null ? localAltAz.altitude >= 0 : null,
      azimuth: localAltAz.azimuth,
      apparentMag: lunar.apparentMag,
      zenithSkySqm: lunar.zenithSkySqm,
      phaseAngleDeg: lunar.phaseAngleDeg,
      previousPhase: primaryPhases.previous,
      nextPhase: primaryPhases.next,
    },
  }
}

export function calculateLiveMoon(lat: number, lon: number, now = new Date()): LiveMoonData {
  const observer = new Astronomy.Observer(lat, lon, 0)
  const equatorial = Astronomy.Equator(Astronomy.Body.Moon, now, observer, true, true)
  const horizontal = Astronomy.Horizon(now, observer, equatorial.ra, equatorial.dec, 'normal')
  const illumination = Astronomy.Illumination(Astronomy.Body.Moon, now)
  const phase = moonPhase(now)
  const zenithSkySqm = calculateLiveZenithSkyGlow(illumination.mag, horizontal.altitude)
  const limbTilt = calculateMoonLimbTilt(lat, lon, now)

  return {
    ...phase,
    ageDays: calculateMoonAge(now),
    illumination: Math.round(illumination.phase_fraction * 100),
    altitude: horizontal.altitude,
    aboveHorizon: horizontal.altitude >= 0,
    azimuth: horizontal.azimuth,
    apparentMag: illumination.mag,
    zenithSkySqm,
    brightLimbPositionAngle: limbTilt.brightLimbPositionAngle,
    parallacticAngle: limbTilt.parallacticAngle,
    tiltRelativeToHorizon: limbTilt.tiltRelativeToHorizon,
  }
}

function calculateLiveZenithSkyGlow(
  apparentMag: number,
  moonAltitude: number,
  options: SkyGlowOptions = {},
): number {
  const { extinction = 0.25, darkSkySqm = 21.5 } = options
  if (!Number.isFinite(apparentMag) || moonAltitude <= 0) return darkSkySqm

  const deg2rad = Math.PI / 180
  const zenithDistDeg = Math.max(5, 90 - moonAltitude)
  const zenithDistRad = zenithDistDeg * deg2rad
  const moonAirMass = Math.pow(1 - 0.96 * Math.pow(Math.sin(zenithDistRad), 2), -0.5)
  const illuminance = Math.pow(10, -0.4 * (apparentMag + 16.57))
  const rayleigh = Math.pow(10, 5.36) * (1.06 + Math.pow(Math.cos(zenithDistRad), 2))
  const mie = Math.pow(10, 6.15 - zenithDistDeg / 40)
  const moonBrightness =
    (rayleigh + mie) *
    illuminance *
    Math.pow(10, -0.4 * extinction * moonAirMass) *
    (1 - Math.pow(10, -0.4 * extinction))
  const darkBrightness = 34.08 * Math.exp(20.7233 - 0.92104 * darkSkySqm)
  return (20.7233 - Math.log((darkBrightness + moonBrightness) / 34.08)) / 0.92104
}
