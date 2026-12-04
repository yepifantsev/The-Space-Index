import type { AttributionLink } from './transparency.formatter'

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

export const title = 'Planetary K Index'
export const attribution: AttributionLink = {
  label: 'NOAA SWPC',
  url: 'https://noaa.gov',
}

export function toUtcIso(value: unknown): string | null {
  if (typeof value !== 'string' || !value) return null
  const normalized = value.trim().replace(' ', 'T')
  return /(Z|[+-]\d{2}:?\d{2})$/i.test(normalized) ? normalized : `${normalized}Z`
}

export function formatRaw(raw: unknown): FormattedSpaceWeatherData {
  let rows: RawKpRecord[] = []
  if (Array.isArray(raw) && Array.isArray(raw[0])) {
    const [header, ...rest] = raw as [string[], ...unknown[][]]
    rows = rest.map((row) =>
      Object.fromEntries(header.map((key, index) => [key, row[index]])) as RawKpRecord,
    )
  } else if (Array.isArray(raw)) {
    rows = raw as RawKpRecord[]
  }
  const kp = rows
    .map((row) => ({
      time: toUtcIso(row.time_tag),
      kp: Number(row.Kp ?? row.kp ?? row.kp_index),
    }))
    .filter((row): row is KpPoint => typeof row.time === 'string' && Number.isFinite(row.kp))
  return { latest: kp.at(-1) ?? null, kp: kp.slice(-24) }
}
