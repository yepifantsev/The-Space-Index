<script setup lang="ts">
import { computed, ref } from 'vue'
import PanelCard from './PanelCard.vue'
import SatellitePositionChart from './SatellitePositionChart.vue'
import type { PanelSource } from './MetricPanel.vue'
import {
  isSaturnObservation,
  type SaturnObservation,
} from '../../formatters/planet-observations.formatter'
import { useLivePlanetAltAz } from '../../composables/use-live-planet-alt-az'
import { reactiveObserverLocation } from '../../composables/use-observer-location'
import {
  azimuthToCompass,
  altitudeStatus,
} from '../../utils/panel-helpers'

const MAX_SATURN_DIAMETER_ARCSEC = 20.1
const OBLATENESS_RATIO = 0.902
const RING_OUTER_RADIUS = 39.14
const SATURN_EQUATORIAL_RADIUS = 17.25 // sizeTransform takes care of scaling
const DISK_CENTER_X = 90
const DISK_CENTER_Y = 63

const props = defineProps<{
  source: PanelSource<SaturnObservation>
}>()

const activeView = ref<'disk' | 'moons'>('disk')

const observation = computed(() =>
  isSaturnObservation(props.source.data) ? props.source.data : null,
)
const liveAltAz = useLivePlanetAltAz(
  () => props.source.data?.observer,
  'Saturn',
)
const displayedAltAz = computed(() => {
  const savedAltAz = observation.value?.altAzMag
  if (!savedAltAz) return null
  return {
    altitude: liveAltAz.value?.altitude ?? savedAltAz.altitude,
    azimuth: liveAltAz.value?.azimuth ?? savedAltAz.azimuth,
  }
})
const featureTransform = computed(() => {
  const angle = observation.value?.northPolePositionAngleDeg ?? 0
  return `rotate(${angle} 90 63)`
})
const sizeTransform = computed(() => {
  const diameter = observation.value?.angularDiameterArcsec
  const ratio = typeof diameter === 'number' && Number.isFinite(diameter)
    ? Math.max(0, Math.min(1, diameter / MAX_SATURN_DIAMETER_ARCSEC))
    : 1
  return `translate(90 63) scale(${ratio}) translate(-90 -63)`
})
const ringMinorRadius = computed(() => {
  const opening = observation.value?.ringOpeningAngleDeg ?? 0
  return Math.max(0.6, RING_OUTER_RADIUS * Math.abs(Math.sin(opening * Math.PI / 180)))
})
const isSouthernRingView = computed(
  () => (observation.value?.ringOpeningAngleDeg ?? 0) < 0,
)
function buildCloudBandPath(latitudeDeg: number, openingDeg: number): string {
  const latRad = (latitudeDeg * Math.PI) / 180
  const openRad = (openingDeg * Math.PI) / 180

  const rx = SATURN_EQUATORIAL_RADIUS * Math.cos(latRad)
  const ry = Math.max(0.01, rx * Math.abs(Math.sin(openRad)))
  const cy =
    DISK_CENTER_Y -
    SATURN_EQUATORIAL_RADIUS * OBLATENESS_RATIO * Math.sin(latRad) * Math.cos(openRad)

  const xStart = DISK_CENTER_X - rx
  const xEnd = DISK_CENTER_X + rx
  // sweep = 0 arches upward (B < 0, southern underside view)
  // sweep = 1 dips downward (B > 0, northern top view)
  const sweep = openingDeg < 0 ? 0 : 1

  return `M ${xStart.toFixed(2)} ${cy.toFixed(2)} A ${rx.toFixed(2)} ${ry.toFixed(2)} 0 0 ${sweep} ${xEnd.toFixed(2)} ${cy.toFixed(2)}`
}

const equatorialZonePath = computed(() =>
  buildCloudBandPath(0, observation.value?.ringOpeningAngleDeg ?? 0),
)

const northEquatorialBeltPath = computed(() =>
  buildCloudBandPath(16, observation.value?.ringOpeningAngleDeg ?? 0),
)

