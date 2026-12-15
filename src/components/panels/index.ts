import type { Component } from 'vue'
import { isFeatureEnabled } from '../../constants/feature-flags'

import VisiblePlanetsPanel from './VisiblePlanetsPanel.vue'
import SpaceWeatherPanel from './SpaceWeatherPanel.vue'
import TransparencyPanel from './TransparencyPanel.vue'
import AstronomicalSeeingPanel from './AstronomicalSeeingPanel.vue'
import DewPointPanel from './DewPointPanel.vue'
import NeoPanel from './NeoPanel.vue'
import WindPanel from './WindPanel.vue'
import JetStreamSpeedPanel from './JetStreamSpeedPanel.vue'
import VectorWindShearPanel from './VectorWindShearPanel.vue'
import NightForecastPanel from './NightForecastPanel.vue'
import LaunchesPanel from './LaunchesPanel.vue'
import MoonLivePanel from './MoonLivePanel.vue'
import SolarEclipsesPanel from './SolarEclipsesPanel.vue'
import MoonEclipsesPanel from './MoonEclipsesPanel.vue'
import JupiterPanel from './JupiterPanel.vue'
import SaturnPanel from './SaturnPanel.vue'
import CelestialEventsPanel from './CelestialEventsPanel.vue'
import SatellitesPanel from './SatellitesPanel.vue'
import NewsPanel from './NewsPanel.vue'
import UnknownSourcePanel from './UnknownSourcePanel.vue'

export const vuePanels: Record<string, Component> = {
  'visible-planets': VisiblePlanetsPanel,
  'space-weather': SpaceWeatherPanel,
  transparency: TransparencyPanel,
  //'astronomical-seeing': AstronomicalSeeingPanel,
  ...(isFeatureEnabled('astronomicalSeeing')
    ? { 'astronomical-seeing': AstronomicalSeeingPanel }
    : {}),
  'dew-point': DewPointPanel,
  neo: NeoPanel,
  wind: WindPanel,
  'upper-air-wind': JetStreamSpeedPanel,
  'vector-wind-shear': VectorWindShearPanel,
  'night-forecast': NightForecastPanel,
  launches: LaunchesPanel,
  'moon-live': MoonLivePanel,
  'solar-eclipses': SolarEclipsesPanel,
  'moon-eclipses': MoonEclipsesPanel,
  jupiter: JupiterPanel,
  saturn: SaturnPanel,
  'celestial-events': CelestialEventsPanel,
  satellites: SatellitesPanel,
  news: NewsPanel,
}

export function getVuePanel(sourceName: string): Component {
  return vuePanels[sourceName] ?? UnknownSourcePanel
}
