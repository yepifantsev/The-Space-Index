<script setup lang="ts">
import { computed } from 'vue'
import PanelCard from './PanelCard.vue'
import {
  formatEasternNavigation,
  azimuthToCompass,
} from '../../utils/panel-helpers'
import type {
  FormattedEclipsesData,
  LocalLunarEclipseItem,
} from '../../formatters/eclipses.formatter'
import type { PanelSource } from './MetricPanel.vue'

const props = defineProps<{
  source: PanelSource<FormattedEclipsesData>
}>()

const eclipses = computed(() =>
  Array.isArray(props.source.data?.lunar) ? props.source.data.lunar : [],
)

function formatKind(kind: LocalLunarEclipseItem['kind']): string {
  return `${kind.charAt(0).toUpperCase()}${kind.slice(1)} Lunar Eclipse`
}

function visibilityNote(eclipse: LocalLunarEclipseItem): string {
  if (eclipse.visibleAtStart && eclipse.visibleAtMax && eclipse.visibleAtEnd) {
    return 'Entire eclipse visible above horizon'
  }
  const parts: string[] = []
  if (eclipse.visibleAtStart) parts.push('start')
  if (eclipse.visibleAtMax) parts.push('max')
  if (eclipse.visibleAtEnd) parts.push('end')
  return parts.length > 0 ? `Visible at ${parts.join(', ')}` : 'Low on horizon'
}
</script>

<template>
  <PanelCard
    :id="source.name"
    title="Lunar Eclipses"
    :updated-at="source.updatedAt"
    :attribution="source.attribution"
  >
    <div v-if="source.data == null" class="muted">Data not available yet.</div>
    <div v-else-if="eclipses.length === 0" class="muted">
      No upcoming local lunar eclipses found.
    </div>
    <div v-else class="planet-observation">
      <div
        v-for="(eclipse, idx) in eclipses"
        :key="eclipse.max"
        :class="idx > 0 ? 'mt-1' : ''"
      >
        <div class="moon-summary">
          <span class="moon-glyph" role="img" :aria-label="formatKind(eclipse.kind)">
            {{ eclipse.kind === 'total' ? '🌑' : eclipse.kind === 'partial' ? '🌗' : '🌕' }}
          </span>
          <div>
            <strong>{{ formatKind(eclipse.kind) }}</strong>
            <div class="muted">
              Obscuration: {{ eclipse.obscuration.toFixed(1) }}% · Peak Alt {{ eclipse.peakMoonAltitudeDeg.toFixed(1) }}° ({{ azimuthToCompass(eclipse.peakMoonAzimuthDeg) }})
            </div>
            <div class="muted">{{ visibilityNote(eclipse) }}</div>
          </div>
        </div>

        <div class="planet-observation-metrics">
          <div>Penumbral begins</div>
          <div><strong>{{ formatEasternNavigation(eclipse.penumbralBegin) }}</strong></div>

          <template v-if="eclipse.partialBegin">
            <div>Partial begins</div>
            <div><strong>{{ formatEasternNavigation(eclipse.partialBegin) }}</strong></div>
          </template>

          <template v-if="eclipse.totalBegin">
            <div>Totality begins</div>
            <div><strong>{{ formatEasternNavigation(eclipse.totalBegin) }}</strong></div>
          </template>

          <div>Maximum</div>
          <div><strong>{{ formatEasternNavigation(eclipse.max) }}</strong></div>

          <template v-if="eclipse.totalEnd">
            <div>Totality ends</div>
            <div><strong>{{ formatEasternNavigation(eclipse.totalEnd) }}</strong></div>
          </template>

          <template v-if="eclipse.partialEnd">
            <div>Partial ends</div>
            <div><strong>{{ formatEasternNavigation(eclipse.partialEnd) }}</strong></div>
          </template>

          <div>Penumbral ends</div>
          <div><strong>{{ formatEasternNavigation(eclipse.penumbralEnd) }}</strong></div>
        </div>
      </div>
    </div>
  </PanelCard>
</template>
