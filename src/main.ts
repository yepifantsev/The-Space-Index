import './style.css'
import 'github-markdown-css'
import { createApp, markRaw, reactive, watch, watchEffect } from 'vue'
import { h } from './h'
import { getVuePanel } from './components/panels/index'
import { isFeatureEnabled } from './constants/feature-flags'
import {
  reactiveObserverLocation,
  requestBrowserLocation,
  resetObserverLocation,
  setObserverLocation,
} from './composables/use-observer-location'

import type { PanelSource } from './components/panels/MetricPanel.vue'
import {
  title as moonTitle,
  attribution as moonAttribution,
  formatMoonLive,
  type MoonLiveRawPayload,
} from './formatters/moon-live.formatter'
import * as eclipsesSource from './formatters/eclipses.formatter'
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
import * as satellitesFormatter from './formatters/satellites.formatter'
import {
  isFormattedTransparencyData,
  isSevenTimerRawPayload,
  type FormattedSeeingData,
} from './formatters/transparency.formatter'
import {
  isFormattedUpperAirWindData,
  isUpperAirWindRawPayload,
  type FormattedVectorShearData,
} from './formatters/upper-air-wind.formatter'
import { fetchTelemetryForLocation } from './utils/telemetry-hydration'

interface SharedSourceFormatter {
  title?: string
  attribution?: PanelSource['attribution']
}

function requireValid<T>(
  value: unknown,
  guard: (value: unknown) => value is T,
  message: string,
): T {
  if (!guard(value)) throw new TypeError(message)
  return value
}

// Data JSON files are produced by `npm run fetch` and bundled at build time,
// so visitors never make requests to third-party APIs.
const modules = import.meta.glob<PanelSource>('../data/*.json', { eager: true, import: 'default' })

// Switching to tiny 2-entry map to avoid bundling all 13 raw files!
const rawModules = import.meta.glob<unknown>(
  [
    '../data/raw/transparency.json',
    '../data/raw/upper-air-wind.json',
    '../data/raw/satellites.json',
  ],
  { eager: true, import: 'default' },
)
const rawSatellites = rawModules['../data/raw/satellites.json']
const rawBySource: Record<string, unknown> = {
  transparency: rawModules['../data/raw/transparency.json'],
  'upper-air-wind': rawModules['../data/raw/upper-air-wind.json'],
}

const order = [
  'night-forecast',
  'transparency',
  ...(isFeatureEnabled('astronomicalSeeing') ? ['astronomical-seeing'] : []),
  'dew-point',
  'wind',
  'upper-air-wind',
  'vector-wind-shear',
  'space-weather',
  'visible-planets',
  'celestial-events',
  'moon-live',
  'solar-eclipses',
  'moon-eclipses',
  'jupiter',
  'saturn',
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
  },
  eclipses: eclipsesSource,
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
    title: satellitesFormatter.title,
    attribution: satellitesFormatter.attribution,
  },
}

const rawFormatters: Record<string, (raw: unknown) => unknown> = {
  transparency: (raw) =>
    transparencySource.formatRaw(
      requireValid(raw, isSevenTimerRawPayload, 'Unexpected raw transparency data'),
    ),
  'upper-air-wind': (raw) =>
    upperAirWindSource.formatRaw(
      requireValid(raw, isUpperAirWindRawPayload, 'Unexpected raw upper-air wind data'),
    ),
}

for (const [name, shared] of Object.entries(sharedSources)) {
  // Process eclipses sharing same source
  const eclipsesSourceData = sources.find((candidate) => candidate.name === 'eclipses')
  if (eclipsesSourceData) {
    const eclipsesIndex = sources.indexOf(eclipsesSourceData)
    const solarEclipsesSource: PanelSource = {
      ...eclipsesSourceData,
      name: 'solar-eclipses',
      title: eclipsesSource.solarTitle,
    }
    const moonEclipsesSource: PanelSource = {
      ...eclipsesSourceData,
      name: 'moon-eclipses',
      title: eclipsesSource.lunarTitle,
    }
    sources.splice(eclipsesIndex, 1, solarEclipsesSource, moonEclipsesSource)
  }

  const raw = rawBySource[name]
  const source = sources.find((candidate) => candidate.name === name)
  if (!source) continue
  if (shared.title) source.title = shared.title
  if (shared.attribution) source.attribution = shared.attribution
  if (raw !== undefined) {
    const formatRaw = rawFormatters[name]
    if (!formatRaw) throw new TypeError(`No raw formatter configured for "${name}"`)
    source.data = formatRaw(raw)
  }
}

