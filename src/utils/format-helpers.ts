export type ClockInput = Date | { now?: Date }

export function normalizeUtcIso(value: unknown): string | null {
  if (typeof value !== 'string' || !value) return null
  const normalized = value.trim().replace(' ', 'T')
  return /(Z|[+-]\d{2}:?\d{2})$/i.test(normalized) ? normalized : `${normalized}Z`
}

export function resolveClockInput(input: ClockInput = new Date()): Date {
  return input instanceof Date ? input : input.now instanceof Date ? input.now : new Date()
}

export function roundTo(value: number, decimals: number): number {
  return Number(value.toFixed(decimals))
}

export function formatChartValue(value: number | null | undefined, unit = '', decimals = 2): string {
  return typeof value === 'number' && Number.isFinite(value)
    ? `${value.toFixed(decimals)}${unit}`
    : 'No data'
}
