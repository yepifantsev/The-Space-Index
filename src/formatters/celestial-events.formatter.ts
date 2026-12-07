import type { AttributionLink } from './transparency.formatter'


/* 
  Interfaces describing meteor showers and comets data
*/

export interface MeteorShowerItem {
  peakUtc?: string
  [key: string]: unknown
}

export interface RawCometItem {
  fullname?: string
  name?: string
  current_mag?: number | string | null
  perihelion_date?: string
  is_observed?: boolean
}

export interface FormattedComet {
  name: string
  magnitude: number
  perihelionDate: string | undefined
  isObserved: boolean | undefined
}

export interface CelestialEventsRawPayload {
  location?: unknown
  active?: Array<MeteorShowerItem | null | undefined>
  comets?: RawCometItem[]
  peakHr?: unknown
  verdict?: string | { headline?: string | null } | null
}

export interface FormattedCelestialEventsData {
  location: unknown
  showers: MeteorShowerItem[]
  comets: FormattedComet[]
  peakHr: unknown
  verdict: string | null
}

export const title = 'Active Meteor Showers & Comets'
export const attribution: AttributionLink[] = [
  { label: 'MSCal', url: 'https://meteorshowercal.com/api/docs/' },
  { label: 'COBS', url: 'https://www.cobs.si/' },
]


/* 
  Formatter functions
*/

// Formats raw celestial events data into structured format
export function formatRaw(raw: CelestialEventsRawPayload): FormattedCelestialEventsData {
  // Sort active meteor showers by their peak UTC date, with invalid dates pushed to the end
  const sortedActive = (raw.active ?? [])
    .filter((item): item is MeteorShowerItem => Boolean(item))
    .sort((first, second) =>
      (Date.parse(first.peakUtc ?? '') || Number.MAX_SAFE_INTEGER) -
      (Date.parse(second.peakUtc ?? '') || Number.MAX_SAFE_INTEGER),
    )
  // Format comets data into structured format, filtering out invalid entries and sorting by magnitude
  const comets = (raw.comets ?? [])
    .map((comet) => ({
      name: comet.fullname || comet.name || '',
      magnitude: Number(comet.current_mag),
      perihelionDate: comet.perihelion_date,
      isObserved: comet.is_observed,
    }))
    .filter((comet): comet is FormattedComet =>
      Boolean(comet.name) &&
      Number.isFinite(comet.magnitude) &&
      comet.magnitude <= 10,
    )
    .sort((first, second) => first.magnitude - second.magnitude)
  // Set text verdict
  const verdict = typeof raw.verdict === 'string'
    ? raw.verdict
    : raw.verdict?.headline ?? null

  return {
    location: raw.location,
    showers: sortedActive,
    comets,
    peakHr: raw.peakHr ?? null,
    verdict,
  }
}
