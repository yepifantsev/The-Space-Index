<script setup lang="ts">
import { computed } from 'vue'
import PanelCard from './PanelCard.vue'
import SatellitePositionChart from './SatellitePositionChart.vue'
import type { PanelSource } from './MetricPanel.vue'
import type { SaturnObservation } from '../../formatters/planet-observations.formatter'

const MAX_SATURN_DIAMETER_ARCSEC = 20.1
const OBLATENESS_RATIO = 0.902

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
  return Math.max(0.8, 52 * Math.abs(Math.sin(opening * Math.PI / 180)))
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
            <ellipse cx="90" cy="63" rx="23" ry="20.75" />
          </clipPath>
          <!-- Split ring into back half (y <= 63) and front half (y >= 63) -->
          <clipPath id="saturn-ring-back-clip">
            <rect x="20" y="0" width="140" height="63" />
          </clipPath>
          <clipPath id="saturn-ring-front-clip">
            <rect x="20" y="63" width="140" height="65" />
          </clipPath>
          <!-- Cuts a true transparent inner gap so Saturn's globe shows cleanly through -->
          <mask id="saturn-ring-mask">
            <rect x="0" y="0" width="180" height="128" fill="black" />
            <ellipse cx="90" cy="63" rx="52" :ry="ringMinorRadius" fill="white" />
            <ellipse cx="90" cy="63" rx="34" :ry="ringMinorRadius * 0.65" fill="black" />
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
                rx="52"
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
                rx="23"
                ry="20.75"
                fill="url(#saturn-disk-shade)"
              />
              <g :transform="`translate(90, 63) scale(1, ${OBLATENESS_RATIO}) translate(-90, -63)`" fill="none">
                <path d="M 61 54 Q 90 57 119 54" stroke="#f2dfa9" stroke-width="5" opacity="0.75" />
                <path d="M 61 68 Q 90 71 119 68" stroke="#927448" stroke-width="5" opacity="0.72" />
              </g>
            </g>

            <!-- Limb fade overlay (+0.5px eliminates anti-aliasing fringe) -->
            <ellipse cx="90" cy="63" rx="23.5" ry="21.25" fill="url(#saturn-limb-fade)" />

            <!-- Front half of rings (in front of Saturn's globe) -->
            <g clip-path="url(#saturn-ring-front-clip)">
              <ellipse
                cx="90"
                cy="63"
                rx="52"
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
            rx="23"
            ry="20.75"
            fill="none"
            stroke="#ffffff"
            stroke-opacity="0.24"
            stroke-dasharray="2 3"
            stroke-width="0.75"
          />
          <ellipse
            cx="90"
            cy="63"
            rx="52"
            :ry="ringMinorRadius"
            fill="none"
            stroke="#ffffff"
            stroke-opacity="0.16"
            stroke-dasharray="2 3"
            stroke-width="0.75"
          />
        </g>

        <text x="12" y="114" class="perihelic-opposition-caption">Max D = 20.1″ · rings 45.6″ (perihelic opposition)</text>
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
  gap: 0.2rem 0.5rem;
}

.planet-observation-metrics > div {
  display: flex;
  flex-direction: column;
}
</style>