if (isFeatureEnabled('astronomicalSeeing')) {
  const transparencySourceData = sources.find((candidate) => candidate.name === 'transparency')
  if (transparencySourceData) {
    const transparencyIndex = sources.indexOf(transparencySourceData)
    const formattedData = transparencySourceData.data == null
      ? undefined
      : requireValid(
          transparencySourceData.data,
          isFormattedTransparencyData,
          'Unexpected formatted transparency data',
        )
    const transparencyRaw = rawBySource.transparency
    const derivedSeeingData: FormattedSeeingData | null = formattedData?.seeingForecast
      ? {
          location: formattedData.location ?? null,
          forecast: formattedData.seeingForecast,
        }
      : transparencyRaw === undefined
        ? null
        : transparencySource.formatSeeingRaw(
            requireValid(transparencyRaw, isSevenTimerRawPayload, 'Unexpected raw transparency data'),
          )
    const astronomicalSeeingSource: PanelSource = {
      ...transparencySourceData,
      name: 'astronomical-seeing',
      title: transparencySource.seeingTitle,
      attribution: transparencySource.seeingAttribution,
      data: derivedSeeingData,
    }
    sources.splice(transparencyIndex + 1, 0, astronomicalSeeingSource)
  }
}

const upperAirSourceData = sources.find((candidate) => candidate.name === 'upper-air-wind')
if (upperAirSourceData) {
  const upperAirIndex = sources.indexOf(upperAirSourceData)
  const formattedData = upperAirSourceData.data == null
    ? undefined
    : requireValid(
        upperAirSourceData.data,
        isFormattedUpperAirWindData,
        'Unexpected formatted upper-air wind data',
      )
  const upperAirRaw = rawBySource['upper-air-wind']
  const derivedShearData: FormattedVectorShearData | null = formattedData?.shearForecast
    ? {
        location: formattedData.location ?? null,
        forecast: formattedData.shearForecast,
      }
    : upperAirRaw === undefined
      ? null
      : upperAirWindSource.formatVectorShearRaw(
          requireValid(upperAirRaw, isUpperAirWindRawPayload, 'Unexpected raw upper-air wind data'),
        )
  const vectorWindShearSource: PanelSource = {
    ...upperAirSourceData,
    name: 'vector-wind-shear',
    title: upperAirWindSource.vectorShearTitle,
    data: derivedShearData,
  }
  sources.splice(upperAirIndex + 1, 0, vectorWindShearSource)
}

// re-sort, so split sources stay in order
sources.sort((a, b) => rank(a.name) - rank(b.name) || String(a.name).localeCompare(String(b.name)))

const satellitesSource = sources.find((candidate) => candidate.name === 'satellites')
if (satellitesSource && rawSatellites !== undefined) {
  satellitesSource.rawData = markRaw(
    requireValid(
      rawSatellites,
      satellitesFormatter.isSatellitesRawPayload,
      'Unexpected raw satellite data',
    ),
  )
}

const locationTelemetryPanelNames = [
  'night-forecast',
  'transparency',
  'astronomical-seeing',
  'dew-point',
  'wind',
  'upper-air-wind',
  'vector-wind-shear',
]
const defaultTelemetryData = new Map(
  sources
    .filter((source) => locationTelemetryPanelNames.includes(source.name))
    .map((source) => [source.name, structuredClone(source.data)] as const),
)
const reactiveSources = sources.map((source) => reactive(source))
const sourcesByName = new Map(reactiveSources.map((source) => [source.name, source] as const))
let hasHydratedTelemetry = false