const southEquatorialBeltPath = computed(() =>
  buildCloudBandPath(-16, observation.value?.ringOpeningAngleDeg ?? 0),
)
</script>

<template>
  <PanelCard
    :id="source.name"
    :title="source.title"
    :updated-at="source.updatedAt"
    :attribution="source.attribution"
    title-info="The illustration is north-up with east on the left. The ring opening is Saturn's signed sub-observer latitude, and ring orientation uses the north-pole position angle."
  >
    <template #header-actions>
      <button
        v-if="observation != null"
        type="button"
        class="soft-view-link"
        :aria-pressed="activeView === 'moons'"
        @click="activeView = activeView === 'disk' ? 'moons' : 'disk'"
      >
        {{ activeView === 'disk' ? 'Saturnian moons' : 'Planet disk' }}
      </button>
    </template>

    <div v-if="observation == null" class="muted">
      {{ source.data == null ? 'Data not available yet.' : 'Observation data is incomplete.' }}
    </div>
    <div v-else class="planet-observation">
      <!-- Swappable graphic container -->
      <div v-show="activeView === 'disk'" class="planet-disk-view">
        <svg
          class="planet-illustration"
          viewBox="0 0 180 128"
          role="img"
          aria-label="North-up illustration of Saturn and its rings with east on the left"
        >
          <defs>
            <clipPath id="saturn-disk-clip">
              <ellipse cx="90" cy="63" rx="17.25" ry="15.56" />
            </clipPath>
            
            <!-- When ringOpeningAngleDeg < 0 (underside view):
              Back half is on the bottom (y=63..128), Front half is on the top (y=0..63) -->
            <clipPath id="saturn-ring-back-clip">
              <rect x="20" :y="isSouthernRingView ? 63 : 0" width="140" :height="isSouthernRingView ? 65 : 63" />
            </clipPath>
            <clipPath id="saturn-ring-front-clip">
              <rect x="20" :y="isSouthernRingView ? 0 : 63" width="140" :height="isSouthernRingView ? 63 : 65" />
            </clipPath>

            <mask id="saturn-ring-mask">
              <rect x="0" y="0" width="180" height="128" fill="black" />
              <ellipse cx="90" cy="63" :rx="RING_OUTER_RADIUS" :ry="ringMinorRadius" fill="white" />
              <ellipse cx="90" cy="63" rx="25.5" :ry="ringMinorRadius * 0.65" fill="black" />
            </mask>
            <radialGradient id="saturn-disk-shade" cx="35%" cy="30%">
              <stop offset="0%" stop-color="#f0d6a1" />
              <stop offset="100%" stop-color="#aa8752" />
            </radialGradient>
            <radialGradient id="saturn-limb-fade" cx="50%" cy="50%" r="50%">
              <stop offset="82%" stop-color="#151a2d" stop-opacity="0" />
              <stop offset="93%" stop-color="#151a2d" stop-opacity="0.45" />
              <stop offset="100%" stop-color="#151a2d" stop-opacity="1" />
            </radialGradient>

            <filter id="saturn-band-blur" x="-20%" y="-100%" width="140%" height="300%">
              <feGaussianBlur stdDeviation="1.15" />
            </filter>
          </defs>

          <g class="saturn-east-left-view" transform="translate(180 0) scale(-1 1)">
            <!-- Rotate the entire oblate planet + rings together -->
            <g :transform="featureTransform">
              <g :transform="sizeTransform" class="saturn-apparent-size">
                <!-- Back half of rings (behind Saturn's globe) -->
                <g clip-path="url(#saturn-ring-back-clip)">
                  <ellipse
                    cx="90"
                    cy="63"
                    :rx="RING_OUTER_RADIUS"
                    :ry="ringMinorRadius"
                    fill="#c6ad79"
                    opacity="0.68"
                    mask="url(#saturn-ring-mask)"
                  />
                </g>

                <!-- Oblate Saturn disk + bands -->
                <g clip-path="url(#saturn-disk-clip)">
                  <ellipse
                    cx="90"
                    cy="63"
                    rx="17.25"
                    ry="15.56"
                    fill="url(#saturn-disk-shade)"
                  />
                  <g fill="none" filter="url(#saturn-band-blur)">
                    <!-- Dimmer, soft-edged bright Equatorial Zone (0°) -->
                    <path
                      :d="equatorialZonePath"
                      stroke="#f2dfa9"
                      stroke-width="4.2"
                      opacity="0.38"
                    />
                    <!-- Symmetrical North Equatorial Belt (+16°) -->
                    <path
                      :d="northEquatorialBeltPath"
                      stroke="#927448"
                      stroke-width="3.2"
                      opacity="0.48"
                    />
                    <!-- Symmetrical South Equatorial Belt (-16°) -->
                    <path
                      :d="southEquatorialBeltPath"
                      stroke="#927448"
                      stroke-width="3.2"
                      opacity="0.48"
                    />
                  </g>
                </g>

                <!-- Limb fade overlay (+0.5px eliminates anti-aliasing fringe) -->
                <ellipse cx="90" cy="63" rx="17.75" ry="16.06" fill="url(#saturn-limb-fade)" />

                <!-- Front half of rings (in front of Saturn's globe) -->
                <g clip-path="url(#saturn-ring-front-clip)">
                  <ellipse
                    cx="90"
                    cy="63"
                    :rx="RING_OUTER_RADIUS"
                    :ry="ringMinorRadius"
                    fill="#b99c63"
                    opacity="0.88"
                    stroke="#5e4929" 
                    stroke-width="0.6" 
                    stroke-opacity="0.45"
                    mask="url(#saturn-ring-mask)"
                  />
                </g>
              </g>

              <!-- Max-opposition reference outline (20.1" globe + 45.6" outer ring span) -->
              <ellipse
                cx="90"
                cy="63"
                rx="17.25"
                ry="15.56"
                fill="none"
                stroke="#ffffff"
                stroke-opacity="0.24"
                stroke-dasharray="2 3"
                stroke-width="0.75"
              />
            </g>
          </g>

          <text x="0" y="114" class="perihelic-opposition-caption">Max D = 20.1″ · rings 45.6″ (perihelic opposition)</text>
        </svg>
      </div>

      <div v-show="activeView === 'moons'" class="planet-moons-view">
        <SatellitePositionChart
          :moons="observation.moons"
          planet-name="Saturn"
          position-title="Saturnian moons"
          show-moon-tooltips
          include-disk-position
          east-on-left
        />
      </div>

      <div :class="['planet-observation-metrics', { muted: displayedAltAz != null && displayedAltAz.altitude < 0 }]">
        <div>Altitude (<i>h</i>)</div>
        <div><strong>{{ displayedAltAz == null ? '—' : `${displayedAltAz.altitude.toFixed(1)}° (${altitudeStatus(displayedAltAz.altitude)})` }}</strong></div>
        <div>Azimuth (<i>A</i>)</div>
        <div><strong>{{ displayedAltAz == null ? '—' : `${displayedAltAz.azimuth.toFixed(1)}° (${azimuthToCompass(displayedAltAz.azimuth)})` }} </strong></div>
        <div>Magnitude (<i>m</i>)</div>
        <div><strong>{{ observation.altAzMag.magnitude.toFixed(1) }}</strong></div>
        <div>Apparent diameter</div>
        <div><strong>{{ observation.angularDiameterArcsec.toFixed(2) }}″</strong></div>
        <div>Earth distance</div>
        <div><strong>{{ observation.distanceAu.toFixed(3) }} AU</strong></div>

        <div>Ring opening</div>
        <div><strong>{{ observation.ringOpeningAngleDeg.toFixed(1) }}°</strong></div>
        <div>North-pole position angle</div>
        <div><strong>{{ observation.northPolePositionAngleDeg.toFixed(1) }}°</strong></div>
      </div>

    </div>
  </PanelCard>
</template>
