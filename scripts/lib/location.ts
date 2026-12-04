export interface Coordinates {
  readonly lat: number
  readonly lon: number
}

export const DEFAULT_LOCATION: Coordinates = Object.freeze({
  lat: 51.4769,
  lon: -0.0005,
})
