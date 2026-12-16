import type { FetcherSource } from '../lib/fetcher.types.ts'

// ... import all *.fetcher.ts modules ...
import spaceWeather from './space-weather.fetcher.ts'
import nightForecast from './night-forecast.fetcher.ts'
import satellites from './satellites.fetcher.ts'
import news from './news.fetcher.ts'
import launches from './launches.fetcher.ts'
import moonLive from './moon-live.fetcher.ts'
import eclipses from './eclipses.fetcher.ts'
import jupiter from './jupiter.fetcher.ts'
import saturn from './saturn.fetcher.ts'
import transparency from './transparency.fetcher.ts'
import dewPoint from './dew-point.fetcher.ts'
import wind from './wind.fetcher.ts'
import visiblePlanets from './visible-planets.fetcher.ts'
import celestialEvents from './celestial-events.fetcher.ts'
import neo from './neo.fetcher.ts'
import upperAirWind from './upper-air-wind.fetcher.ts'

const sources: FetcherSource[] = [
  spaceWeather,
  launches,
  nightForecast,
  transparency,
  dewPoint,
  wind,
  upperAirWind,
  moonLive,
  eclipses,
  jupiter,
  saturn,
  visiblePlanets,
  celestialEvents,
  neo,
  satellites,
  news,
]

export default sources
