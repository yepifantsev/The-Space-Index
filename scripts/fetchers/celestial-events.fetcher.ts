import { fetchJson } from '../lib/http.ts'
import { DEFAULT_LOCATION } from '../lib/location.ts'
import type { FetchContext, FetcherSource } from '../lib/fetcher.types.ts'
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

async function fetchRaw({ now = new Date() }: FetchContext = {}): Promise<CelestialEventsRawPayload> {
  const lat = Number(process.env.SITE_LAT || DEFAULT_LOCATION.lat)
  const lon = Number(process.env.SITE_LON || DEFAULT_LOCATION.lon)
  const meteorUrl =
      'https://meteorshowercal.com/api/v1/tonight' +
      `?lat=${lat}&lon=${lon}`
    const cometUrl =
      'https://cobs.si/api/comet_list.api' +
      '?type=C&alt-des=true&cur-mag=10&page=1'

  const [meteor, cometData] = await Promise.all([
    fetchJson<MeteorTonightResponse>(meteorUrl),
    fetchJson<CobsCometListResponse>(cometUrl),
  ])

  const activeShowerData = [meteor.shower, ...(meteor.alsoActive ?? [])].filter(
    (shower): shower is RawMeteorShowerSummary => Boolean(shower),
  )

  const active = await Promise.all(
    activeShowerData.map(async (shower): Promise<MeteorShowerItem | null> => {
      const zhr = Number(shower.zhr)
      if (!Number.isFinite(zhr)) return null
      const detail = await fetchJson<MeteorShowerDetailResponse>(
          `https://meteorshowercal.com/api/v1/shower/${encodeURIComponent(shower.code)}` +
          `?lat=${lat}&lon=${lon}&date=${now.toISOString().slice(0, 10)}`,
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