const app = document.querySelector('#app')
if (app) {
  if (sources.length === 0) {
    app.append(h('p', { class: 'muted' }, 'No data yet. Run `npm run fetch` to pull data, then reload.'))
  } else {
    for (const source of reactiveSources) {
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
const locationBadge = document.querySelector('#site-location-badge')
const locationStatus = document.querySelector('#site-location-status')
const resetLocationButton = document.querySelector<HTMLButtonElement>('#reset-location')
const telemetryFallbackStatus = 'Live forecast update unavailable; keeping current panel data.'

function formatLocationDateTime(date: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: reactiveObserverLocation.timeZone,
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short'
  }).format(date)
}

function updateLocationTime(): void {
  if (!locationTime) return
  locationTime.textContent = `${reactiveObserverLocation.label} · ${formatLocationDateTime(new Date())}`
  if (locationBadge) {
    locationBadge.textContent = sourceLabels[reactiveObserverLocation.source]
  }
  if (resetLocationButton) {
    resetLocationButton.hidden = reactiveObserverLocation.source === 'default'
  }
}

const sourceLabels = {
  default: 'Default location',
  url: 'URL location',
  gps: 'GPS location',
  search: 'Search location',
}

function updateClientEphemerisSources(lat: number, lon: number, label: string, timeZone: string): void {
  const now = new Date()
  const observer = { lat, lon, label, timeZone }

  const moonSource = sourcesByName.get('moon-live')
  if (moonSource) {
    moonSource.data = formatMoonLive(
      moonSource.data as MoonLiveRawPayload | null | undefined,
      now,
      observer,
    )
  }

  const updatedEclipses = eclipsesSource.formatEclipses(null, now, observer)
  for (const panelName of ['solar-eclipses', 'moon-eclipses'] as const) {
    const eclipsePanel = sourcesByName.get(panelName)
    if (eclipsePanel) {
      eclipsePanel.data = updatedEclipses
    }
  }
}

watchEffect(updateLocationTime, { flush: 'sync' })
window.setInterval(updateLocationTime, 30 * 1000)

watch(
  () => [
    reactiveObserverLocation.lat,
    reactiveObserverLocation.lon,
    reactiveObserverLocation.label,
    reactiveObserverLocation.timeZone,
    reactiveObserverLocation.source,
  ] as const,
  async ([lat, lon, label, timeZone, source], _, onCleanup) => {
    updateClientEphemerisSources(lat, lon, label, timeZone)

    if (source === 'default') {
      if (hasHydratedTelemetry) {
        for (const [name, data] of defaultTelemetryData) {
          const target = sourcesByName.get(name)
          if (target) target.data = structuredClone(data)
        }
        hasHydratedTelemetry = false
      }
      return
    }

    const edgeApiUrl = import.meta.env.VITE_EDGE_API_URL
    if (!edgeApiUrl) {
      console.warn('VITE_EDGE_API_URL is not configured; retaining bundled telemetry.')
      if (locationStatus) locationStatus.textContent = telemetryFallbackStatus
      return
    }

    const controller = new AbortController()
    onCleanup(() => controller.abort())
    try {
      const hydrated = await fetchTelemetryForLocation(
        { lat, lon, label },
        edgeApiUrl,
        controller.signal,
      )
      if (controller.signal.aborted) return
      for (const [name, data] of Object.entries(hydrated)) {
        const target = sourcesByName.get(name)
        if (target) target.data = data
      }
      hasHydratedTelemetry = true
      if (locationStatus?.textContent === telemetryFallbackStatus) {
        locationStatus.textContent = ''
      }
    } catch (error) {
      if (controller.signal.aborted) return
      console.warn('Unable to hydrate telemetry for this location; retaining current panel data.', error)
      if (locationStatus) locationStatus.textContent = telemetryFallbackStatus
    }
  },
  { immediate: true },
)

document.querySelector<HTMLButtonElement>('#use-browser-location')?.addEventListener('click', async (event) => {
  const button = event.currentTarget
  if (!(button instanceof HTMLButtonElement)) return
  button.disabled = true
  if (locationStatus) locationStatus.textContent = 'Requesting location…'
  try {
    setObserverLocation(await requestBrowserLocation())
    if (locationStatus) locationStatus.textContent = ''
  } catch (error) {
    if (locationStatus) {
      const message = error instanceof Error ? error.message : 'Unable to determine your location.'
      locationStatus.textContent = `Location unavailable: ${message}`
    }
  } finally {
    button.disabled = false
  }
})

document.querySelector<HTMLButtonElement>('#reset-location')?.addEventListener('click', () => {
  resetObserverLocation()
  if (locationStatus) locationStatus.textContent = ''
})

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
