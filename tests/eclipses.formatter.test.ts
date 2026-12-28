import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import {
  formatEclipses,
  calculateNextSolarEclipses,
  calculateNextLunarEclipses,
} from '../src/formatters/eclipses.formatter.ts'

const ST_JOHNS = { lat: 30.1, lon: -81.62 }
const LUXOR = { lat: 25.69, lon: 32.64 }
const BASE_NOW = new Date('2026-12-15T00:00:00Z')

describe('eclipses.formatter', () => {
  test('returns empty arrays when location is missing or invalid', () => {
    assert.deepEqual(formatEclipses(null, BASE_NOW), { location: null, solar: [], lunar: [] })
    assert.deepEqual(formatEclipses({ location: { lat: 'bad', lon: -81.62 } }, BASE_NOW).solar, [])
  })

  test('computes next 3 visible solar and lunar eclipses for 32259 with valid trajectories', () => {
    const formatted = formatEclipses({ location: ST_JOHNS }, BASE_NOW)
    assert.equal(formatted.solar.length, 3)
    assert.equal(formatted.lunar.length, 3)

    for (const s of formatted.solar) {
      assert.equal(s.path.length, 5)
      assert.ok(Date.parse(s.start) < Date.parse(s.max) && Date.parse(s.max) < Date.parse(s.end))
      assert.ok(s.moonToSunRadiusRatio > 0.85 && s.moonToSunRadiusRatio < 1.15)
      assert.ok(s.path.some((pt) => pt.sunAltitudeDeg > 0))
    }

    for (const l of formatted.lunar) {
      assert.equal(l.path.length, 5)
      assert.ok(Date.parse(l.penumbralBegin) < Date.parse(l.max) && Date.parse(l.max) < Date.parse(l.penumbralEnd))
      assert.ok(l.umbraToMoonRadiusRatio > 2 && l.penumbraToMoonRadiusRatio > l.umbraToMoonRadiusRatio)
      assert.ok(l.visibleAtStart || l.visibleAtMax || l.visibleAtEnd)
    }
  })

  test('populates total and annular contact timestamps when central phase occurs locally', () => {
    // Aug 2, 2027 Total Solar Eclipse in Luxor, Egypt
    const [totalSolar] = calculateNextSolarEclipses(LUXOR.lat, LUXOR.lon, new Date('2027-07-01T00:00:00Z'), 1)
    assert.ok(totalSolar)
    assert.equal(totalSolar.kind, 'total')
    assert.ok(totalSolar.totalBegin && totalSolar.totalEnd)
    assert.ok(Date.parse(totalSolar.start) < Date.parse(totalSolar.totalBegin))
    assert.ok(Date.parse(totalSolar.totalBegin) < Date.parse(totalSolar.max))
    assert.ok(Date.parse(totalSolar.max) < Date.parse(totalSolar.totalEnd))
    assert.ok(Date.parse(totalSolar.totalEnd) < Date.parse(totalSolar.end))

    // Jan 26, 2028 Annular Solar Eclipse in Quito, Ecuador
    const [annularSolar] = calculateNextSolarEclipses(-3.57, -80.45, new Date('2028-01-01T00:00:00Z'), 1)
    assert.ok(annularSolar)
    assert.equal(annularSolar.kind, 'annular')
    assert.ok(annularSolar.totalBegin && annularSolar.totalEnd)
  })

  test('populates partial and total lunar contact timestamps while leaving penumbral inner contacts null', () => {
    // Feb 20, 2027 Penumbral Lunar Eclipse in 32259
    const [penumbral] = calculateNextLunarEclipses(ST_JOHNS.lat, ST_JOHNS.lon, new Date('2027-02-01T00:00:00Z'), 1)
    assert.ok(penumbral)
    assert.equal(penumbral.kind, 'penumbral')
    assert.equal(penumbral.partialBegin, null)
    assert.equal(penumbral.totalBegin, null)

    // Jun 26, 2029 Total Lunar Eclipse in 32259
    const [totalLunar] = calculateNextLunarEclipses(ST_JOHNS.lat, ST_JOHNS.lon, new Date('2029-06-01T00:00:00Z'), 1)
    assert.ok(totalLunar)
    assert.equal(totalLunar.kind, 'total')
    assert.ok(totalLunar.partialBegin && totalLunar.totalBegin && totalLunar.totalEnd && totalLunar.partialEnd)
    assert.ok(Date.parse(totalLunar.penumbralBegin) < Date.parse(totalLunar.partialBegin))
    assert.ok(Date.parse(totalLunar.partialBegin) < Date.parse(totalLunar.totalBegin))
    assert.ok(Date.parse(totalLunar.totalBegin) < Date.parse(totalLunar.max))
  })

  // Test for fixes addressing issue with projections for high latitude (Anchorage, AK)
  test('keeps penumbral lunar eclipses outside the umbra and total lunar eclipses inside at high latitudes', () => {
    const ANCHORAGE = { lat: 61.2, lon: -149.9 }

    // Aug 16, 2027 Penumbral Lunar Eclipse in Anchorage
    const [penumbral] = calculateNextLunarEclipses(
      ANCHORAGE.lat,
      ANCHORAGE.lon,
      new Date('2027-08-01T00:00:00Z'),
      1,
    )
    assert.ok(penumbral)
    assert.equal(penumbral.kind, 'penumbral')
    const penumMax = penumbral.path.find((pt) => pt.label === 'max')
    assert.ok(penumMax)
    const penumDist = Math.hypot(penumMax.xMoonRadii, penumMax.yMoonRadii)
    assert.ok(
      penumDist > penumbral.umbraToMoonRadiusRatio - 1,
      `Expected penumbral shadow distance (${penumDist}) outside umbra (${penumbral.umbraToMoonRadiusRatio - 1})`,
    )

    // Dec 31, 2028 Total Lunar Eclipse in Anchorage
    const [total] = calculateNextLunarEclipses(
      ANCHORAGE.lat,
      ANCHORAGE.lon,
      new Date('2028-12-01T00:00:00Z'),
      1,
    )
    assert.ok(total)
    assert.equal(total.kind, 'total')
    const totalMax = total.path.find((pt) => pt.label === 'max')
    assert.ok(totalMax)
    const totalDist = Math.hypot(totalMax.xMoonRadii, totalMax.yMoonRadii)
    assert.ok(
      totalDist <= total.umbraToMoonRadiusRatio - 1,
      `Expected total shadow distance (${totalDist}) inside umbra (${total.umbraToMoonRadiusRatio - 1})`,
    )
  })

})
