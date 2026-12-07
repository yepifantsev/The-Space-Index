import type { AttributionLink } from '../types/attribution'

/* NEO data structures and orbit formatters */

export type NeoClassification = 'critical' | 'closer' | 'close' | 'general'

export interface NeoApproachItem {
  name: string
  sbdbUrl: string
  date: string
  missDistanceLd: number
  relativeVelocityKph: number
  absoluteMagnitude: number
  estimatedDiameterKm: number | null
  torinoMax: number
  palermoMax: number | null
  impactWatch: boolean
  classification: NeoClassification
}

export interface FormattedNeoData {
  approaches: NeoApproachItem[]
}

export interface NeoRawPayload {
  cad?: {
    fields?: string[]
    data?: Array<Array<string | number | null>>
  }
  sentry?: {
    fields?: string[]
    data?: Array<Array<string | number | null> | Record<string, string | number | null>>
  }
  fields?: string[]
  data?: Array<Array<string | number | null>>
}

type NeoApiValue = string | number | null
type NeoFieldIndexes = Record<string, number>

export const title = 'NEO Close Approaches'
export const attribution: AttributionLink[] = [
  { label: 'JPL CNEOS', url: 'https://cneos.jpl.nasa.gov/ca/' },
  { label: 'JPL Sentry', url: 'https://ssd-api.jpl.nasa.gov/sentry.api' },
]

export const AU_TO_LD = 389.1704
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function parseCneosDate(value: string): number {
  const match = /^(\d{4})-([A-Z][a-z]{2})-(\d{2}) (\d{2}:\d{2})$/.exec(value)
  if (!match) return Number.POSITIVE_INFINITY
  const [, year, month, day, time] = match
  if (!year || !month || !day || !time) return Number.POSITIVE_INFINITY
  const monthIndex = MONTHS.indexOf(month)
  if (monthIndex < 0) return Number.POSITIVE_INFINITY
  return Date.UTC(
    Number(year),
    monthIndex,
    Number(day),
    Number(time.slice(0, 2)),
    Number(time.slice(3, 5)),
  )
}

function estimateDiameterKm(absoluteMagnitude: number): number | null {
  if (!Number.isFinite(absoluteMagnitude)) return null
  return (1329 / Math.sqrt(0.14)) * Math.pow(10, -absoluteMagnitude / 5)
}

export function estimateDiameterMeters(h: number | string | null | undefined): number | null {
  const magnitude = Number(h)
  if (h === null || h === undefined || !Number.isFinite(magnitude)) return null
  return 3552000 * Math.pow(10, -0.2 * magnitude)
}

// Classify NEO based on distance, size, and Torino/Palermo scales
export function classifyNEO(
  distAu: number | string,
  h: number | string | null | undefined,
  torinoMax: number | string | null | undefined = 0,
  palermoMax: number | string | null | undefined = null,
): NeoClassification {
  const ld = Number(distAu) * AU_TO_LD
  const meters = estimateDiameterMeters(h) ?? 0
  const palermo = palermoMax == null || palermoMax === '' ? Number.NaN : Number(palermoMax)

  // being on Palermo or Torino automatically bumps it to critical
  if ((Number(torinoMax) || 0) >= 1 || (Number.isFinite(palermo) && palermo >= -2.0)) {
    return 'critical'
  }

  // either larger or closer
  if (
    (meters >= 5 && ld < 1.0) ||
    (meters >= 30 && ld <= 5.0) ||
    (meters >= 140 && ld <= 19.5)
  ) {
    return 'closer'
  }

  // either large or close
  if (
    ld < 1.0 ||
    (meters >= 10 && ld <= 5.0) ||
    (meters >= 50 && ld <= 10.0)
  ) {
    return 'close'
  }

  return 'general'
}

