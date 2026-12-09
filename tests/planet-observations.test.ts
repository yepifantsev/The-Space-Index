import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as Astronomy from 'astronomy-engine'
import {
  calculateLiveJupiterGreatRedSpot,
  formatJupiterObservation,
  formatSaturnObservation,
} from '../src/formatters/planet-observations.formatter.ts'
import { requireDefined } from './helpers/required.ts'

const now = new Date('2026-01-01T00:00:00Z')
const observer = { lat: 51.4769, lon: -0.0005 }
const jupiterEphemeris = {
  data: [{
    Dobs: 4.9,
    'App. Radius': 20,
    'SEP lat': -0.5,
    NP: 22,
    'SEP long': 100,
    'GRS long': 105,
    'GRS lat': -22,
  }],
}

const saturnMoonsEphemeris = [
  {
    name: 'Titan',
    response: {
      result: [
        '$$SOE',
        ' 2026-Jan-01 00:00:00.000, , , 67.00919, -5.50401, 0.00811317667343, 0.1566801,',
        '$$EOE',
      ].join('\n'),
    },
  },
  {
    name: 'Rhea',
    response: {
      result: [
        '$$SOE',
        ' 2026-Jan-01 00:00:00.000, , , 120.5, 2.1, 0.00352, 0.05,',
        '$$EOE',
      ].join('\n'),
    },
  },
  {
    name: 'Dione',
    response: {
      result: [
        '$$SOE',
        ' 2026-Jan-01 00:00:00.000, , , 210.0, -1.8, 0.00252, -0.04,',
        '$$EOE',
      ].join('\n'),
    },
  },
  {
    name: 'Tethys',
    response: {
      result: [
        '$$SOE',
        ' 2026-Jan-01 00:00:00.000, , , 315.2, 4.0, 0.00197, 0.03,',
        '$$EOE',
      ].join('\n'),
    },
  },
]

test('Jupiter observation includes apparent geometry, a visible GRS, and four moons', () => {
  const observation = formatJupiterObservation(jupiterEphemeris, { now, observer })

  assert.equal(observation.observedAt, now.toISOString())
  assert.equal(observation.angularDiameterArcsec, 40)
  assert.deepEqual(observation.observer, observer)
  assert.ok(Number.isFinite(observation.altAzMag.altitude))
  assert.ok(Number.isFinite(observation.altAzMag.azimuth))
  assert.ok(Number.isFinite(observation.altAzMag.magnitude))
  assert.equal(observation.greatRedSpot.visible, true)
  assert.equal(observation.greatRedSpot.longitudeFromMeridianDeg, 5)
  assert.deepEqual(observation.moons.map((moon) => moon.name), ['Io', 'Europa', 'Ganymede', 'Callisto'])
  assert.ok(observation.moons.every((moon) =>
    Number.isFinite(moon.xArcsec) && Number.isFinite(moon.yArcsec),
  ))
})

test('Jupiter hides the Great Red Spot on the far hemisphere', () => {
  const observation = formatJupiterObservation({
    data: [{
      ...jupiterEphemeris.data[0],
      'GRS long': 280,
    }],
  }, { now, observer })

  assert.equal(observation.greatRedSpot.visible, false)
})

test('Jupiter Great Red Spot advances across the disk and returns after one System II rotation', () => {
  const observation = formatJupiterObservation(jupiterEphemeris, { now, observer })
  const oneHourLater = calculateLiveJupiterGreatRedSpot(
    observation,
    new Date(now.getTime() + 60 * 60 * 1000),
  )
  const fiveHoursLater = calculateLiveJupiterGreatRedSpot(
    observation,
    new Date(now.getTime() + 5 * 60 * 60 * 1000),
  )
  const tenHoursLater = calculateLiveJupiterGreatRedSpot(
    observation,
    new Date(now.getTime() + 10 * 60 * 60 * 1000),
  )

  assert.ok(oneHourLater.x < observation.greatRedSpot.x)
  assert.equal(oneHourLater.visible, true)
  assert.equal(fiveHoursLater.visible, false)
  assert.equal(tenHoursLater.visible, true)
  assert.ok(Math.abs(tenHoursLater.longitudeFromMeridianDeg) < 5)
})

test('Saturn observation derives ring tilt and projects four moons into the sky plane', () => {
  const observation = formatSaturnObservation(saturnMoonsEphemeris, { now, observer })

  assert.ok(observation.distanceAu > 0)
  assert.ok(observation.angularDiameterArcsec > 0)
  assert.deepEqual(observation.observer, observer)
  assert.ok(Number.isFinite(observation.altAzMag.altitude))
  assert.ok(Number.isFinite(observation.altAzMag.azimuth))
  assert.equal(
    observation.altAzMag.magnitude,
    Astronomy.Illumination(Astronomy.Body.Saturn, now).mag,
  )
  assert.ok(observation.ringOpeningAngleDeg >= -90 && observation.ringOpeningAngleDeg <= 90)
  assert.deepEqual(observation.moons.map((moon) => moon.name), ['Titan', 'Rhea', 'Dione', 'Tethys'])
  assert.ok(observation.moons.every((moon) =>
    Number.isFinite(moon.xArcsec) &&
    Number.isFinite(moon.yArcsec) &&
    typeof moon.magnitude === 'number' &&
    Number.isFinite(moon.magnitude),
  ))
})

test('invalid planet ephemerides fail explicitly', () => {
  assert.throws(() => formatJupiterObservation({}, { now, observer }), /IMCCE Jupiter ephemeris/)
  assert.throws(() => formatSaturnObservation([], { now, observer }), /Horizons Saturn moons ephemeris/)
  assert.throws(
    () => formatSaturnObservation([{ name: 'Titan', response: { result: 'unavailable' } }], { now, observer }),
    /Horizons response/,
  )
})
