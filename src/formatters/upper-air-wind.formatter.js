export const title = 'Jet Stream Speed'
export const vectorShearTitle = 'Vector Wind Shear'
export const attribution = { label: 'Open-Meteo', url: 'https://open-meteo.com/' }

export const METERS_PER_SECOND_TO_MPH = 2.2369362920544

export function metersPerSecondToMph(value) {
  return Number.isFinite(value) ? value * METERS_PER_SECOND_TO_MPH : null
}

function toUtcIso(value) {
  if (typeof value !== 'string' || !value) return null
  const normalized = value.trim().replace(' ', 'T')
  return /(Z|[+-]\d{2}:?\d{2})$/i.test(normalized) ? normalized : `${normalized}Z`
}

export function calcVectorWindShear(speedUpper, dirUpper, speedLower, dirLower) {
  if (![speedUpper, dirUpper, speedLower, dirLower].every(Number.isFinite)) return null
  const degreesToRadians = Math.PI / 180
  const upperRadians = dirUpper * degreesToRadians
  const lowerRadians = dirLower * degreesToRadians
  const uUpper = -speedUpper * Math.sin(upperRadians)
  const vUpper = -speedUpper * Math.cos(upperRadians)
  const uLower = -speedLower * Math.sin(lowerRadians)
  const vLower = -speedLower * Math.cos(lowerRadians)
  return Math.hypot(uUpper - uLower, vUpper - vLower)
}

export function formatRaw(raw, now = new Date()) {
  const at = now instanceof Date ? now : now?.now instanceof Date ? now.now : new Date()
  const hourly = raw?.hourly ?? {}
  const rows = (hourly.time ?? []).map((time, index) => {
    const speed250 = hourly.wind_speed_250hPa?.[index] ?? null
    const speed300 = hourly.wind_speed_300hPa?.[index] ?? null
    const speed500 = hourly.wind_speed_500hPa?.[index] ?? null
    const dir250 = hourly.wind_direction_250hPa?.[index] ?? null
    const dir500 = hourly.wind_direction_500hPa?.[index] ?? null
    return {
      time: toUtcIso(time),
      jetSpeed: Number.isFinite(speed250) && Number.isFinite(speed300)
        ? Math.max(speed250, speed300)
        : null,
      shear: calcVectorWindShear(speed250, dir250, speed500, dir500),
    }
  }).filter((row) =>
    row.time &&
    Date.parse(row.time) >= at.getTime() - 24 * 3600000,
  )

  return {
    location: raw?.location ?? null,
    forecast: rows.map(({ time, jetSpeed }) => ({
      time,
      speed: metersPerSecondToMph(jetSpeed),
    })),
    shearForecast: rows.map(({ time, shear }) => ({
      time,
      speed: metersPerSecondToMph(shear),
    })),
  }
}

export function formatVectorShearRaw(raw, now = new Date()) {
  const formatted = formatRaw(raw, now)
  return {
    location: formatted.location,
    forecast: formatted.shearForecast,
  }
}
