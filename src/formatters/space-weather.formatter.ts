import type { AttributionLink } from '../types/attribution'
import { normalizeUtcIso } from '../utils/format-helpers.ts'
import { isRecord, isString } from '../utils/type-guards.ts'

export { normalizeUtcIso as toUtcIso } from '../utils/format-helpers.ts'

/* Format raw space weather data, for now only Kp index */

export interface KpPoint {
  time: string
  kp: number
}

export interface FormattedSpaceWeatherData {
  latest: KpPoint | null
  kp: KpPoint[]
}

export type SpaceWeatherRawPayload = RawKpRecord[] | [string[], ...unknown[][]]

interface RawKpRecord {
  time_tag?: unknown
  Kp?: unknown
  kp?: unknown
  kp_index?: unknown
}

function isHeaderRows(value: unknown): value is [string[], ...unknown[][]] {
  return Array.isArray(value) &&
    value.length > 0 &&
    Array.isArray(value[0]) &&
    value[0].every(isString) &&
    value.slice(1).every(Array.isArray)
}

export function isSpaceWeatherRawPayload(value: unknown): value is SpaceWeatherRawPayload {
  return isHeaderRows(value) || (Array.isArray(value) && value.every(isRecord))
}

export const title = 'Planetary K Index'
export const attribution: AttributionLink = {
  label: 'NOAA SWPC',
  url: 'https://noaa.gov',
}

export function formatKpValue(kp: number): string {
  if (!Number.isFinite(kp) || kp < 0 || kp > 9) return '-';
  const hundredths = Math.round((kp % 1) * 100);
  if (hundredths === 0) return `${kp}o` // exact value
  if (hundredths === 33) return `${Math.round(kp)}+` // above
  if (hundredths === 67) return `${Math.round(kp)}-` // below
  return '-';
}

export function formatNOAAScale(kp: number): string {
  if (!Number.isFinite(kp) || kp < 0 || kp > 9) return '-';
  if (kp >= 9.0) return 'G5 (Extreme)'
  if (kp >= 7.67) return 'G4 (Severe)'
  if (kp >= 6.67) return 'G3 (Strong)'
  if (kp >= 5.67) return 'G2 (Moderate)'
  if (kp >= 4.67) return 'G1 (Minor)'
  else return 'G0 (No storm)'
}

export function formatRaw(raw: unknown): FormattedSpaceWeatherData {
  if (!isSpaceWeatherRawPayload(raw)) throw new TypeError('Unexpected NOAA planetary K-index payload')

  let rows: RawKpRecord[] = []
  if (isHeaderRows(raw)) {
    const [header, ...rest] = raw
    rows = rest.map((row) => {
      const record: RawKpRecord = {}
      for (let index = 0; index < header.length; index += 1) {
        const key = header[index]
        if (key === undefined) continue
        if (key === 'time_tag') record.time_tag = row[index]
        if (key === 'Kp') record.Kp = row[index]
        if (key === 'kp') record.kp = row[index]
        if (key === 'kp_index') record.kp_index = row[index]
      }
      return record
    })
  } else {
    rows = raw
  }
  const kp = rows
    .map((row) => ({
      time: normalizeUtcIso(row.time_tag),
      kp: Number(row.Kp ?? row.kp ?? row.kp_index),
    }))
    .filter((row): row is KpPoint => typeof row.time === 'string' && Number.isFinite(row.kp))
  return { latest: kp.at(-1) ?? null, kp: kp.slice(-24) }
}
