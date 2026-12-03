import { fetchJson } from '../lib/http.js'
import { title, attribution, formatRaw } from '../../src/formatters/neo.formatter.ts'

export default {
  name: 'neo',
  title,
  attribution,
  async fetchRaw({ now = new Date() } = {}) {
    const dateStart = now.toISOString().slice(0, 10)
    const dateEnd = new Date(now.getTime() + 30 * 86400000).toISOString().slice(0, 10)
    const cadUrl =
      'https://ssd-api.jpl.nasa.gov/cad.api' +
      `?date-min=${dateStart}&date-max=${dateEnd}` +
      '&dist-max=0.05&limit=100'
    const sentryUrl = 'https://ssd-api.jpl.nasa.gov/sentry.api'
    const [cad, sentry] = await Promise.all([
      fetchJson(cadUrl),
      fetchJson(sentryUrl).catch((error) => {
        console.warn(`NEO Sentry data unavailable: ${error?.message ?? String(error)}`)
        return { fields: [], data: [] }
      }),
    ])
    return { cad, sentry }
  },
  formatRaw,
  async fetch({ now = new Date() } = {}) {
    return formatRaw(await this.fetchRaw({ now }))
  },
}
