<script setup lang="ts">
import { computed } from 'vue'
import PanelCard from './PanelCard.vue'
import SatellitePositionChart from './SatellitePositionChart.vue'
import type { PanelSource } from './MetricPanel.vue'
import {
  isPlanetObserverLocation,
  type SaturnObservation,
} from '../../formatters/planet-observations.formatter'
import { useLivePlanetAltAz } from '../../composables/use-live-planet-alt-az'
import {
  azimuthToCompass,
  altitudeStatus,
} from '../../utils/panel-helpers'

const MAX_SATURN_DIAMETER_ARCSEC = 20.1
const OBLATENESS_RATIO = 0.902
const RING_OUTER_RADIUS = 39.14

const props = defineProps<{
  source: PanelSource<SaturnObservation>
}>()

function isPlanetAltAzMag(value: unknown): value is SaturnObservation['altAzMag'] {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const record = value as Record<string, unknown>
  return (
    typeof record.altitude === 'number' && Number.isFinite(record.altitude) &&
    typeof record.azimuth === 'number' && Number.isFinite(record.azimuth) &&
    typeof record.magnitude === 'number' && Number.isFinite(record.magnitude)
  )
}

function isSaturnObservation(value: unknown): value is SaturnObservation {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const record = value as Record<string, unknown>
  return (
    Array.isArray(record.moons) &&
    isPlanetObserverLocation(record.observer) &&
    isPlanetAltAzMag(record.altAzMag)
  )
}

const observation = computed(() =>
  isSaturnObservation(props.source.data) ? props.source.data : null,
)
const liveAltAz = useLivePlanetAltAz(() => observation.value?.observer, 'Saturn')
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
</script>

<template>
  <PanelCard
    :id="source.name"
    :title="source.title"
    :updated-at="source.updatedAt"
    :attribution="source.attribution"
    title-info="The ring opening is Saturn's signed sub-observer latitude. Ring orientation uses the north-pole position angle, not the ecliptic angle."
  >
    <div v-if="observation == null" class="muted">
      {{ source.data == null ? 'Data not available yet.' : 'Observation data is incomplete.' }}
    </div>
    <div v-else class="planet-observation">
      <svg
        class="planet-illustration"
        viewBox="0 0 180 128"
        role="img"
        aria-label="Illustration of Saturn and its rings at their current apparent tilt"
      >
        <defs>
          <clipPath id="saturn-disk-clip">
            <ellipse cx="90" cy="63" rx="17.25" ry="15.56" />
          </clipPath>
          <clipPath id="saturn-ring-back-clip">
            <rect x="20" y="0" width="140" height="63" />
          </clipPath>
          <clipPath id="saturn-ring-front-clip">
            <rect x="20" y="63" width="140" height="65" />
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
        </defs>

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
              <g :transform="`translate(90, 63) scale(1, ${OBLATENESS_RATIO}) translate(-90, -63)`" fill="none">
                <path d="M 68.2 56.2 Q 90 58.5 111.8 56.2" stroke="#f2dfa9" stroke-width="3.75" opacity="0.75" />
                <path d="M 68.2 66.8 Q 90 69.0 111.8 66.8" stroke="#927448" stroke-width="3.75" opacity="0.72" />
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
                fill="#c6ad79"
                opacity="0.78"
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

        <text x="0" y="114" class="perihelic-opposition-caption">Max D = 20.1″ · rings 45.6″ (perihelic opposition)</text>
      </svg>

      <div :class="['planet-observation-metrics', { muted: displayedAltAz != null && displayedAltAz.altitude < 0 }]">
        <div>Altitude (<i>h</i>)</div>
        <div><strong>{{ displayedAltAz == null ? '—' : `${displayedAltAz.altitude.toFixed(1)}° (${altitudeStatus(displayedAltAz.altitude)})` }}</strong></div>
        <div>Azimuth (<i>A</i>)</div>
        <div><strong>{{ displayedAltAz == null ? '—' : `${displayedAltAz.azimuth.toFixed(1)}° (${azimuthToCompass(displayedAltAz.azimuth)})` }} </strong></div>
        <div>Magnitude (<i>m</i>)</div>
        <div><strong>{{ observation.altAzMag.magnitude.toFixed(1) }}</strong></div>
        <div>Apparent diameter</div>
        <div><strong>{{ observation.angularDiameterArcsec.toFixed(2) }}″</strong></div>
        <div>Ring opening</div>
        <div><strong>{{ observation.ringOpeningAngleDeg.toFixed(1) }}°</strong></div>
        <div>North-pole position angle</div>
        <div><strong>{{ observation.northPolePositionAngleDeg.toFixed(1) }}°</strong></div>
        <div>Earth distance</div>
        <div><strong>{{ observation.distanceAu.toFixed(3) }} AU</strong></div>
      </div>

      <SatellitePositionChart :moons="observation.moons" planet-name="Saturn" position-title="Titan position" show-moon-tooltips include-disk-position />
    </div>
  </PanelCard>
</template>

<style scoped>
.planet-observation {
  font-size: 0.8rem;
}

.planet-illustration {
  display: block;
  width: min(100%, 220px);
  height: 126px;
  margin: 0 auto 0.25rem;
}

.perihelic-opposition-caption {
  fill: #7a8094;
  font-size: 8px;
}

.planet-illustration-caption {
  fill: #9aa0b4;
  font-size: 8px;
}

.planet-observation-metrics {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0rem 0.75rem;
  align-items: baseline;
}

.planet-observation-metrics > div:first-child {
  white-space: nowrap;
}
</style>
