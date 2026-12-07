export interface Coordinates {
  readonly lat: number
  readonly lon: number
}

export const DEFAULT_LOCATION: Coordinates = Object.freeze({
  lat: 51.4769,
  lon: -0.0005,
})

const DEFAULT_LOCATION_NAME = 'Greenwich, UK'

export function configuredLocation(): Coordinates {
  return {
    lat: Number(process.env.SITE_LAT || DEFAULT_LOCATION.lat),
    lon: Number(process.env.SITE_LON || DEFAULT_LOCATION.lon),
  }
}

export function configuredPlanetObserverLocation(): Coordinates {
  const location = configuredLocation()
  if (!Number.isFinite(location.lat) || location.lat < -90 || location.lat > 90) {
    throw new Error('SITE_LAT must be a number between -90 and 90')
  }
  if (!Number.isFinite(location.lon) || location.lon < -180 || location.lon > 180) {
    throw new Error('SITE_LON must be a number between -180 and 180')
  }
  return location
}

export function configuredLocationName(): string {
  return (process.env.SITE_LOCATION_NAME || DEFAULT_LOCATION_NAME)
    .replace(/^["']|["']$/g, '')
    .trim()
}
