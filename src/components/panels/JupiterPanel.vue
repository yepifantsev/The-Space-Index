<script setup lang="ts">
import { computed } from 'vue'
import PanelCard from './PanelCard.vue'
import SatellitePositionChart from './SatellitePositionChart.vue'
import type { PanelSource } from './MetricPanel.vue'
import {
  isPlanetObserverLocation,
  type JupiterObservation,
} from '../../formatters/planet-observations.formatter'
import { useLivePlanetAltAz } from '../../composables/use-live-planet-alt-az'
import {
  azimuthToCompass,
  altitudeStatus,
} from '../../utils/panel-helpers'

const MAX_JUPITER_DIAMETER_ARCSEC = 50.1
const OBLATENESS_RATIO = 0.93513

const props = defineProps<{
  source: PanelSource<JupiterObservation>
}>()

function isPlanetAltAzMag(value: unknown): value is JupiterObservation['altAzMag'] {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const record = value as Record<string, unknown>
  return (
    typeof record.altitude === 'number' && Number.isFinite(record.altitude) &&
    typeof record.azimuth === 'number' && Number.isFinite(record.azimuth) &&
    typeof record.magnitude === 'number' && Number.isFinite(record.magnitude)
  )
}

function isJupiterObservation(value: unknown): value is JupiterObservation {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const record = value as Record<string, unknown>
  const grs = record.greatRedSpot
  return (
    Array.isArray(record.moons) &&
    Boolean(grs) && typeof grs === 'object' &&
    isPlanetObserverLocation(record.observer) &&
    isPlanetAltAzMag(record.altAzMag)
  )
}

const observation = computed(() =>
  isJupiterObservation(props.source.data) ? props.source.data : null,
)
const liveAltAz = useLivePlanetAltAz(() => observation.value?.observer, 'Jupiter')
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
  return `rotate(${angle} 90 64)`
})
const sizeTransform = computed(() => {
  const diameter = observation.value?.angularDiameterArcsec
  const ratio = typeof diameter === 'number' && Number.isFinite(diameter)
    ? Math.max(0, Math.min(1, diameter / MAX_JUPITER_DIAMETER_ARCSEC))
    : 1
  return `translate(90 64) scale(${ratio}) translate(-90 -64)`
})

function grsStyle(): Record<string, string> {
  const grs = observation.value?.greatRedSpot
  if (!grs) return {}
  const longitudeOffset = grs.longitudeFromMeridianDeg * Math.PI / 180
  const foreshortening = Math.abs(Math.cos(longitudeOffset))
  return {
    cx: String(90 + grs.x * 43),
    cy: String(64 - grs.y * 43 * OBLATENESS_RATIO),
    rx: String(8 * foreshortening),
  }
}
</script>

