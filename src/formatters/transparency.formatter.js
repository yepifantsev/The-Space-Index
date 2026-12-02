export const title = 'Atmospheric Transparency'
export const seeingAttribution = { label: '7Timer!', url: 'https://www.7timer.info/' }
export const attribution = [
  seeingAttribution,
  { label: 'Open-Meteo / CAMS', url: 'https://open-meteo.com/en/docs/air-quality-api' },
]
export const seeingTitle = 'Astronomical Seeing'
export const seeingTooltipLabel = 'Seeing'

export function transparencyTooltipRows(hour) {
  const reading = (value, unit = '', decimals = 2) =>
    Number.isFinite(value) ? `${value.toFixed(decimals)}${unit}` : 'No data'
  return [
    { label: 'Transparency', value: reading(hour.extinction, ' mag / air mass') },
    { label: 'AOD (550 nm)', value: reading(hour.aerosolOpticalDepth) },
    { label: 'Dust', value: reading(hour.dust, ' μg/m³', 0) },
    { label: 'Smoke/PM2.5', value: reading(hour.pm25, ' μg/m³', 0) },
  ]
}

export function transparencyNumeric(rating) {
  const values = [0.25, 0.35, 0.45, 0.55, 0.65, 0.775, 0.925, 1.1]
  return values[rating - 1]
}

function aerosolValue(value) {
  return Number.isFinite(value) && value >= 0 ? value : null
}

export function formatTransparencyForecast(forecast, hourly = {}) {
  const hourMs = 3600000
  const samples = forecast
    .map((row) => ({ ...row, timestamp: Date.parse(row.time), baseExtinction: transparencyNumeric(row.rating) }))
    .filter((row) => Number.isFinite(row.timestamp) && Number.isFinite(row.baseExtinction))
    .sort((a, b) => a.timestamp - b.timestamp)
  if (!samples.length) return []

  // Open-Meteo is requested in UTC; its ISO timestamps omit the zone suffix.
  const aerosols = new Map((hourly.time ?? []).map((time, index) => [
    typeof time === 'string' ? Date.parse(time.endsWith('Z') ? time : `${time}Z`) : NaN,
    {
      aerosolOpticalDepth: aerosolValue(hourly.aerosol_optical_depth?.[index]),
      dust: aerosolValue(hourly.dust?.[index]),
      pm25: aerosolValue(hourly.pm2_5?.[index]),
    },
  ]))
  const hours = []
  let index = 0
  for (let time = samples[0].timestamp; time <= samples.at(-1).timestamp; time += hourMs) {
    while (index + 1 < samples.length && samples[index + 1].timestamp <= time) index += 1
    const before = samples[index]
    const after = samples[index + 1] ?? before
    const fraction = after.timestamp === before.timestamp ? 0 : (time - before.timestamp) / (after.timestamp - before.timestamp)
    const baseExtinction = before.baseExtinction + (after.baseExtinction - before.baseExtinction) * fraction
    const aerosol = aerosols.get(time) ?? { aerosolOpticalDepth: null, dust: null, pm25: null }
    const excessAodPenalty = aerosol.aerosolOpticalDepth == null
      ? 0
      : Math.max(0, (aerosol.aerosolOpticalDepth - 0.12) * 1.086)
    hours.push({
      time: new Date(time).toISOString(),
      ...(time === before.timestamp ? { rating: before.rating } : {}),
      baseExtinction,
      ...aerosol,
      extinction: baseExtinction + excessAodPenalty,
    })
  }
  return hours
}

function formatSevenTimerForecast(raw, ratingField, now) {
  const at = now instanceof Date ? now : now?.now instanceof Date ? now.now : new Date()
  const init = String(raw?.init ?? '')
  const initIso = init.length === 10
    ? `${init.slice(0, 4)}-${init.slice(4, 6)}-${init.slice(6, 8)}T${init.slice(8, 10)}:00:00Z`
    : null
  const initMs = initIso ? Date.parse(initIso) : null
  return (raw?.dataseries ?? []).map((row) => ({
    time: Number.isFinite(initMs)
      ? new Date(initMs + Number(row.timepoint) * 3600000).toISOString()
      : null,
    rating: Number(row[ratingField]),
  })).filter((row) =>
    row.time &&
    Date.parse(row.time) >= at.getTime() - 24 * 3600000,
  )
}

export function formatRaw(raw, now = new Date()) {
  const forecast = formatTransparencyForecast(
    formatSevenTimerForecast(raw, 'transparency', now),
    raw?.airQuality?.hourly,
  )
  const seeingForecast = formatSevenTimerForecast(raw, 'seeing', now)
  return { location: raw?.location ?? null, forecast, seeingForecast }
}

export function formatSeeingRaw(raw, now = new Date()) {
  const forecast = formatSevenTimerForecast(raw, 'seeing', now)
  return { location: raw?.location ?? null, forecast }
}
