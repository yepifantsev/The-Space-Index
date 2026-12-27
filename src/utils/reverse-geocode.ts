export interface BigDataCloudResponse {
  city?: string
  locality?: string
  principalSubdivision?: string
  principalSubdivisionCode?: string
}

const geocodeCache = new Map<string, string>()

export function clearGeocodeCache(): void {
  geocodeCache.clear()
}

export function gridCacheKey(lat: number, lon: number): string {
  return `${(Math.round(lat * 10) / 10).toFixed(1)},${(Math.round(lon * 10) / 10).toFixed(1)}`
}

export async function reverseGeocodeLabel(
  lat: number,
  lon: number,
  signal?: AbortSignal,
): Promise<string | null> {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null

  const key = gridCacheKey(lat, lon)
  const cached = geocodeCache.get(key)
  if (cached) return cached

  const url = new URL('/data/reverse-geocode-client', 'https://api.bigdatacloud.net')
  url.searchParams.set('latitude', String(lat))
  url.searchParams.set('longitude', String(lon))
  url.searchParams.set('localityLanguage', 'en')

  try {
    const res = await fetch(url.toString(), { signal })
    if (!res.ok) return null

    const data: unknown = await res.json()
    if (!data || typeof data !== 'object') return null

    const record = data as BigDataCloudResponse
    const place = (typeof record.city === 'string' && record.city.trim())
      || (typeof record.locality === 'string' && record.locality.trim())
      || ''
    const subCode = typeof record.principalSubdivisionCode === 'string'
      ? record.principalSubdivisionCode.trim()
      : ''
    const state = subCode.startsWith('US-')
      ? subCode.slice(3)
      : (typeof record.principalSubdivision === 'string' ? record.principalSubdivision.trim() : '')

    const label = place && state ? `${place}, ${state}` : place || state || null
    if (label) geocodeCache.set(key, label)
    return label
  } catch {
    return null
  }
}
