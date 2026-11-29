export const title = 'NEO Close Approaches'
export const attribution = [
  { label: 'JPL CNEOS', url: 'https://cneos.jpl.nasa.gov/ca/' },
  { label: 'JPL Sentry', url: 'https://ssd-api.jpl.nasa.gov/sentry.api' },
]

export const AU_TO_LD = 389.1704
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function parseCneosDate(value) {
  const match = /^(\d{4})-([A-Z][a-z]{2})-(\d{2}) (\d{2}:\d{2})$/.exec(value)
  if (!match) return Number.POSITIVE_INFINITY
  const monthIndex = MONTHS.indexOf(match[2])
  if (monthIndex < 0) return Number.POSITIVE_INFINITY
  return Date.UTC(Number(match[1]), monthIndex, Number(match[3]), Number(match[4].slice(0, 2)), Number(match[4].slice(3, 5)))
}

function estimateDiameterKm(absoluteMagnitude) {
  if (!Number.isFinite(absoluteMagnitude)) return null
  return 1329 / Math.sqrt(0.14) * Math.pow(10, -absoluteMagnitude / 5)
}

export function estimateDiameterMeters(h) {
  const magnitude = Number(h)
  if (h === null || h === undefined || !Number.isFinite(magnitude)) return null
  return 3552000 * Math.pow(10, -0.2 * magnitude)
}

export function classifyNEO(distAu, h, torinoMax = 0, palermoMax = null) {
  const ld = Number(distAu) * AU_TO_LD
  const meters = estimateDiameterMeters(h) ?? 0
  const palermo = palermoMax == null || palermoMax === ''
    ? Number.NaN
    : Number(palermoMax)

  if (
    (Number(torinoMax) || 0) >= 1 ||
    (Number.isFinite(palermo) && palermo >= -2.0)
  ) {
    return 'critical'
  }

  if (
    (meters >= 5 && ld < 1.0) ||
    (meters >= 30 && ld <= 5.0) ||
    (meters >= 140 && ld <= 19.5)
  ) {
    return 'closer'
  }

  if (
    ld < 1.0 ||
    (meters >= 10 && ld <= 5.0) ||
    (meters >= 50 && ld <= 10.0)
  ) {
    return 'close'
  }

  return 'general'
}

function sentryNameKey(name) {
  if (typeof name !== 'string') return null
  const normalized = name.trim().replace(/^\((.*)\)$/, '$1').toLowerCase()
  if (!normalized) return null
  const numberedMatch = /^(\d{6,})\s+/.exec(normalized)
  if (numberedMatch) return numberedMatch[1]
  return normalized
}

export function isImpactWatch(torinoMax, palermoMax) {
  const palermo = palermoMax == null || palermoMax === ''
    ? Number.NaN
    : Number(palermoMax)
  return (Number(torinoMax) || 0) >= 1 ||
    (Number.isFinite(palermo) && palermo >= -2)
}

export function formatRaw(raw) {
  const cad = raw?.cad ?? raw ?? {}
  const sentry = raw?.sentry ?? {}
  const fields = cad.fields ?? []
  const index = Object.fromEntries(fields.map((field, i) => [field, i]))

  const sentryFields = sentry.fields ?? []
  const sentryIndex = Object.fromEntries(sentryFields.map((field, i) => [field, i]))
  const sentryByName = new Map()
  for (const row of sentry.data ?? []) {
    const name = Array.isArray(row) ? row[sentryIndex.des] : row.des
    if (name == null) continue
    const key = sentryNameKey(String(name))
    if (!key) continue
    const torinoMax = Array.isArray(row) ? row[sentryIndex.ts_max] : row.ts_max
    const palermoMax = Array.isArray(row) ? row[sentryIndex.ps_max] : row.ps_max
    sentryByName.set(key, {
      torinoMax: Number(torinoMax) || 0,
      palermoMax: Number(palermoMax),
    })
  }

  const approaches = (cad.data ?? []).map((row) => {
    const distanceAu = Number(row[index.dist])
    const absoluteMagnitude = Number(row[index.h])
    const name = row[index.des]
    const sentryInfo = sentryByName.get(sentryNameKey(name))
    return {
      name,
      sbdbUrl: `https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=${encodeURIComponent(name)}`,
      date: row[index.cd],
      missDistanceLd: distanceAu * AU_TO_LD,
      relativeVelocityKph: Number(row[index.v_rel]) * 3600,
      absoluteMagnitude,
      estimatedDiameterKm: estimateDiameterKm(absoluteMagnitude),
      torinoMax: sentryInfo?.torinoMax ?? 0,
      palermoMax: Number.isFinite(sentryInfo?.palermoMax) ? sentryInfo.palermoMax : null,
      impactWatch: isImpactWatch(sentryInfo?.torinoMax, sentryInfo?.palermoMax),
      classification: classifyNEO(
        distanceAu,
        absoluteMagnitude,
        sentryInfo?.torinoMax ?? 0,
        sentryInfo?.palermoMax,
      ),
    }
  }).filter((object) =>
    Number.isFinite(object.missDistanceLd) &&
    Number.isFinite(object.relativeVelocityKph),
  ).sort((first, second) => parseCneosDate(first.date) - parseCneosDate(second.date))
  return { approaches }
}
