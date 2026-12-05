import './style.css'
import 'github-markdown-css'
import { createApp } from 'vue'
import { h } from './h'
import { getVuePanel } from './components/panels/index'
import type { PanelSource } from './components/panels/MetricPanel.vue'
import {
  title as moonTitle,
  attribution as moonAttribution,
  formatMoonLive,
} from './formatters/moon-live.formatter'
import * as spaceWeatherSource from './formatters/space-weather.formatter'
import * as nightForecastSource from './formatters/night-forecast.formatter'
import * as transparencySource from './formatters/transparency.formatter'
import * as dewPointSource from './formatters/dew-point.formatter'
import * as windSource from './formatters/wind.formatter'
import * as upperAirWindSource from './formatters/upper-air-wind.formatter'
import * as launchesSource from './formatters/launches.formatter'
import * as visiblePlanetsSource from './formatters/visible-planets.formatter'
import * as celestialEventsSource from './formatters/celestial-events.formatter'
import * as neoSource from './formatters/neo.formatter'
import * as newsSource from './formatters/news.formatter'
import * as satellitesSource from './formatters/satellites.formatter'

interface SharedSourceFormatter {
  title?: string
  attribution?: PanelSource['attribution']
  formatRaw?: (raw: any) => unknown
}

// Data JSON files are produced by `npm run fetch` and bundled at build time,
// so visitors never make requests to third-party APIs.
const modules = import.meta.glob<PanelSource>('../data/*.json', { eager: true, import: 'default' })

// Switching to tiny 2-entry map to avoid bundling all 13 raw files!
const rawModules = import.meta.glob<unknown>(
  ['../data/raw/transparency.json', '../data/raw/upper-air-wind.json'],
  { eager: true, import: 'default' },
)
const rawBySource: Record<string, unknown> = {
  transparency: rawModules['../data/raw/transparency.json'],
  'upper-air-wind': rawModules['../data/raw/upper-air-wind.json'],
}

const order = [
  'night-forecast',
  'transparency',
  'astronomical-seeing',
  'wind',
  'upper-air-wind',
  'vector-wind-shear',
  'dew-point',
  'space-weather',
  'moon-live',
  'jupiter',
  'saturn',
  'visible-planets',
  'celestial-events',
  'neo',
  'launches',
  'satellites',
  'news',
]

const rank = (name: string): number => (order.includes(name) ? order.indexOf(name) : order.length)

const sources: PanelSource[] = Object.values(modules)
  .map((item) => ({ ...item }))
  .sort((a, b) => rank(a.name) - rank(b.name) || String(a.name).localeCompare(String(b.name)))

const sharedSources: Record<string, SharedSourceFormatter> = {
  'moon-live': {
    title: moonTitle,
    attribution: moonAttribution,
    formatRaw: formatMoonLive,
  },
  'space-weather': spaceWeatherSource,
  'night-forecast': nightForecastSource,
  transparency: transparencySource,
  'dew-point': dewPointSource,
  wind: windSource,
  'upper-air-wind': upperAirWindSource,
  launches: launchesSource,
  'visible-planets': visiblePlanetsSource,
  'celestial-events': celestialEventsSource,
  neo: neoSource,
  news: newsSource,
  satellites: {
    title: satellitesSource.title,
    attribution: satellitesSource.attribution,
  },
}

for (const [name, shared] of Object.entries(sharedSources)) {
  const raw = rawBySource[name]
  const source = sources.find((candidate) => candidate.name === name)
  if (!source) continue
  if (shared.title) source.title = shared.title
  if (shared.attribution) source.attribution = shared.attribution
  if (raw && shared.formatRaw) {
    source.data = shared.formatRaw(raw)
  }
}

