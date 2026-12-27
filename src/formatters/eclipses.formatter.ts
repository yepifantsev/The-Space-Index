import * as Astronomy from 'astronomy-engine'
import type { AttributionLink } from '../types/attribution'
import { roundTo } from '../utils/format-helpers.ts'

export interface EclipseLocation {
  name?: string
  lat?: number | string
  lon?: number | string
  [key: string]: unknown
}

export interface EclipsesRawPayload {
  location?: EclipseLocation | null
}

export interface EclipseChartPoint {
  label: 'start' | 'mid-1' | 'max' | 'mid-2' | 'end'
  time: string
  /** Moon center X offset from Sun center, in solar radii (+ = right / clockwise along horizon) */
  xSolarRadii: number
  /** Moon center Y offset from Sun center, in solar radii (+ = up toward zenith) */
  ySolarRadii: number
  sunAltitudeDeg: number
}

export interface LunarEclipseChartPoint {
  label: 'start' | 'mid-1' | 'max' | 'mid-2' | 'end'
  time: string
  /** Shadow center X offset from Moon center, in Moon radii (+ = right along horizon) */
  xMoonRadii: number
  /** Shadow center Y offset from Moon center, in Moon radii (+ = up toward zenith) */
  yMoonRadii: number
  moonAltitudeDeg: number
}

export interface LocalSolarEclipseItem {
  kind: 'partial' | 'annular' | 'total'
  obscurationPct: number
  start: string
  totalBegin: string | null
  max: string
  totalEnd: string | null
  end: string
  peakSunAltitudeDeg: number
  peakSunAzimuthDeg: number
  /** Ratio of Moon apparent radius to Sun apparent radius at peak */
  moonToSunRadiusRatio: number
  /** Direction angle of Moon motion across Sun in screen coords (degrees, 0 = right, 90 = up) */
  pathAngleDeg: number
  /** Path points from partial start to partial end for SVG rendering */
  path: EclipseChartPoint[]
}

export interface LocalLunarEclipseItem {
  kind: 'penumbral' | 'partial' | 'total'
  obscuration: number
  penumbralBegin: string
  partialBegin: string | null
  totalBegin: string | null
  max: string
  totalEnd: string | null
  partialEnd: string | null
  penumbralEnd: string
  peakMoonAltitudeDeg: number
  peakMoonAzimuthDeg: number
  /** Visible phases while Moon is above horizon (> 0°) */
  visibleAtStart: boolean
  visibleAtMax: boolean
  visibleAtEnd: boolean
  /** Earth umbral radius divided by Moon apparent radius at peak (~2.6x) */
  umbraToMoonRadiusRatio: number
  /** Earth penumbral radius divided by Moon apparent radius at peak (~4.6x) */
  penumbraToMoonRadiusRatio: number
  /** Direction angle of Moon motion relative to Earth's shadow (degrees, 0 = right, 90 = up) */
  pathAngleDeg: number
  /** Path of Moon center relative to Earth's shadow (inverted so Moon stays centered in SVG) */
  path: LunarEclipseChartPoint[]
}

export interface FormattedEclipsesData {
  location: EclipseLocation | null
  solar: LocalSolarEclipseItem[]
  lunar: LocalLunarEclipseItem[]
}

export interface EclipseObserverOverride {
  lat: number
  lon: number
  label?: string
}

export const title = 'Eclipses'
export const solarTitle = 'Solar Eclipses'
export const lunarTitle = 'Lunar Eclipses'
export const attribution: AttributionLink[] = [
  { label: 'Astronomy Engine', url: 'https://github.com' },
]

const AU_KM = 149597870.7
const SUN_RADIUS_KM = 695700
const MOON_RADIUS_KM = 1737.4
const EARTH_RADIUS_KM = 6378.137

