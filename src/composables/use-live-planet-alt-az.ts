import { onMounted, onUnmounted, ref, watch, type Ref } from 'vue'
import * as Astronomy from 'astronomy-engine'
import {
  calculatePlanetAltAz,
  isPlanetObserverLocation,
  type PlanetAltAz,
  type PlanetObserverLocation,
} from '../formatters/planet-observations.formatter'
import { reactiveObserverLocation } from './use-observer-location'

const REFRESH_INTERVAL_MS = 60_000

type PlanetName = 'Jupiter' | 'Saturn'

export function useLivePlanetAltAz(
  getObserver: () => PlanetObserverLocation | null | undefined,
  planet: PlanetName,
): Ref<PlanetAltAz | null> {
  const liveAltAz = ref<PlanetAltAz | null>(null)
  const body = planet === 'Jupiter' ? Astronomy.Body.Jupiter : Astronomy.Body.Saturn
  let timer: number | null = null

  function refresh(): void {
    const panelObserver = getObserver()
    const observer =
      reactiveObserverLocation.source !== 'default'
        ? { lat: reactiveObserverLocation.lat, lon: reactiveObserverLocation.lon }
        : (panelObserver ?? { lat: reactiveObserverLocation.lat, lon: reactiveObserverLocation.lon })

    if (!isPlanetObserverLocation(observer)) {
      liveAltAz.value = null
      return
    }

    liveAltAz.value = calculatePlanetAltAz(observer.lat, observer.lon, body)
  }

  onMounted(() => {
    refresh()
    timer = window.setInterval(refresh, REFRESH_INTERVAL_MS)
  })

  watch(
    () => [
      getObserver(),
      reactiveObserverLocation.lat,
      reactiveObserverLocation.lon,
      reactiveObserverLocation.source,
    ],
    refresh,
    { deep: true },
  )

  onUnmounted(() => {
    if (timer != null) window.clearInterval(timer)
  })

  return liveAltAz
}
