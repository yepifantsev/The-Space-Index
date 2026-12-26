import {
  computeSatellitePasses,
  isSatelliteObserverLocation,
  isSatellitesRawPayload,
  type SatelliteObserverLocation,
  type SatellitesRawPayload,
} from '../formatters/satellites.formatter'

interface SatellitePassRequest {
  id: number
  raw: SatellitesRawPayload
  observer: SatelliteObserverLocation
  now: number
}

function isSatellitePassRequest(value: unknown): value is SatellitePassRequest {
  if (typeof value !== 'object' || value === null) return false
  const request = value as Record<string, unknown>
  return typeof request.id === 'number' &&
    Number.isInteger(request.id) &&
    isSatellitesRawPayload(request.raw) &&
    isSatelliteObserverLocation(request.observer) &&
    typeof request.now === 'number' &&
    Number.isFinite(request.now)
}

self.addEventListener('message', (event) => {
  const message: unknown = event.data
  if (!isSatellitePassRequest(message)) {
    self.postMessage({ id: -1, error: 'Invalid satellite-pass calculation request.' })
    return
  }

  try {
    const data = computeSatellitePasses(message.raw, message.observer, new Date(message.now))
    self.postMessage({ id: message.id, data })
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'Satellite pass calculation failed.'
    self.postMessage({ id: message.id, error: detail })
  }
})