function computeLunarShadowOffset(
  time: Date,
  observer: Astronomy.Observer,
  label: LunarEclipseChartPoint['label'],
): {
  point: LunarEclipseChartPoint
  umbraToMoonRatio: number
  penumbraToMoonRatio: number
} {
  // True geocentric J2000 vectors from Earth's center (no topocentric parallax or stellar aberration)
  const sunVec = Astronomy.GeoVector(Astronomy.Body.Sun, time, false)
  const moonVec = Astronomy.GeoVector(Astronomy.Body.Moon, time, false)
  const shadowVec = new Astronomy.Vector(-sunVec.x, -sunVec.y, -sunVec.z, sunVec.t)
  
  // Rotate J2000 RA/Dec to equator-of-date using Astronomy.RotateVector(Astronomy.Rotation_EQJ_EQD(time), ...)
  const rotEqjToEqd = Astronomy.Rotation_EQJ_EQD(time)
  const moonEqd = Astronomy.EquatorFromVector(Astronomy.RotateVector(rotEqjToEqd, moonVec))
  const shadowEqd = Astronomy.EquatorFromVector(Astronomy.RotateVector(rotEqjToEqd, shadowVec))

  // Unrefracted horizon coordinates align the shadow plane with the local horizon (up = zenith)
  const moonHor = Astronomy.Horizon(time, observer, moonEqd.ra, moonEqd.dec)
  const shadowHor = Astronomy.Horizon(time, observer, shadowEqd.ra, shadowEqd.dec)

  const moonDistanceKm = moonEqd.dist * AU_KM
  const sunDistanceKm = sunVec.Length() * AU_KM
  const moonRadiusDeg = angularRadiusDeg(MOON_RADIUS_KM, moonEqd.dist)

  // Angular radii of Earth's shadow cones at the Moon's distance (with 1.02 atmospheric factor)
  const solarParallaxRad = Math.asin(EARTH_RADIUS_KM / sunDistanceKm)
  const lunarParallaxRad = Math.asin(EARTH_RADIUS_KM / moonDistanceKm)
  const sunRadiusRad = Math.asin(SUN_RADIUS_KM / sunDistanceKm)

  const umbraRadiusDeg =
    1.02 * (lunarParallaxRad + solarParallaxRad - sunRadiusRad) * Astronomy.RAD2DEG
  const penumbraRadiusDeg =
    1.02 * (lunarParallaxRad + solarParallaxRad + sunRadiusRad) * Astronomy.RAD2DEG

  let dAz = shadowHor.azimuth - moonHor.azimuth
  while (dAz > 180) dAz -= 360
  while (dAz < -180) dAz += 360

  const dXDeg = dAz * Math.cos(moonHor.altitude * Astronomy.DEG2RAD)
  const dYDeg = shadowHor.altitude - moonHor.altitude

  return {
    point: {
      label,
      time: time.toISOString(),
      xMoonRadii: roundTo(dXDeg / moonRadiusDeg, 4),
      yMoonRadii: roundTo(dYDeg / moonRadiusDeg, 4),
      moonAltitudeDeg: roundTo(moonHor.altitude, 1),
    },
    umbraToMoonRatio: umbraRadiusDeg / moonRadiusDeg,
    penumbraToMoonRatio: penumbraRadiusDeg / moonRadiusDeg,
  }
}

function angularRadiusDeg(bodyRadiusKm: number, distanceAu: number): number {
  const distanceKm = distanceAu * AU_KM
  return Math.asin(bodyRadiusKm / distanceKm) * Astronomy.RAD2DEG
}

/**
 * Computes Moon center offset relative to Sun center in horizontal (Alt/Az) coordinates,
 * normalized to solar radii (+X = right along horizon, +Y = up toward zenith).
 */
function computeRelativeHorizonOffset(
  time: Date,
  observer: Astronomy.Observer,
  label: EclipseChartPoint['label'],
): { point: EclipseChartPoint; moonToSunRatio: number; sunAzimuth: number } {
  const sunEq = Astronomy.Equator(Astronomy.Body.Sun, time, observer, true, true)
  const moonEq = Astronomy.Equator(Astronomy.Body.Moon, time, observer, true, true)

  const sunHor = Astronomy.Horizon(time, observer, sunEq.ra, sunEq.dec)
  const moonHor = Astronomy.Horizon(time, observer, moonEq.ra, moonEq.dec)

  const sunRadiusDeg = angularRadiusDeg(SUN_RADIUS_KM, sunEq.dist)
  const moonRadiusDeg = angularRadiusDeg(MOON_RADIUS_KM, moonEq.dist)

  // Wrap delta azimuth to [-180, 180] and scale by cos(altitude) for local tangent plane
  let dAz = moonHor.azimuth - sunHor.azimuth
  while (dAz > 180) dAz -= 360
  while (dAz < -180) dAz += 360

  const dXDeg = dAz * Math.cos(sunHor.altitude * Astronomy.DEG2RAD)
  const dYDeg = moonHor.altitude - sunHor.altitude

  return {
    point: {
      label,
      time: time.toISOString(),
      xSolarRadii: roundTo(dXDeg / sunRadiusDeg, 4),
      ySolarRadii: roundTo(dYDeg / sunRadiusDeg, 4),
      sunAltitudeDeg: roundTo(sunHor.altitude, 1),
    },
    moonToSunRatio: moonRadiusDeg / sunRadiusDeg,
    sunAzimuth: sunHor.azimuth,
  }
}