<template>
  <PanelCard
    :id="source.name"
    :title="source.title"
    :updated-at="source.updatedAt"
    :attribution="source.attribution"
    title-info="The planet illustration is north-up. Its cloud bands and Great Red Spot are rotated by the pole position angle."
  >
    <div v-if="observation == null" class="muted">
      {{ source.data == null ? 'Data not available yet.' : 'Observation data is incomplete.' }}
    </div>
    <div v-else class="planet-observation">
      <svg
        class="planet-illustration"
        viewBox="0 0 180 128"
        role="img"
        aria-label="Illustration of Jupiter with its visible cloud bands and Great Red Spot"
      >
        <defs>
          <clipPath id="jupiter-disk-clip">
            <ellipse cx="90" cy="64" rx="43" ry="40.21" />
          </clipPath>
          <radialGradient id="jupiter-disk-shade" cx="38%" cy="35%">
            <stop offset="0%" stop-color="#dfbc83" />
            <stop offset="100%" stop-color="#8f6348" />
          </radialGradient>
          <radialGradient id="jupiter-limb-fade" cx="50%" cy="50%" r="50%">
            <stop offset="84%" stop-color="#151a2d" stop-opacity="0" />
            <stop offset="94%" stop-color="#151a2d" stop-opacity="0.55" />
            <stop offset="100%" stop-color="#151a2d" stop-opacity="1" />
          </radialGradient>
        </defs>

        <!-- Rotate the entire oblate planet (disk + bands + GRS + limb fade) together -->
        <g :transform="featureTransform">
          <g :transform="sizeTransform" class="jupiter-apparent-size">
            <g clip-path="url(#jupiter-disk-clip)">
              <!-- Base Jupiter disk -->
              <ellipse
                cx="90"
                cy="64"
                rx="43"
                ry="40.21"
                fill="url(#jupiter-disk-shade)"
              />

              <!-- Cloud bands squashed to match oblateness -->
              <g :transform="`translate(90, 64) scale(1, ${OBLATENESS_RATIO}) translate(-90, -64)`" fill="none">
                <path d="M 38 39 Q 90 44 142 39" stroke="#f0d7ae" stroke-width="9" opacity="0.82" />
                <path d="M 35 52 Q 90 57 145 52" stroke="#9e684c" stroke-width="8" opacity="0.92" />
                <path d="M 33 65 Q 90 69 147 65" stroke="#d7a977" stroke-width="9" opacity="0.9" />
                <path d="M 36 78 Q 90 82 144 78" stroke="#875740" stroke-width="8" opacity="0.85" />
                <path d="M 42 91 Q 90 94 138 91" stroke="#e0bf91" stroke-width="8" opacity="0.85" />
              </g>

              <!-- Great Red Spot -->
              <ellipse
                v-if="observation.greatRedSpot.visible"
                v-bind="grsStyle()"
                ry="3.5"
                fill="#bd5c42"
                stroke="#e29a70"
                stroke-width="1"
              />
            </g>

            <!-- Slightly larger (+0.5px) limb fade eliminates the anti-aliased edge fringe -->
            <ellipse cx="90" cy="64" rx="43.5" ry="40.71" fill="url(#jupiter-limb-fade)" />
          </g>

          <!-- Subtle max-opposition reference outline (50.1" = 100% scale) -->
          <ellipse
            cx="90"
            cy="64"
            rx="43"
            ry="40.21"
            fill="none"
            stroke="#ffffff"
            stroke-opacity="0.24"
            stroke-dasharray="2 3"
            stroke-width="0.75"
          />
        </g>
        <text x="20" y="114" class="perihelic-opposition-caption">Max D = 50.1″ (perihelic opposition)</text>
      </svg>

      <div :class="['planet-observation-metrics', { muted: displayedAltAz != null && displayedAltAz.altitude <= 0 }]">
        <div>Altitude (<i>h</i>)</div>
        <div><strong>{{ displayedAltAz == null ? '—' : `${displayedAltAz.altitude.toFixed(1)}° (${altitudeStatus(displayedAltAz.altitude)})` }}</strong></div>
        <div>Azimuth (<i>A</i>)</div>
        <div><strong>{{ displayedAltAz == null ? '—' : `${displayedAltAz.azimuth.toFixed(1)}° (${azimuthToCompass(displayedAltAz.azimuth)})` }} </strong></div>
        <div>Magnitude (<i>m</i>)</div>
        <div><strong>{{ observation.altAzMag.magnitude.toFixed(1) }}</strong></div>
        <div>Apparent diameter</div>
        <div><strong>{{ observation.angularDiameterArcsec.toFixed(2) }}″</strong></div>
        <div>GRS ({{ observation.greatRedSpot.visible ? 'visible' : 'far side' }})</div>
        <div>
          <strong>
            {{ observation.greatRedSpot.longitudeDeg.toFixed(1) }}° <span class="meta">(System II)</span>
          </strong>
        </div>
        <div>GRS CM offset</div>
        <div>
          <strong>{{ observation.greatRedSpot.longitudeFromMeridianDeg.toFixed(1) }}°</strong>
        </div>
        <div>Earth distance</div>
        <div><strong>{{ observation.distanceAu.toFixed(3) }} AU</strong></div>
      </div>

      <SatellitePositionChart :moons="observation.moons" planet-name="Jupiter" position-title="Jovian moons position" show-moon-tooltips />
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
