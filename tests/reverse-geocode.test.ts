import { afterEach, beforeEach, describe, mock, test } from 'node:test'
import assert from 'node:assert/strict'
import { clearGeocodeCache, reverseGeocodeLabel } from '../src/utils/reverse-geocode.ts'

describe('reverseGeocodeLabel', () => {
  const originalFetch = globalThis.fetch

  beforeEach(() => {
    clearGeocodeCache()
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
  })

  test('resolves US coordinates to "City, ST" and collapses nearby 0.1° grid coordinates', async () => {
    const fetchMock = mock.fn(async () =>
      new Response(
        JSON.stringify({
          city: 'St Johns',
          principalSubdivisionCode: 'US-FL',
        }),
        { status: 200 },
      ),
    )
    globalThis.fetch = fetchMock as unknown as typeof fetch

    const first = await reverseGeocodeLabel(30.12, -81.62)
    const nearby = await reverseGeocodeLabel(30.14, -81.58)

    assert.equal(first, 'St Johns, FL')
    assert.equal(nearby, 'St Johns, FL')
    assert.equal(fetchMock.mock.callCount(), 1)
  })

  test('returns null gracefully on HTTP errors or network failures', async () => {
    let call = 0
    globalThis.fetch = (async () => {
      call += 1
      if (call === 1) return new Response('Rate limited', { status: 429 })
      throw new TypeError('Network failure')
    }) as unknown as typeof fetch

    assert.equal(await reverseGeocodeLabel(39.74, -104.99), null)
    assert.equal(await reverseGeocodeLabel(47.61, -122.33), null)
  })
})
