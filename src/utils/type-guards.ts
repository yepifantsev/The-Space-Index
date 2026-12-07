export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function isString(value: unknown): value is string {
  return typeof value === 'string'
}

export function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

export function isBoolean(value: unknown): value is boolean {
  return typeof value === 'boolean'
}

export function isArrayOf<T>(
  value: unknown,
  guard: (item: unknown) => item is T,
): value is T[] {
  return Array.isArray(value) && value.every(guard)
}

export function isNullableArrayOf<T>(
  value: unknown,
  guard: (item: unknown) => item is T,
): value is Array<T | null> {
  return Array.isArray(value) && value.every((item: unknown) => item === null || guard(item))
}

export function hasOptionalProperty(
  record: Record<string, unknown>,
  key: string,
  guard: (value: unknown) => boolean,
): boolean {
  return !(key in record) || guard(record[key])
}
