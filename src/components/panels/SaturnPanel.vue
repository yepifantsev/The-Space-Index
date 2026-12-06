<script setup lang="ts">
import { computed } from 'vue'
import PanelCard from './PanelCard.vue'
import SatellitePositionChart from './SatellitePositionChart.vue'
import type { PanelSource } from './MetricPanel.vue'
import type { SaturnObservation } from '../../formatters/planet-observations.formatter'

const props = defineProps<{
  source: PanelSource<SaturnObservation>
}>()

function isSaturnObservation(value: unknown): value is SaturnObservation {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const record = value as Record<string, unknown>
  return Array.isArray(record.moons)
}

const observation = computed(() =>
  isSaturnObservation(props.source.data) ? props.source.data : null,
)
const ringTransform = computed(() => {
  const angle = observation.value?.northPolePositionAngleDeg ?? 0
  return `rotate(${angle} 90 63)`
})
const ringMinorRadius = computed(() => {
  const opening = observation.value?.ringOpeningAngleDeg ?? 0
  return Math.max(1, 59 * Math.abs(Math.sin(opening * Math.PI / 180)))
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
            <circle cx="90" cy="63" r="23" />
          </clipPath>
          <radialGradient id="saturn-disk-shade" cx="35%" cy="30%">
            <stop offset="0%" stop-color="#f0d6a1" />
            <stop offset="100%" stop-color="#aa8752" />
          </radialGradient>
          <!-- Perimeter fade-to-black overlay (~3-4px wide on rx=23) -->
          <radialGradient id="saturn-limb-fade" cx="50%" cy="50%" r="50%">
            <stop offset="82%" stop-color="#151a2d" stop-opacity="0" />
            <stop offset="93%" stop-color="#151a2d" stop-opacity="0.45" />
            <stop offset="100%" stop-color="#151a2d" stop-opacity="0.95" />
          </radialGradient>
        </defs>
        <g :transform="ringTransform">
          <ellipse cx="90" cy="63" rx="60" :ry="ringMinorRadius" fill="#c6ad79" opacity="0.58" />
          <ellipse cx="90" cy="63" rx="43" :ry="ringMinorRadius * 0.62" fill="#151a2d" opacity="0.96" />
        </g>
        <!-- Saturn 3D shape is an oblate spheroid, with height to equatorial diameter ratio of 0.902 -->
        <ellipse
          data-v-f5a23cdc=""
          cx="90"
          cy="63"
          rx="23"
          ry="20.75"
          fill="url(#saturn-disk-shade)"
        />
        <g clip-path="url(#saturn-disk-clip)" :transform="`rotate(${observation.northPolePositionAngleDeg} 90 63)`">
          <path d="M 61 54 Q 90 57 119 54" stroke="#f2dfa9" stroke-width="5" opacity="0.75" />
          <path d="M 61 68 Q 90 71 119 68" stroke="#927448" stroke-width="5" opacity="0.72" />
        </g>
        <ellipse cx="90" cy="63" rx="24" ry="21.75" fill="url(#saturn-limb-fade)" />
      </svg>

      <div class="planet-observation-metrics">
        <div>Apparent diameter</div>
        <div><strong>{{ observation.angularDiameterArcsec.toFixed(2) }}″</strong></div>
        <div>Earth distance</div>
        <div><strong>{{ observation.distanceAu.toFixed(3) }} AU</strong></div>
        <div>Ring opening</div>
        <div><strong>{{ observation.ringOpeningAngleDeg.toFixed(1) }}°</strong></div>
        <div>North-pole position angle</div>
        <div><strong>{{ observation.northPolePositionAngleDeg.toFixed(1) }}°</strong></div>
      </div>

      <SatellitePositionChart :moons="observation.moons" planet-name="Saturn" show-moon-tooltips include-disk-position />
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

.planet-illustration-caption {
  fill: #9aa0b4;
  font-size: 8px;
}

.planet-observation-metrics {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.2rem 0.5rem;
}

.planet-observation-metrics > div {
  display: flex;
  flex-direction: row;
}
</style>
