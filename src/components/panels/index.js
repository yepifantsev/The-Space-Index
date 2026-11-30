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
import MoonTimelinePanel from './MoonTimelinePanel.vue'
import CelestialEventsPanel from './CelestialEventsPanel.vue'
import SatellitesPanel from './SatellitesPanel.vue'
import NewsPanel from './NewsPanel.vue'
import UnknownSourcePanel from './UnknownSourcePanel.vue'

export const vuePanels = {
  'visible-planets': VisiblePlanetsPanel,
  'space-weather': SpaceWeatherPanel,
  transparency: TransparencyPanel,
  'astronomical-seeing': AstronomicalSeeingPanel,
  'dew-point': DewPointPanel,
  neo: NeoPanel,
  wind: WindPanel,
  'upper-air-wind': JetStreamSpeedPanel,
  'vector-wind-shear': VectorWindShearPanel,
  'night-forecast': NightForecastPanel,
  launches: LaunchesPanel,
  'moon-timeline': MoonTimelinePanel,
  'celestial-events': CelestialEventsPanel,
  satellites: SatellitesPanel,
  news: NewsPanel,
}

export function getVuePanel(sourceName) {
  return vuePanels[sourceName] ?? UnknownSourcePanel
}
