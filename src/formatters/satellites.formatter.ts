import type { AttributionLink } from '../types/attribution'

export interface SatellitePass {
  time: string
  maxAltitude: number
  direction: string
}

export interface FormattedSatellite {
  name: string
  noradId: string
  nextPass: SatellitePass
}

export interface FormattedSatellitesData {
  satellites: FormattedSatellite[]
}

export const title = 'Upcoming Satellite Passes'
export const attribution: AttributionLink = {
  label: 'CelesTrak',
  url: 'https://celestrak.org',
}
