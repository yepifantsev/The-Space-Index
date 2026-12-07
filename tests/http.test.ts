import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fetchJson, fetchText } from '../scripts/lib/http.ts'

function isValuePayload(value: unknown): value is { value: number } {
  return typeof value === 'object' &&
    value !== null &&
    'value' in value &&
    typeof value.value === 'number'
}

function isRecoveredPayload(value: unknown): value is { recovered: boolean } {
  return typeof value === 'object' &&
    value !== null &&
    'recovered' in value &&
    typeof value.recovered === 'boolean'
}

test('fetchJson returns a successful JSON response', async () => {
  const original = globalThis.fetch
  globalThis.fetch = async () =>
    Response.json({ value: 42 }, { status: 200, statusText: 'OK' })
  try {
    await assert.doesNotReject(() => fetchJson('https://example.test/data.json', isValuePayload))
    assert.deepEqual(await fetchJson('https://example.test/data.json', isValuePayload), { value: 42 })
  } finally {
    globalThis.fetch = original
  }
})

test('fetchJson retries retryable HTTP failures', async () => {
  const original = globalThis.fetch
  let calls = 0
  globalThis.fetch = async () => {
    calls += 1
    if (calls === 1) {
      return Response.json({}, { status: 503, statusText: 'Unavailable' })
    }
    return Response.json({ recovered: true }, { status: 200, statusText: 'OK' })
  }
  try {
    const result = await fetchJson(
      'https://example.test/retry.json',
      isRecoveredPayload,
      { retryDelayMs: 0 },
    )
    assert.deepEqual(result, { recovered: true })
    assert.equal(calls, 2)
  } finally {
    globalThis.fetch = original
  }
})

test('fetchJson rejects responses that fail the supplied guard', async () => {
  const original = globalThis.fetch
  globalThis.fetch = async () => Response.json({ unexpected: true }, { status: 200 })
  try {
    await assert.rejects(
      () => fetchJson('https://example.test/data.json', isValuePayload, { retryCount: 0 }),
      /Unexpected JSON payload/,
    )
  } finally {
    globalThis.fetch = original
  }
})

test('fetchText returns text and reports final network failure', async () => {
  const original = globalThis.fetch
  let calls = 0
  globalThis.fetch = async () => {
    calls += 1
    throw new TypeError('network down')
  }
  try {
    await assert.rejects(
      () => fetchText('https://example.test/data.txt', { retryCount: 2, retryDelayMs: 0 }),
      /Request failed/,
    )
    assert.equal(calls, 3)
  } finally {
    globalThis.fetch = original
  }
})