const transparencyIndex = sources.findIndex((candidate) => candidate.name === 'transparency')
if (transparencyIndex >= 0) {
  const transparencySourceData = sources[transparencyIndex] as PanelSource<
    Partial<transparencySource.FormattedTransparencyData>
  >
  const transparencyRaw = rawBySource.transparency as
    | transparencySource.SevenTimerRawPayload
    | undefined
  const derivedSeeingData = transparencySourceData.data?.seeingForecast
    ? {
        location: transparencySourceData.data.location ?? null,
        forecast: transparencySourceData.data.seeingForecast,
      }
    : transparencyRaw
      ? transparencySource.formatSeeingRaw(transparencyRaw)
      : null
  const astronomicalSeeingSource: PanelSource = {
    ...transparencySourceData,
    name: 'astronomical-seeing',
    title: transparencySource.seeingTitle,
    attribution: transparencySource.seeingAttribution,
    data: derivedSeeingData,
  }
  sources.splice(transparencyIndex + 1, 0, astronomicalSeeingSource)
}

const upperAirIndex = sources.findIndex((candidate) => candidate.name === 'upper-air-wind')
if (upperAirIndex >= 0) {
  const upperAirSourceData = sources[upperAirIndex] as PanelSource<
    Partial<upperAirWindSource.FormattedUpperAirWindData>
  >
  const upperAirRaw = rawBySource['upper-air-wind'] as
    | upperAirWindSource.UpperAirWindRawPayload
    | undefined
  const derivedShearData = upperAirSourceData.data?.shearForecast
    ? {
        location: upperAirSourceData.data.location ?? null,
        forecast: upperAirSourceData.data.shearForecast,
      }
    : upperAirRaw
      ? upperAirWindSource.formatVectorShearRaw(upperAirRaw)
      : null
  const vectorWindShearSource: PanelSource = {
    ...upperAirSourceData,
    name: 'vector-wind-shear',
    title: upperAirWindSource.vectorShearTitle,
    data: derivedShearData,
  }
  sources.splice(upperAirIndex + 1, 0, vectorWindShearSource)
}

const app = document.querySelector('#app')
if (app) {
  if (sources.length === 0) {
    app.append(h('p', { class: 'muted' }, 'No data yet. Run `npm run fetch` to pull data, then reload.'))
  } else {
    for (const source of sources) {
      const VuePanel = getVuePanel(source.name)
      const mountPoint = document.createElement('div')
      mountPoint.className = 'vue-panel-mount'
      app.append(mountPoint)
      createApp(VuePanel, { source }).mount(mountPoint)
    }
  }
}

const buildTimeEl = document.querySelector('#build-time')
if (buildTimeEl) {
  buildTimeEl.textContent = `${new Date(__BUILD_TIME__).toLocaleString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  })}`
}

const buildVersion = document.querySelector<HTMLAnchorElement>('#build-version')
if (buildVersion) {
  const version = `v${__APP_VERSION__}`
  buildVersion.textContent = version
  const changelogAnchor = __APP_VERSION__.replaceAll('.', '')
  buildVersion.href = `https://github.com/yepifantsev/The-Space-Index/blob/${version}/CHANGELOG.md#${changelogAnchor}`
}

const locationTime = document.querySelector('#site-location-time')

function formatLocationDateTime(date: Date): string {
  const month = new Intl.DateTimeFormat('en-US', {
    timeZone: __SITE_TIME_ZONE__,
    month: 'short',
  }).format(date)
  const day = new Intl.DateTimeFormat('en-US', {
    timeZone: __SITE_TIME_ZONE__,
    day: 'numeric',
  }).format(date)
  return `${month} ${day}`
}

function updateLocationTime(): void {
  if (!locationTime) return
  locationTime.textContent = `${__SITE_LOCATION_NAME__} · ${formatLocationDateTime(new Date())}`
}

updateLocationTime()
window.setInterval(updateLocationTime, 30 * 1000)

document.addEventListener('click', (e: MouseEvent) => {
  const target = e.target instanceof Element ? e.target : null
  const el = target?.closest<HTMLAnchorElement>('.reveal-email')

  if (el && el.dataset.contact) {
    e.preventDefault()

    const email = atob(el.dataset.contact)
    el.href = `mailto:${email}`
    el.textContent = email

    delete el.dataset.contact
  }
})
