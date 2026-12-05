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
        </defs>
        <g :transform="ringTransform">
          <ellipse cx="90" cy="63" rx="60" :ry="ringMinorRadius" fill="#c6ad79" opacity="0.58" />
          <ellipse cx="90" cy="63" rx="43" :ry="ringMinorRadius * 0.62" fill="#151a2d" opacity="0.96" />
        </g>
        <circle cx="90" cy="63" r="23" fill="url(#saturn-disk-shade)" />
        <g clip-path="url(#saturn-disk-clip)" :transform="`rotate(${observation.northPolePositionAngleDeg} 90 63)`">
          <path d="M 61 54 Q 90 57 119 54" stroke="#f2dfa9" stroke-width="5" opacity="0.75" />
          <path d="M 61 68 Q 90 71 119 68" stroke="#927448" stroke-width="5" opacity="0.72" />
        </g>
        <circle cx="90" cy="63" r="23" fill="none" stroke="#f1d9a8" stroke-width="1" />
        <text x="90" y="119" text-anchor="middle" class="planet-illustration-caption">
          North-pole angle {{ observation.northPolePositionAngleDeg.toFixed(1) }}°
        </text>
      </svg>

      <div class="planet-observation-metrics">
        <div>Apparent diameter <strong>{{ observation.angularDiameterArcsec.toFixed(2) }}″</strong></div>
        <div>Earth distance <strong>{{ observation.distanceAu.toFixed(3) }} AU</strong></div>
        <div>Ring opening <strong>{{ observation.ringOpeningAngleDeg.toFixed(1) }}°</strong></div>
        <div>North-pole position angle <strong>{{ observation.northPolePositionAngleDeg.toFixed(1) }}°</strong></div>
      </div>

      <SatellitePositionChart :moons="observation.moons" planet-name="Saturn" />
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
  flex-direction: column;
}
</style>