export function calculateNextSolarEclipses(
  lat: number,
  lon: number,
  now = new Date(),
  count = 3,
): LocalSolarEclipseItem[] {
  const observer = new Astronomy.Observer(lat, lon, 0)
  const results: LocalSolarEclipseItem[] = []
  let eclipse = Astronomy.SearchLocalSolarEclipse(now, observer)

  // Safety guard: search up to ~25 years ahead to guarantee 3 local events
  const maxSearchMs = now.getTime() + 25 * 365.25 * 86400000

  while (results.length < count && eclipse.peak.time.date.getTime() < maxSearchMs) {
    const startTime = eclipse.partial_begin.time.date
    const peakTime = eclipse.peak.time.date
    const endTime = eclipse.partial_end.time.date

    // Only include eclipses where at least part of the event occurs above the horizon
    const maxAlt = Math.max(
      eclipse.partial_begin.altitude,
      eclipse.peak.altitude,
      eclipse.partial_end.altitude,
    )

    if (endTime.getTime() >= now.getTime() && maxAlt > 0) {
      const mid1Time = new Date((startTime.getTime() + peakTime.getTime()) / 2)
      const mid2Time = new Date((peakTime.getTime() + endTime.getTime()) / 2)

      const startSample = computeRelativeHorizonOffset(startTime, observer, 'start')
      const mid1Sample = computeRelativeHorizonOffset(mid1Time, observer, 'mid-1')
      const maxSample = computeRelativeHorizonOffset(peakTime, observer, 'max')
      const mid2Sample = computeRelativeHorizonOffset(mid2Time, observer, 'mid-2')
      const endSample = computeRelativeHorizonOffset(endTime, observer, 'end')

      const dx = endSample.point.xSolarRadii - startSample.point.xSolarRadii
      const dy = endSample.point.ySolarRadii - startSample.point.ySolarRadii
      const pathAngleDeg = Math.atan2(dy, dx) * Astronomy.RAD2DEG

      results.push({
        kind: mapSolarEclipseKind(eclipse.kind),
        obscurationPct: roundTo(eclipse.obscuration * 100, 1),
        start: startTime.toISOString(),
        totalBegin: eclipse.total_begin ? eclipse.total_begin.time.date.toISOString() : null,
        max: peakTime.toISOString(),
        totalEnd: eclipse.total_end ? eclipse.total_end.time.date.toISOString() : null,
        end: endTime.toISOString(),
        peakSunAltitudeDeg: roundTo(eclipse.peak.altitude, 1),
        peakSunAzimuthDeg: roundTo(maxSample.sunAzimuth, 1),
        moonToSunRadiusRatio: roundTo(maxSample.moonToSunRatio, 4),
        pathAngleDeg: roundTo(pathAngleDeg, 1),
        path: [
          startSample.point,
          mid1Sample.point,
          maxSample.point,
          mid2Sample.point,
          endSample.point,
        ],
      })
    }

    eclipse = Astronomy.NextLocalSolarEclipse(eclipse.peak.time, observer)
  }

  return results
}

function getMoonAltAzAt(time: Date, observer: Astronomy.Observer): { altitude: number; azimuth: number } {
  const eq = Astronomy.Equator(Astronomy.Body.Moon, time, observer, true, true)
  const hor = Astronomy.Horizon(time, observer, eq.ra, eq.dec, 'normal')
  return { altitude: hor.altitude, azimuth: hor.azimuth }
}

