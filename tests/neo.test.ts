import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  classifyNEO,
  estimateDiameterMeters,
  formatRaw,
} from '../src/formatters/neo.formatter.ts'
import { requireDefined } from './helpers/required.ts'

test('NEO diameter estimate uses the NASA moderate-albedo conversion', () => {
  assert.equal(estimateDiameterMeters(null), null)
  const diameter = estimateDiameterMeters(22)
  assert.ok(diameter !== null && Math.abs(diameter - 141.45) < 1)
})

test('NEO classification uses Torino and Palermo for critical status', () => {
  assert.equal(classifyNEO(0.002, 22, 1, null), 'critical')
  assert.equal(classifyNEO(0.002, 22, 0, -1.5), 'critical')
  assert.equal(classifyNEO(0.002, 22, 0, -2), 'critical')
  assert.equal(classifyNEO(0.05, 30, 0, -2.1), 'general')
  assert.equal(classifyNEO(0.05, 30, 0, null), 'general')
  assert.equal(classifyNEO(0.003, 22, 0, null), 'closer')
  assert.equal(classifyNEO(0.01, 24), 'closer')
  assert.equal(classifyNEO(0.02, 24), 'close')
  assert.equal(classifyNEO(0.02, 22), 'closer')
  assert.equal(classifyNEO(0.05, 30), 'general')
})

test('NEO formatting merges Sentry Torino data by designation', () => {
  const formatted = formatRaw({
    cad: {
      fields: ['des', 'cd', 'dist', 'v_rel', 'h'],
      data: [['2026 AA', '2026-Jan-01 12:00', '0.02', '10000', '22']],
    },
    sentry: {
      fields: ['des', 'ts_max', 'ps_max'],
      data: [['2026 AA', '1', '-1.5']],
    },
  })

  const approach = requireDefined(formatted.approaches[0])
  assert.equal(approach.torinoMax, 1)
  assert.equal(approach.palermoMax, -1.5)
  assert.equal(approach.classification, 'critical')
  assert.equal(approach.impactWatch, true)
})

test('NEO formatting supports live Sentry object entries', () => {
  const formatted = formatRaw({
    cad: {
      fields: ['des', 'cd', 'dist', 'v_rel', 'h'],
      data: [['101955 Bennu', '2026-Jan-01 12:00', '0.02', '10000', '22']],
    },
    sentry: {
      data: [{ des: '101955', ts_max: null, ps_max: '-1.58' }],
    },
  })

  const approach = requireDefined(formatted.approaches[0])
  assert.equal(approach.torinoMax, 0)
  assert.equal(approach.palermoMax, -1.58)
  assert.equal(approach.classification, 'critical')
  assert.equal(approach.impactWatch, true)
})
