import { fetchJson } from '../lib/http.js'
import { DEFAULT_LOCATION } from '../lib/location.js'
import { title, attribution, formatRaw } from '../../src/formatters/upper-air-wind.formatter.js'

export default {
  name: 'upper-air-wind',
  title,
  attribution,
  async fetchRaw() {
    const lat = Number(process.env.SITE_LAT || DEFAULT_LOCATION.lat)
    const lon = Number(process.env.SITE_LON || DEFAULT_LOCATION.lon)
    const raw = await fetchJson(
      'https://api.open-meteo.com/v1/forecast' +
      `?latitude=${lat}&longitude=${lon}` +
      '&hourly=wind_speed_250hPa,wind_speed_300hPa,wind_speed_500hPa,wind_direction_250hPa,wind_direction_500hPa' +
      '&wind_speed_unit=ms&timezone=UTC&past_hours=24&forecast_hours=168',
    )
    return { location: { lat, lon }, hourly: raw.hourly ?? {} }
  },
  formatRaw,
  async fetch({ now = new Date() } = {}) {
    return formatRaw(await this.fetchRaw(), now)
  },
}
