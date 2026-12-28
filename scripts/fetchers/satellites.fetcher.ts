import { fetchJson, fetchText } from '../lib/http.ts'
import { hasOptionalProperty, isArrayOf, isRecord, isString } from '../lib/json-guards.ts'
import { configuredLocation } from '../lib/location.ts'
import { buildOpenMeteoForecastUrl } from '../../src/utils/telemetry-urls.ts'
import type { FetchContext, FetcherSource } from '../lib/fetcher.types.ts'
import {
  formatRaw as formatSatelliteRaw,
  title,
  attribution,
  type SatelliteObserverLocation,
  type SatelliteSunDaily,
  type SatellitesRawPayload,
  type FormattedSatellitesData,
} from '../../src/formatters/satellites.formatter.ts'

interface OpenMeteoSunResponse {
  daily?: SatelliteSunDaily
}

function isOpenMeteoSunResponse(value: unknown): value is OpenMeteoSunResponse {
  if (!isRecord(value)) return false
  return hasOptionalProperty(value, 'daily', (daily) =>
    isRecord(daily) &&
    hasOptionalProperty(daily, 'sunrise', (items) => isArrayOf(items, isString)) &&
    hasOptionalProperty(daily, 'sunset', (items) => isArrayOf(items, isString)),
  )
}

// CelesTrak general perturbations (GP) elements for the visual-satellite group.
const ENDPOINT = 'https://celestrak.org/NORAD/elements/gp.php?GROUP=visual&FORMAT=TLE'
async function fetchRaw(): Promise<SatellitesRawPayload> {
  const location = configuredLocation()
  const { lat, lon } = location
  const [raw, sunRaw] = await Promise.all([
    fetchText(ENDPOINT),
    fetchJson(
      buildOpenMeteoForecastUrl(location, 'daily=sunrise,sunset&timezone=UTC&forecast_days=7'),
      isOpenMeteoSunResponse,
    ),
  ])
  return {
    location: { lat, lon } satisfies SatelliteObserverLocation,
    tle: raw,
    sun: sunRaw.daily ?? {},
  }
}

const satellites: FetcherSource<SatellitesRawPayload, FormattedSatellitesData> = {
  name: 'satellites',
  title,
  attribution,
  fetchRaw,
  formatRaw: formatSatelliteRaw,
  async fetch({ now = new Date() }: FetchContext = {}) {
    return formatSatelliteRaw(await fetchRaw(), now)
  },
}

export default satellites
