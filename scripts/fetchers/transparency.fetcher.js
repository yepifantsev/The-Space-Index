import { fetchJson } from '../lib/http.ts'
import { DEFAULT_LOCATION } from '../lib/location.ts'
import { title, attribution, formatRaw } from '../../src/formatters/transparency.formatter.ts'

export default {
  name: 'transparency',
  title,
  attribution,
  async fetchRaw() {
    const lat = Number(process.env.SITE_LAT || DEFAULT_LOCATION.lat)
    const lon = Number(process.env.SITE_LON || DEFAULT_LOCATION.lon)
    const [data, airQuality] = await Promise.all([
      fetchJson(
        'https://www.7timer.info/bin/api.pl' +
        `?lon=${lon}&lat=${lat}&product=astro&output=json`,
      ),
      fetchJson(
        'https://air-quality-api.open-meteo.com/v1/air-quality' +
        `?latitude=${lat}&longitude=${lon}` +
        '&hourly=aerosol_optical_depth,dust,pm2_5&timezone=UTC&past_days=1&forecast_days=5',
      ),
    ])
    return { ...data, airQuality, location: { lat, lon } }
  },
  formatRaw,
  async fetch({ now = new Date() } = {}) {
    return formatRaw(await this.fetchRaw(), now)
  },
}
