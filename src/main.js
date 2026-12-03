import './style.css'
import 'github-markdown-css'
import { createApp } from 'vue'
import { h } from './h.js'
import { getVuePanel } from './components/panels/index.js'
import {
  title as moonTitle,
  attribution as moonAttribution,
  formatMoonTimeline,
} from './formatters/moon-timeline.formatter.js'
import * as spaceWeatherSource from './formatters/space-weather.formatter.js'
import * as nightForecastSource from './formatters/night-forecast.formatter.js'
import * as transparencySource from './formatters/transparency.formatter.ts'
import * as dewPointSource from './formatters/dew-point.formatter.js'
import * as windSource from './formatters/wind.formatter.js'
import * as upperAirWindSource from './formatters/upper-air-wind.formatter.js'
import * as launchesSource from './formatters/launches.formatter.js'
import * as visiblePlanetsSource from './formatters/visible-planets.formatter.js'
import * as celestialEventsSource from './formatters/celestial-events.formatter.js'
import * as neoSource from './formatters/neo.formatter.js'
import * as newsSource from './formatters/news.formatter.js'
import * as satellitesSource from './formatters/satellites.formatter.js'

// Data JSON files are produced by `npm run fetch` and bundled at build time,
// so visitors never make requests to third-party APIs.
const modules = import.meta.glob('../data/*.json', { eager: true, import: 'default' })
const rawModules = import.meta.glob('../data/raw/*.json', { eager: true, import: 'default' })
const order = [
  'night-forecast', 
  'transparency', 
  'astronomical-seeing',
  'wind', 
  'upper-air-wind', 
  'vector-wind-shear', 
  'dew-point', 
  'space-weather', 

  'moon-timeline', 
  'visible-planets', 
  'celestial-events', 
  'neo', 
  'launches', 
  'satellites', 
  'news'
]
const rank = (name) => (order.includes(name) ? order.indexOf(name) : order.length)
const sources = Object.values(modules).sort(
  (a, b) => rank(a.name) - rank(b.name) || String(a.name).localeCompare(String(b.name)),
)

const sharedSources = {
  'moon-timeline': {
    title: moonTitle,
    attribution: moonAttribution,
    formatRaw: formatMoonTimeline,
  },
  'space-weather': spaceWeatherSource,
  'night-forecast': nightForecastSource,
  'transparency': transparencySource,
  'dew-point': dewPointSource,
  'wind': windSource,
  'upper-air-wind': upperAirWindSource,
  launches: launchesSource,
  'visible-planets': visiblePlanetsSource,
  'celestial-events': celestialEventsSource,
  'neo': neoSource,
  news: newsSource,
  satellites: {
    title: satellitesSource.title,
    attribution: satellitesSource.attribution,
  },
}

for (const [name, shared] of Object.entries(sharedSources)) {
  const raw = rawModules[`../data/raw/${name}.json`]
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
  const transparencySourceData = sources[transparencyIndex]
  const transparencyRaw = rawModules['../data/raw/transparency.json']
  const derivedSeeingData = transparencySourceData.data?.seeingForecast
    ? { location: transparencySourceData.data.location ?? null, forecast: transparencySourceData.data.seeingForecast }
    : transparencyRaw
      ? transparencySource.formatSeeingRaw(transparencyRaw)
      : null
  const astronomicalSeeingSource = {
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
  const upperAirSourceData = sources[upperAirIndex]
  const upperAirRaw = rawModules['../data/raw/upper-air-wind.json']
  const derivedShearData = upperAirSourceData.data?.shearForecast
    ? { location: upperAirSourceData.data.location ?? null, forecast: upperAirSourceData.data.shearForecast }
    : upperAirRaw
      ? upperAirWindSource.formatVectorShearRaw(upperAirRaw)
      : null
  const vectorWindShearSource = {
    ...upperAirSourceData,
    name: 'vector-wind-shear',
    title: upperAirWindSource.vectorShearTitle,
    data: derivedShearData,
  }
  sources.splice(upperAirIndex + 1, 0, vectorWindShearSource)
}

const app = document.querySelector('#app')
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

document.querySelector('#build-time').textContent =
  `${new Date(__BUILD_TIME__).toLocaleString(undefined, { hour: 'numeric', minute: '2-digit' })}`

const buildVersion = document.querySelector('#build-version')
const version = `v${__APP_VERSION__}`
buildVersion.textContent = version
const changelogAnchor = __APP_VERSION__.replaceAll('.', '')
buildVersion.href =
  `https://github.com/yepifantsev/The-Space-Index/blob/${version}/CHANGELOG.md#${changelogAnchor}`


  const locationTime = document.querySelector('#site-location-time')

function formatLocationDateTime(date) {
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

function updateLocationTime() {
  locationTime.textContent = `${__SITE_LOCATION_NAME__} · ${formatLocationDateTime(new Date())}`
}

updateLocationTime()
setInterval(updateLocationTime, 30 * 1000)

document.addEventListener('click', (e) => {
  const el = e.target.closest('.reveal-email');
  
  if (el && el.dataset.contact) {
    e.preventDefault();
    
    const email = atob(el.dataset.contact);
    el.href = `mailto:${email}`;
    el.textContent = email;
    
    delete el.dataset.contact;
  }
});