export function calculateNextLunarEclipses(
  lat: number,
  lon: number,
  now = new Date(),
  count = 3,
): LocalLunarEclipseItem[] {
  const observer = new Astronomy.Observer(lat, lon, 0)
  const results: LocalLunarEclipseItem[] = []
  let eclipse = Astronomy.SearchLunarEclipse(now)

  const maxSearchMs = now.getTime() + 15 * 365.25 * 86400000

  while (results.length < count && eclipse.peak.date.getTime() < maxSearchMs) {
    const peakMs = eclipse.peak.date.getTime()
    const penumStart = new Date(peakMs - eclipse.sd_penum * 60000)
    const penumEnd = new Date(peakMs + eclipse.sd_penum * 60000)
    const partialStart = eclipse.sd_partial > 0 ? new Date(peakMs - eclipse.sd_partial * 60000) : null
    const partialEnd = eclipse.sd_partial > 0 ? new Date(peakMs + eclipse.sd_partial * 60000) : null
    const totalStart = eclipse.sd_total > 0 ? new Date(peakMs - eclipse.sd_total * 60000) : null
    const totalEnd = eclipse.sd_total > 0 ? new Date(peakMs + eclipse.sd_total * 60000) : null

    const startHor = getMoonAltAzAt(penumStart, observer)
    const maxHor = getMoonAltAzAt(eclipse.peak.date, observer)
    const endHor = getMoonAltAzAt(penumEnd, observer)

    // Visible from observer if the Moon is above the horizon at start, peak, or end
    const isVisible =
      penumEnd.getTime() >= now.getTime() &&
      (startHor.altitude > 0 || maxHor.altitude > 0 || endHor.altitude > 0)

    if (isVisible) {
      const mid1Time = new Date((penumStart.getTime() + peakMs) / 2)
      const mid2Time = new Date((peakMs + penumEnd.getTime()) / 2)

      const startSample = computeLunarShadowOffset(penumStart, observer, 'start')
      const mid1Sample = computeLunarShadowOffset(mid1Time, observer, 'mid-1')
      const maxSample = computeLunarShadowOffset(eclipse.peak.date, observer, 'max')
      const mid2Sample = computeLunarShadowOffset(mid2Time, observer, 'mid-2')
      const endSample = computeLunarShadowOffset(penumEnd, observer, 'end')

      // Invert shadow shift so pathAngleDeg reflects the Moon's direction across the shadow
      const dx = -(endSample.point.xMoonRadii - startSample.point.xMoonRadii)
      const dy = -(endSample.point.yMoonRadii - startSample.point.yMoonRadii)
      const pathAngleDeg = Math.atan2(dy, dx) * Astronomy.RAD2DEG

      results.push({
        kind: mapMoonEclipseKind(eclipse.kind),
        obscuration: roundTo(eclipse.obscuration * 100, 1),
        penumbralBegin: penumStart.toISOString(),
        partialBegin: partialStart ? partialStart.toISOString() : null,
        totalBegin: totalStart ? totalStart.toISOString() : null,
        max: eclipse.peak.date.toISOString(),
        totalEnd: totalEnd ? totalEnd.toISOString() : null,
        partialEnd: partialEnd ? partialEnd.toISOString() : null,
        penumbralEnd: penumEnd.toISOString(),
        peakMoonAltitudeDeg: roundTo(maxHor.altitude, 1),
        peakMoonAzimuthDeg: roundTo(maxHor.azimuth, 1),
        visibleAtStart: startHor.altitude > 0,
        visibleAtMax: maxHor.altitude > 0,
        visibleAtEnd: endHor.altitude > 0,
        umbraToMoonRadiusRatio: roundTo(maxSample.umbraToMoonRatio, 4),
        penumbraToMoonRadiusRatio: roundTo(maxSample.penumbraToMoonRatio, 4),
        pathAngleDeg: roundTo(pathAngleDeg, 1),
        path: [
          startSample.point,
          mid1Sample.point,
          maxSample.point,
          mid2Sample.point,
          endSample.point,
        ],
      })
    }

    eclipse = Astronomy.NextLunarEclipse(eclipse.peak)
  }

  return results
}

export interface EclipseObserverOverride {
  lat: number
  lon: number
  label?: string
}

export function formatEclipses(
  raw: EclipsesRawPayload | null | undefined,
  now = new Date(),
  observer?: EclipseObserverOverride,
): FormattedEclipsesData {
  const baseLocation = raw?.location ?? null
  const lat = observer ? observer.lat : Number(baseLocation?.lat)
  const lon = observer ? observer.lon : Number(baseLocation?.lon)
  const location: EclipseLocation | null = observer
    ? { ...(baseLocation ?? {}), lat: observer.lat, lon: observer.lon, ...(observer.label ? { name: observer.label } : {}) }
    : baseLocation

  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return { location, solar: [], lunar: [] }
  }

  return {
    location,
    solar: calculateNextSolarEclipses(lat, lon, now, 3),
    lunar: calculateNextLunarEclipses(lat, lon, now, 3),
  }
}

function mapSolarEclipseKind(kind: Astronomy.EclipseKind): LocalSolarEclipseItem['kind'] {
  switch (kind) {
    case Astronomy.EclipseKind.Total:
      return 'total'
    case Astronomy.EclipseKind.Annular:
      return 'annular'
    case Astronomy.EclipseKind.Partial:
    default:
      return 'partial'
  }
}

function mapMoonEclipseKind(kind: Astronomy.EclipseKind): LocalLunarEclipseItem['kind'] {
  switch (kind) {
    case Astronomy.EclipseKind.Total:
      return 'total'
    case Astronomy.EclipseKind.Penumbral:
      return 'penumbral'
    case Astronomy.EclipseKind.Partial:
    default:
      return 'partial'
  }
}