// Match objects name between 2 endpoints
function sentryNameKey(name: unknown): string | null {
  if (typeof name !== 'string') return null
  const normalized = name.trim().replace(/^\((.*)\)$/, '$1').toLowerCase()
  if (!normalized) return null
  const numberedMatch = /^(\d{6,})\s+/.exec(normalized)
  if (numberedMatch) return numberedMatch[1] ?? normalized
  return normalized
}

function getIndexedValue(
  row: Array<NeoApiValue>,
  indexes: NeoFieldIndexes,
  field: string,
): NeoApiValue | undefined {
  const columnIndex = indexes[field]
  return columnIndex === undefined ? undefined : row[columnIndex]
}

function getSentryValue(
  row: Array<NeoApiValue> | Record<string, NeoApiValue>,
  indexes: NeoFieldIndexes,
  field: string,
): NeoApiValue | undefined {
  return Array.isArray(row)
    ? getIndexedValue(row, indexes, field)
    : row[field]
}

// Check Torino and Palermo scales for being on impact watch
export function isImpactWatch(
  torinoMax: number | string | null | undefined,
  palermoMax: number | string | null | undefined,
): boolean {
  const palermo = palermoMax == null || palermoMax === '' ? Number.NaN : Number(palermoMax)
  return (Number(torinoMax) || 0) >= 1 || (Number.isFinite(palermo) && palermo >= -2)
}

export function formatRaw(raw: NeoRawPayload | null | undefined): FormattedNeoData {
  const cad = raw?.cad ?? raw ?? {}
  const sentry = raw?.sentry ?? {}
  const fields = cad.fields ?? []
  const index: NeoFieldIndexes = Object.fromEntries(fields.map((field, i) => [field, i]))

  const sentryFields = sentry.fields ?? []
  const sentryIndex: NeoFieldIndexes = Object.fromEntries(sentryFields.map((field, i) => [field, i]))
  const sentryByName = new Map<string, { torinoMax: number; palermoMax: number }>()
  for (const row of sentry.data ?? []) {
    const name = getSentryValue(row, sentryIndex, 'des')
    if (name == null) continue
    const key = sentryNameKey(String(name))
    if (!key) continue
    const torinoMax = getSentryValue(row, sentryIndex, 'ts_max')
    const palermoMax = getSentryValue(row, sentryIndex, 'ps_max')
    sentryByName.set(key, {
      torinoMax: Number(torinoMax) || 0,
      palermoMax: Number(palermoMax),
    })
  }

  const approaches = (cad.data ?? [])
    .map((row): NeoApproachItem => {
      const distanceAu = Number(getIndexedValue(row, index, 'dist'))
      const absoluteMagnitude = Number(getIndexedValue(row, index, 'h'))
      const name = String(getIndexedValue(row, index, 'des') ?? '')
      const key = sentryNameKey(name)
      const sentryInfo = key ? sentryByName.get(key) : undefined
      const palermoMax =
        sentryInfo && Number.isFinite(sentryInfo.palermoMax) ? sentryInfo.palermoMax : null
      return {
        name,
        sbdbUrl: `https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=${encodeURIComponent(name)}`,
        date: String(getIndexedValue(row, index, 'cd') ?? ''),
        missDistanceLd: distanceAu * AU_TO_LD,
        relativeVelocityKph: Number(getIndexedValue(row, index, 'v_rel')) * 3600,
        absoluteMagnitude,
        estimatedDiameterKm: estimateDiameterKm(absoluteMagnitude),
        torinoMax: sentryInfo?.torinoMax ?? 0,
        palermoMax,
        impactWatch: isImpactWatch(sentryInfo?.torinoMax, sentryInfo?.palermoMax),
        classification: classifyNEO(
          distanceAu,
          absoluteMagnitude,
          sentryInfo?.torinoMax ?? 0,
          sentryInfo?.palermoMax,
        ),
      }
    })
    .filter(
      (object) =>
        Number.isFinite(object.missDistanceLd) &&
        Number.isFinite(object.relativeVelocityKph),
    )
    .sort((first, second) => parseCneosDate(first.date) - parseCneosDate(second.date))
  return { approaches }
}
