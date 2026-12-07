<script setup lang="ts">
import { computed } from 'vue'
import PanelCard from './PanelCard.vue'
import PanelEmptyState from './PanelEmptyState.vue'
import { formatLocationNavigation } from '../../utils/panel-helpers'
import type { PanelSource } from './MetricPanel.vue'

export interface SatelliteNextPass {
  time: string
  maxAltitude?: number | null
  direction?: string | null
}

export interface SatelliteItem {
  name: string
  nextPass?: SatelliteNextPass | null
}

export interface SatellitesPanelData {
  satellites?: SatelliteItem[]
}

const props = defineProps<{
  source: PanelSource<SatellitesPanelData>
}>()

const satellites = computed(() =>
  [...(props.source.data?.satellites ?? [])].sort((a, b) => {
    const aTime = a.nextPass ? Date.parse(a.nextPass.time) : Number.POSITIVE_INFINITY
    const bTime = b.nextPass ? Date.parse(b.nextPass.time) : Number.POSITIVE_INFINITY
    if (Number.isNaN(aTime)) return 1
    if (Number.isNaN(bTime)) return -1
    return aTime - bTime
  }),
)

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
    <PanelEmptyState v-if="source.data == null" />
    <ul v-else class="satellite-list">
      <li
        v-for="satellite in satellites"
        :key="satellite.name"
        :class="`satellite-item${(satellite.nextPass?.maxAltitude ?? Infinity) < 30 ? ' satellite-row-muted' : ''}`"
      >
        <strong>{{ displayName(satellite.name) }}</strong>
        <span v-if="satellite.nextPass" class="satellite-details">
          Next pass: {{ formatLocationNavigation(satellite.nextPass.time) }}
          · {{ typeof satellite.nextPass.maxAltitude === 'number' && Number.isFinite(satellite.nextPass.maxAltitude) ? satellite.nextPass.maxAltitude.toFixed(0) : '—' }}°
          · {{ typeof satellite.nextPass.direction === 'string' ? satellite.nextPass.direction : '—' }}
        </span>
      </li>
    </ul>
  </PanelCard>
</template>
