<script setup lang="ts">
import { computed } from 'vue'
import PanelCard from './PanelCard.vue'
import SatellitePositionChart from './SatellitePositionChart.vue'
import type { PanelSource } from './MetricPanel.vue'
import type { JupiterObservation } from '../../formatters/planet-observations.formatter'

const props = defineProps<{
  source: PanelSource<JupiterObservation>
}>()

function isJupiterObservation(value: unknown): value is JupiterObservation {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const record = value as Record<string, unknown>
  const grs = record.greatRedSpot
  return Array.isArray(record.moons) && Boolean(grs) && typeof grs === 'object'
}

const observation = computed(() =>
  isJupiterObservation(props.source.data) ? props.source.data : null,
)
const featureTransform = computed(() => {
  const angle = observation.value?.northPolePositionAngleDeg ?? 0
  return `rotate(${angle} 90 64)`
})

function grsStyle(): Record<string, string> {
  const grs = observation.value?.greatRedSpot
  if (!grs) return {}
  const longitudeOffset = grs.longitudeFromMeridianDeg * Math.PI / 180
  const foreshortening = Math.abs(Math.cos(longitudeOffset))
  return {
    cx: String(90 + grs.x * 43),
    cy: String(64 - grs.y * 43),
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
            <circle cx="90" cy="64" r="43" />
          </clipPath>
          <radialGradient id="jupiter-disk-shade" cx="38%" cy="35%">
            <stop offset="0%" stop-color="#dfbc83" />
            <stop offset="100%" stop-color="#8f6348" />
          </radialGradient>
        </defs>
        <circle cx="90" cy="64" r="43" fill="url(#jupiter-disk-shade)" />
        <g clip-path="url(#jupiter-disk-clip)" :transform="featureTransform">
          <path d="M 38 39 Q 90 44 142 39" stroke="#f0d7ae" stroke-width="9" opacity="0.82" />
          <path d="M 35 52 Q 90 57 145 52" stroke="#9e684c" stroke-width="8" opacity="0.92" />
          <path d="M 33 65 Q 90 69 147 65" stroke="#d7a977" stroke-width="9" opacity="0.9" />
          <path d="M 36 78 Q 90 82 144 78" stroke="#875740" stroke-width="8" opacity="0.85" />
          <path d="M 42 91 Q 90 94 138 91" stroke="#e0bf91" stroke-width="8" opacity="0.85" />
          <ellipse
            v-if="observation.greatRedSpot.visible"
            v-bind="grsStyle()"
            ry="3.5"
            fill="#bd5c42"
            stroke="#e29a70"
            stroke-width="1"
          />
        </g>
        <circle cx="90" cy="64" r="43" fill="none" stroke="#e9cfaa" stroke-width="1" />
        <text x="90" y="121" text-anchor="middle" class="planet-illustration-caption">
          North-pole angle {{ observation.northPolePositionAngleDeg.toFixed(1) }}°
        </text>
      </svg>

      <div class="planet-observation-metrics">
        <div>Apparent diameter <strong>{{ observation.angularDiameterArcsec.toFixed(2) }}″</strong></div>
        <div>Earth distance <strong>{{ observation.distanceAu.toFixed(3) }} AU</strong></div>
        <div>
          Great Red Spot
          <strong>
            {{ observation.greatRedSpot.visible ? 'visible' : 'far side' }}
            · {{ observation.greatRedSpot.longitudeDeg.toFixed(1) }}° System II
          </strong>
        </div>
        <div>
          Spot from central meridian
          <strong>{{ observation.greatRedSpot.longitudeFromMeridianDeg.toFixed(1) }}°</strong>
        </div>
      </div>

      <SatellitePositionChart :moons="observation.moons" planet-name="Jupiter" />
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
