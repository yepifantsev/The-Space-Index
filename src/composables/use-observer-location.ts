import { reactive } from 'vue'
import { reverseGeocodeLabel } from '../utils/reverse-geocode.ts'

export type ObserverLocationSource = 'default' | 'url' | 'gps' | 'search'

export interface ObserverLocation {
  lat: number
  lon: number
  label: string
  timeZone: string
  source: ObserverLocationSource
}

const STORAGE_KEY = 'the-space-index.observer-location'

interface NightForecastDefaultModule {
  data?: {
    location?: {
      lat?: number
      lon?: number
      name?: string
    }
  }
}

const nightForecastModules =
  typeof import.meta.glob === 'function'
    ? import.meta.glob<NightForecastDefaultModule>('../../data/night-forecast.json', {
        eager: true,
        import: 'default',
      })
    : {}

const bundledLocation = nightForecastModules['../../data/night-forecast.json']?.data?.location

const siteLocationName =
  typeof __SITE_LOCATION_NAME__ === 'string' && __SITE_LOCATION_NAME__.trim()
    ? __SITE_LOCATION_NAME__
    : (bundledLocation?.name ?? 'Greenwich, UK')

const siteTimeZone =
  typeof __SITE_TIME_ZONE__ === 'string' && __SITE_TIME_ZONE__.trim()
    ? __SITE_TIME_ZONE__
    : 'America/New_York'

const defaultLocation: ObserverLocation = {
  lat: typeof bundledLocation?.lat === 'number' && Number.isFinite(bundledLocation.lat) ? bundledLocation.lat : 51.48,
  lon: typeof bundledLocation?.lon === 'number' && Number.isFinite(bundledLocation.lon) ? bundledLocation.lon : 0,
  label: siteLocationName,
  timeZone: siteTimeZone,
  source: 'default',
}

let activeGeocodeController: AbortController | null = null

function resolveLocationLabel(lat: number, lon: number): void {
  activeGeocodeController?.abort()
  const controller = new AbortController()
  activeGeocodeController = controller

  void reverseGeocodeLabel(lat, lon, controller.signal).then((resolved) => {
    if (controller.signal.aborted || !resolved) return
    if (
      Math.abs(reactiveObserverLocation.lat - lat) < 0.0001 &&
      Math.abs(reactiveObserverLocation.lon - lon) < 0.0001 &&
      reactiveObserverLocation.source !== 'default'
    ) {
      reactiveObserverLocation.label = resolved
      saveLocation(reactiveObserverLocation)
    }
  })
}

function isValidCoordinates(lat: number, lon: number): boolean {
  return Number.isFinite(lat) && lat >= -90 && lat <= 90 &&
    Number.isFinite(lon) && lon >= -180 && lon <= 180
}

function isObserverLocationSource(value: unknown): value is ObserverLocationSource {
  return value === 'default' || value === 'url' || value === 'gps' || value === 'search'
}

function isValidTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value })
    return true
  } catch (error) {
    if (error instanceof RangeError) return false
    throw error
  }
}

function getTimeZoneForCoordinates(lat: number, lon: number): string {
  if (lat >= 18 && lat <= 72 && lon >= -180 && lon <= -60) {
    if (lat <= 23 && lon <= -150) return 'Pacific/Honolulu'
    if (lon <= -130) return 'America/Anchorage'
    if (lon <= -114) return 'America/Los_Angeles'
    if (lon <= -101) return 'America/Denver'
    if (lon <= -85) return 'America/Chicago'
    return 'America/New_York'
  }
  return Intl.DateTimeFormat().resolvedOptions().timeZone || __SITE_TIME_ZONE__
}

function coordinateLabel(lat: number, lon: number): string {
  return `${lat.toFixed(4)}, ${lon.toFixed(4)}`
}

function locationFromCoordinates(
  lat: number,
  lon: number,
  source: ObserverLocationSource,
  label = coordinateLabel(lat, lon),
): ObserverLocation {
  return {
    lat,
    lon,
    label,
    timeZone: getTimeZoneForCoordinates(lat, lon),
    source,
  }
}

