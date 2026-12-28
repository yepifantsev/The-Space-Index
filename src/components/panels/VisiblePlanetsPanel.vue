<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import PanelCard from './PanelCard.vue'
import type { PanelSource } from './MetricPanel.vue'
import { computeVisiblePlanets } from '../../formatters/visible-planets.formatter'
import { reactiveObserverLocation } from '../../composables/use-observer-location'

defineProps<{
  source: PanelSource
}>()

const now = ref(new Date())
let timer: number | null = null
const planets = computed(() =>
  computeVisiblePlanets(reactiveObserverLocation, now.value).planets,
)

function formatObserverTime(value: string | null): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat(undefined, {
    timeZone: reactiveObserverLocation.timeZone,
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
}

onMounted(() => {
  timer = window.setInterval(() => {
    now.value = new Date()
  }, 60 * 1000)
})

onUnmounted(() => {
  if (timer != null) window.clearInterval(timer)
})
</script>

<template>
  <PanelCard
    :id="source.name"
    :title="source.title"
    :updated-at="source.updatedAt"
    :attribution="source.attribution"
  >
    <div class="dense-card-content">
      <table class="planet-table">
        <thead>
          <tr>
            <th scope="col"> </th>
            <th scope="col">Rise</th>
            <th scope="col">Transit</th>
            <th scope="col">Set</th>
            <th scope="col"><em>m</em></th>
            <th scope="col">Where</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="planet in planets"
            :key="planet.name"
            :class="{ 'planet-row-muted': !planet.aboveHorizon }"
          >
            <td>
              <span
                class="planet-icon"
                role="img"
                :aria-label="planet.name"
              >
                {{ planet.icon }}
              </span>
            </td>
            <td>{{ formatObserverTime(planet.rise) }}</td>
            <td>{{ formatObserverTime(planet.maximumElevationTime) }}</td>
            <td>{{ formatObserverTime(planet.set) }}</td>
            <td>
              <strong>
                {{
                  planet.apparentMagnitude == null
                    ? '—'
                    : Number.isFinite(planet.apparentMagnitude)
                      ? planet.apparentMagnitude.toFixed(1)
                      : '—'
                }}
              </strong>
            </td>
            <td>{{ planet.constellation ?? '—' }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </PanelCard>
</template>
