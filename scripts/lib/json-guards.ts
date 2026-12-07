import {
  hasOptionalProperty,
  isArrayOf,
  isFiniteNumber as isNumber,
  isNullableArrayOf,
  isRecord,
  isString,
} from '../../src/utils/type-guards.ts'

export type JsonGuard<T> = (value: unknown) => value is T

export { hasOptionalProperty, isArrayOf, isNumber, isNullableArrayOf, isRecord, isString }

export function isStringOrNumber(value: unknown): value is string | number {
  return isString(value) || isNumber(value)
}

export function isStringOrNull(value: unknown): value is string | null {
  return value === null || isString(value)
}

export function isNumberOrNull(value: unknown): value is number | null {
  return value === null || isNumber(value)
}

