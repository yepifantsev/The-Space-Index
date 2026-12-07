/**
 * Normalize a UTC timestamp without an offset (e.g. "2026-01-01 00:00:00" or
 * "2026-01-01T00:00") to ISO 8601 with a trailing "Z". Values that already
 * carry an offset are returned unchanged.
 */
export {
  normalizeUtcIso as toUtcIso,
  resolveClockInput,
} from '../../src/utils/format-helpers.ts'
export type { ClockInput } from '../../src/utils/format-helpers.ts'

export function toUtcDateString(date: Date): string {
  return date.toISOString().slice(0, 10)
}