function locationFromUrl(): ObserverLocation | null {
  const params = new URLSearchParams(window.location.search)
  const rawLat = params.get('lat')
  const rawLon = params.get('lon')
  if (rawLat === null && rawLon === null) return null
  if (rawLat === null || rawLon === null || !rawLat.trim() || !rawLon.trim()) {
    console.warn('Ignoring incomplete observer coordinates in the URL.')
    return null
  }

  const lat = Number(rawLat)
  const lon = Number(rawLon)
  if (!isValidCoordinates(lat, lon)) {
    console.warn('Ignoring invalid observer coordinates in the URL.')
    return null
  }

  return locationFromCoordinates(lat, lon, 'url')
}

function isStoredLocation(value: unknown): value is ObserverLocation {
  if (typeof value !== 'object' || value === null) return false
  const candidate = value as Record<string, unknown>
  return typeof candidate.lat === 'number' &&
    typeof candidate.lon === 'number' &&
    isValidCoordinates(candidate.lat, candidate.lon) &&
    typeof candidate.label === 'string' &&
    candidate.label.trim().length > 0 &&
    typeof candidate.timeZone === 'string' &&
    isValidTimeZone(candidate.timeZone) &&
    isObserverLocationSource(candidate.source) &&
    candidate.source !== 'default'
}

function locationFromStorage(): ObserverLocation | null {
  let stored: string | null
  try {
    stored = window.localStorage.getItem(STORAGE_KEY)
  } catch (error) {
    console.warn('Unable to read the saved observer location.', error)
    return null
  }
  if (stored === null) return null

  try {
    const parsed: unknown = JSON.parse(stored)
    if (!isStoredLocation(parsed)) {
      console.warn('Ignoring an invalid saved observer location.')
      return null
    }
    return parsed
  } catch (error) {
    if (error instanceof SyntaxError) {
      console.warn('The saved observer location is invalid JSON.', error)
      return null
    }
    throw error
  }
}

function initialLocation(): ObserverLocation {
  if (typeof window === 'undefined') return { ...defaultLocation }
  return locationFromUrl() ?? locationFromStorage() ?? { ...defaultLocation }
}

export const reactiveObserverLocation = reactive<ObserverLocation>(initialLocation())

if (
  reactiveObserverLocation.source === 'url' &&
  reactiveObserverLocation.label === coordinateLabel(reactiveObserverLocation.lat, reactiveObserverLocation.lon)
) {
  resolveLocationLabel(reactiveObserverLocation.lat, reactiveObserverLocation.lon)
}

function updateLocationUrl(location: ObserverLocation): void {
  const url = new URL(window.location.href)
  url.searchParams.set('lat', String(location.lat))
  url.searchParams.set('lon', String(location.lon))
  window.history.replaceState(window.history.state, '', url)
}

function saveLocation(location: ObserverLocation): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(location))
  } catch (error) {
    console.warn('Unable to save the observer location.', error)
  }
}

export function setObserverLocation(location: ObserverLocation): void {
  if (!isValidCoordinates(location.lat, location.lon)) {
    throw new RangeError('Observer latitude and longitude must be valid coordinates.')
  }
  if (!location.label.trim() || !isValidTimeZone(location.timeZone)) {
    throw new TypeError('Observer location must have a label and valid time zone.')
  }

  updateLocationUrl(location)
  Object.assign(reactiveObserverLocation, location)
  saveLocation(reactiveObserverLocation)

  if (location.label === coordinateLabel(location.lat, location.lon)) {
    resolveLocationLabel(location.lat, location.lon)
  }
}

export function resetObserverLocation(): void {
  // Prevents an in-flight BigDataCloud response from overwriting default 
  // location if the user clicks "Reset" before the network request finishes
  activeGeocodeController?.abort()
  Object.assign(reactiveObserverLocation, defaultLocation)
  try {
    window.localStorage.removeItem(STORAGE_KEY)
  } catch (error) {
    console.warn('Unable to clear the saved observer location.', error)
  }

  const url = new URL(window.location.href)
  url.searchParams.delete('lat')
  url.searchParams.delete('lon')
  window.history.replaceState(window.history.state, '', url)
}

export function requestBrowserLocation(): Promise<ObserverLocation> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    return Promise.reject(new Error('Browser geolocation is not available.'))
  }

  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (!isValidCoordinates(coords.latitude, coords.longitude)) {
          reject(new RangeError('Browser returned invalid location coordinates.'))
          return
        }
        resolve(locationFromCoordinates(coords.latitude, coords.longitude, 'gps'))
      },
      (error) => reject(new Error(error.message || 'Browser could not determine your location.')),
      { enableHighAccuracy: false, maximumAge: 300_000, timeout: 10_000 },
    )
  })
}