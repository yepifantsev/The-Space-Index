import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  calculateLiveMoon,
  calculateGeneralLunarSkyGlow,
  calculateParallacticAngle,
  calculateBrightLimbAngle,
  calculateMoonLimbTilt,
  formatMoonLive,
} from '../src/formatters/moon-live.formatter.ts'
import { azimuthToCompass, altitudeStatus } from '../src/utils/panel-helpers.ts'

test('calculateLiveMoon returns current phase and horizontal coordinates', () => {
  const now = new Date('2026-11-27T05:13:37Z')
  const moon = calculateLiveMoon(30.3322, -81.6556, now)

  assert.equal(moon.name, 'Waning Gibbous')
  assert.equal(moon.glyph, '🌖')
  assert.equal(typeof moon.illumination, 'number')
  assert.ok(moon.illumination >= 0 && moon.illumination <= 100)
  assert.ok(moon.altitude >= -90 && moon.altitude <= 90)
  assert.equal(moon.aboveHorizon, moon.altitude >= 0)
  assert.ok(moon.azimuth >= 0 && moon.azimuth < 360)
  assert.equal(typeof moon.apparentMag, 'number')
  assert.equal(typeof moon.zenithSkySqm, 'number')
  assert.ok(moon.moonrise == null || Date.parse(moon.moonrise) >= now.getTime())
  assert.ok(moon.moonset == null || Date.parse(moon.moonset) >= now.getTime())
  assert.ok(moon.sunrise == null || Date.parse(moon.sunrise) >= now.getTime())
  assert.ok(moon.sunset == null || Date.parse(moon.sunset) >= now.getTime())
})

test('lunar age measures elapsed days since the previous new Moon', () => {
  const moon = calculateLiveMoon(30.3322, -81.6556, new Date('2026-12-01T18:39:48Z'))
  assert.ok(Math.abs(moon.ageDays - 22.4841) < 0.0001)
  const formatted = formatMoonLive({}, new Date('2026-12-01T18:39:48Z'))
  assert.ok(Math.abs(formatted.moon.ageDays - 22.4841) < 0.0001)
})

test('lunar age resets at the new Moon', () => {
  const ageAt = (time: string): number => calculateLiveMoon(30.3322, -81.6556, new Date(time)).ageDays
  assert.ok(ageAt('2026-11-09T07:01:42Z') > 29)
  assert.ok(ageAt('2026-11-09T07:02:42.000Z') > 29)
  assert.ok(ageAt('2026-11-09T07:02:42.392Z') < 0.0001)
  assert.ok(ageAt('2026-11-09T07:03:42Z') < 0.001)
})

test('calculateLiveMoon includes limb tilt angles', () => {
  const moon = calculateLiveMoon(
    40.7128,
    -74.0060,
    new Date('2026-11-27T12:00:00Z'),
  )

  assert.equal(typeof moon.brightLimbPositionAngle, 'number')
  assert.equal(typeof moon.parallacticAngle, 'number')
  assert.equal(typeof moon.tiltRelativeToHorizon, 'number')
  assert.ok(moon.brightLimbPositionAngle >= 0 && moon.brightLimbPositionAngle < 360)
  assert.ok(moon.parallacticAngle >= -180 && moon.parallacticAngle <= 180)
  assert.ok(moon.tiltRelativeToHorizon >= -180 && moon.tiltRelativeToHorizon <= 180)
})

test('calculateParallacticAngle returns a valid angle', () => {
  const q = calculateParallacticAngle(40.7128, -74.0060, new Date('2026-11-27T12:00:00Z'))
  assert.equal(typeof q, 'number')
  assert.ok(Number.isFinite(q))
  assert.ok(q >= -180 && q <= 180)
})

test('calculateBrightLimbAngle returns a valid angle', () => {
  const chi = calculateBrightLimbAngle(40.7128, -74.0060, new Date('2026-11-27T12:00:00Z'))
  assert.equal(typeof chi, 'number')
  assert.ok(Number.isFinite(chi))
  assert.ok(chi >= 0 && chi < 360)
})

test('calculateMoonLimbTilt returns all three angles', () => {
  const tilt = calculateMoonLimbTilt(40.7128, -74.0060, new Date('2026-11-27T12:00:00Z'))

  assert.equal(typeof tilt.brightLimbPositionAngle, 'number')
  assert.equal(typeof tilt.parallacticAngle, 'number')
  assert.equal(typeof tilt.tiltRelativeToHorizon, 'number')

  assert.ok(Number.isFinite(tilt.brightLimbPositionAngle))
  assert.ok(Number.isFinite(tilt.parallacticAngle))
  assert.ok(Number.isFinite(tilt.tiltRelativeToHorizon))
})

test('zenith sky glow returns dark sky when the Moon is below the horizon', () => {
  assert.equal(calculateGeneralLunarSkyGlow(0.5, -1).zenithSkySqm, 21.5)
})

test('azimuthToCompass maps bearings to the nearest cardinal direction', () => {
  assert.equal(azimuthToCompass(0), 'N')
  assert.equal(azimuthToCompass(45), 'NE')
  assert.equal(azimuthToCompass(135), 'SE')
  assert.equal(azimuthToCompass(225), 'SW')
  assert.equal(azimuthToCompass(315), 'NW')
})

test('altitudeStatus distinguishes above and below the horizon', () => {
  assert.equal(altitudeStatus(12), 'Above horizon')
  assert.equal(altitudeStatus(0), 'Above horizon')
  assert.equal(altitudeStatus(-0.5), 'Below horizon')
})
