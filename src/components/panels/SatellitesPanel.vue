<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import PanelCard from './PanelCard.vue'
import PanelEmptyState from './PanelEmptyState.vue'
import { formatLocationNavigation } from '../../utils/panel-helpers'
import type { PanelSource } from './MetricPanel.vue'
import {
  isFormattedSatellitesData,
  isSatellitesRawPayload,
  type FormattedSatellitesData,
} from '../../formatters/satellites.formatter'
import { reactiveObserverLocation } from '../../composables/use-observer-location'

const props = defineProps<{
  source: PanelSource<FormattedSatellitesData>
}>()

const currentData = ref(props.source.data ?? null)
const calculationPending = ref(false)
const calculationError = ref('')
let timer: number | null = null
let calculationWorker: Worker | null = null
let calculationId = 0

function requestPassCalculation(): void {
  if (props.source.rawData == null) {
    currentData.value = props.source.data ?? null
    calculationPending.value = false
    return
  }
  if (!isSatellitesRawPayload(props.source.rawData)) {
    throw new TypeError('Unexpected raw satellite data')
  }
  if (!calculationWorker) return

  calculationId += 1
  calculationPending.value = true
  calculationError.value = ''
  calculationWorker.postMessage({
    id: calculationId,
    raw: props.source.rawData,
    observer: {
      lat: reactiveObserverLocation.lat,
      lon: reactiveObserverLocation.lon,
    },
    now: Date.now(),
  })
}

watch(
  () => [reactiveObserverLocation.lat, reactiveObserverLocation.lon],
  requestPassCalculation,
)

watch(() => props.source.rawData, requestPassCalculation)

const satellites = computed(() =>
  [...(currentData.value?.satellites ?? [])].sort((a, b) => {
    const aTime = a.nextPass ? Date.parse(a.nextPass.time) : Number.POSITIVE_INFINITY
    const bTime = b.nextPass ? Date.parse(b.nextPass.time) : Number.POSITIVE_INFINITY
    if (Number.isNaN(aTime)) return 1
    if (Number.isNaN(bTime)) return -1
    return aTime - bTime
  }),
)

onMounted(() => {
  if (props.source.rawData != null) {
    calculationWorker = new Worker(
      new URL('../../workers/satellite-passes.worker.ts', import.meta.url),
      { type: 'module' },
    )
    calculationWorker.addEventListener('message', (event: MessageEvent<unknown>) => {
      if (typeof event.data !== 'object' || event.data === null) return
      const result = event.data as Record<string, unknown>
      if (result.id !== calculationId) return
      if (typeof result.error === 'string') {
        calculationError.value = result.error
        calculationPending.value = false
        console.error('Unable to recalculate satellite passes:', result.error)
        return
      }
      if (!isFormattedSatellitesData(result.data)) {
        calculationError.value = 'Satellite pass calculation returned invalid data.'
        calculationPending.value = false
        console.error(calculationError.value)
        return
      }
      currentData.value = result.data
      calculationPending.value = false
    })
    calculationWorker.addEventListener('error', (event) => {
      calculationError.value = event.message || 'Satellite calculation worker failed.'
      calculationPending.value = false
      console.error('Unable to recalculate satellite passes:', calculationError.value)
    })
    requestPassCalculation()
  }
  timer = window.setInterval(requestPassCalculation, 60 * 1000)
})

onUnmounted(() => {
  if (timer != null) window.clearInterval(timer)
  calculationWorker?.terminate()
})

function displayName(name: unknown): string {
  const base = typeof name === 'string' ? name : 'Unknown'
  return typeof name === 'string' && /^((CSS|ISS)(?:\s|$))/i.test(name) ? `${base} ⭐ ` : base
}
</script>

<template>
  <PanelCard
    :id="source.name"
    :title="source.title"
    :updated-at="source.updatedAt"
    :attribution="source.attribution"
  >
    <PanelEmptyState v-if="currentData == null" />
    <div v-else>
      <p v-if="calculationPending" class="muted" role="status">Updating satellite passes…</p>
      <p v-if="calculationError" class="muted" role="alert">{{ calculationError }}</p>
      <ul class="satellite-list">
        <li
          v-for="satellite in satellites"
          :key="satellite.noradId"
          :class="`satellite-item${(satellite.nextPass?.maxAltitude ?? Infinity) < 30 ? ' satellite-row-muted' : ''}`"
        >
          <strong>{{ displayName(satellite.name) }}</strong>
          <span v-if="satellite.nextPass" class="satellite-details">
            Next pass: {{ formatLocationNavigation(satellite.nextPass.time, reactiveObserverLocation.timeZone) }}
            · {{ typeof satellite.nextPass.maxAltitude === 'number' && Number.isFinite(satellite.nextPass.maxAltitude) ? satellite.nextPass.maxAltitude.toFixed(0) : '—' }}°
            · {{ typeof satellite.nextPass.direction === 'string' ? satellite.nextPass.direction : '—' }}
          </span>
        </li>
      </ul>
    </div>
  </PanelCard>
</template>
