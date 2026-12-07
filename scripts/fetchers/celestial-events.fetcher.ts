import { fetchJson } from '../lib/http.ts'
import {
  hasOptionalProperty,
  isArrayOf,
  isNumber,
  isRecord,
  isString,
  isStringOrNumber,
} from '../lib/json-guards.ts'
import { configuredLocation } from '../lib/location.ts'
import type { FetchContext, FetcherSource } from '../lib/fetcher.types.ts'
import { toUtcDateString } from '../lib/time.ts'
import {
  title,
  attribution,
  formatRaw,
  type CelestialEventsRawPayload,
  type FormattedCelestialEventsData,
  type MeteorShowerItem,
  type RawCometItem,
} from '../../src/formatters/celestial-events.formatter.ts'

interface RawMeteorShowerSummary {
  name: string
  code: string
  zhr: number | string
  url?: string
}

interface MeteorTonightResponse {
  shower?: RawMeteorShowerSummary | null
  alsoActive?: Array<RawMeteorShowerSummary | null>
  peakHr?: unknown
  verdict?: string | { headline?: string | null } | null
}

interface MeteorShowerDetailResponse {
  peak?: {
    utc?: string | null
  } | null
}

interface CobsCometListResponse {
  objects?: RawCometItem[]
}

function isRawMeteorShowerSummary(value: unknown): value is RawMeteorShowerSummary {
  return isRecord(value) &&
    isString(value.name) &&
    isString(value.code) &&
    isStringOrNumber(value.zhr) &&
    hasOptionalProperty(value, 'url', isString)
}

function isNullableMeteorShowerSummary(
  value: unknown,
): value is RawMeteorShowerSummary | null {
  return value === null || isRawMeteorShowerSummary(value)
}

function isMeteorTonightResponse(value: unknown): value is MeteorTonightResponse {
  return isRecord(value) &&
    hasOptionalProperty(value, 'shower', isNullableMeteorShowerSummary) &&
    hasOptionalProperty(value, 'alsoActive', (showers) => isArrayOf(showers, isNullableMeteorShowerSummary)) &&
    hasOptionalProperty(value, 'verdict', (verdict) =>
      verdict === null ||
      isString(verdict) ||
      (isRecord(verdict) && hasOptionalProperty(verdict, 'headline', (headline) => headline === null || isString(headline))),
    )
}

function isMeteorShowerDetailResponse(value: unknown): value is MeteorShowerDetailResponse {
  if (!isRecord(value)) return false
  return hasOptionalProperty(value, 'peak', (peak) =>
    peak === null || (isRecord(peak) && hasOptionalProperty(peak, 'utc', (utc) => utc === null || isString(utc))),
  )
}

function isRawCometItem(value: unknown): value is RawCometItem {
  return isRecord(value) &&
    hasOptionalProperty(value, 'fullname', isString) &&
    hasOptionalProperty(value, 'name', isString) &&
    hasOptionalProperty(value, 'current_mag', (magnitude) =>
      magnitude === null || isNumber(magnitude) || isString(magnitude),
    ) &&
    hasOptionalProperty(value, 'perihelion_date', isString) &&
    hasOptionalProperty(value, 'is_observed', (observed) => typeof observed === 'boolean')
}

function isCobsCometListResponse(value: unknown): value is CobsCometListResponse {
  return isRecord(value) &&
    hasOptionalProperty(value, 'objects', (objects) => isArrayOf(objects, isRawCometItem))
}

async function fetchRaw({ now = new Date() }: FetchContext = {}): Promise<CelestialEventsRawPayload> {
  const { lat, lon } = configuredLocation()
  const meteorUrl =
      'https://meteorshowercal.com/api/v1/tonight' +
      `?lat=${lat}&lon=${lon}`
    const cometUrl =
      'https://cobs.si/api/comet_list.api' +
      '?type=C&alt-des=true&cur-mag=10&page=1'

  const [meteor, cometData] = await Promise.all([
    fetchJson(meteorUrl, isMeteorTonightResponse),
    fetchJson(cometUrl, isCobsCometListResponse),
  ])

  const activeShowerData = [meteor.shower, ...(meteor.alsoActive ?? [])].filter(
    (shower): shower is RawMeteorShowerSummary => Boolean(shower),
  )

  const active = await Promise.all(
    activeShowerData.map(async (shower): Promise<MeteorShowerItem | null> => {
      const zhr = Number(shower.zhr)
      if (!Number.isFinite(zhr)) return null
      const detail = await fetchJson(
          `https://meteorshowercal.com/api/v1/shower/${encodeURIComponent(shower.code)}` +
            `?lat=${lat}&lon=${lon}&date=${toUtcDateString(now)}`,
          isMeteorShowerDetailResponse,
      )
      return {
        name: shower.name,
        code: shower.code,
        zhr,
        peakUtc: detail.peak?.utc ?? undefined,
        url: shower.url,
      }
    }),
  )

  return {
    location: { lat, lon },
    active: active.filter((item): item is MeteorShowerItem => Boolean(item)),
    comets: cometData.objects ?? [],
    peakHr: meteor.peakHr ?? null,
    verdict: meteor.verdict ?? null,
  }
}

const celestialEvents: FetcherSource<CelestialEventsRawPayload, FormattedCelestialEventsData> = {
  name: 'celestial-events',
  title,
  attribution,
  fetchRaw,
  formatRaw,
  async fetch({ now = new Date() }: FetchContext = {}) {
    return formatRaw(await fetchRaw({ now }))
  },
}

export default celestialEvents
