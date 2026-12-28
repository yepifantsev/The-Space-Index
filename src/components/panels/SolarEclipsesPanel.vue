<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import PanelCard from './PanelCard.vue'
import {
  formatObserverDateTime,
  azimuthToCompass,
} from '../../utils/panel-helpers'
import type {
  FormattedEclipsesData,
  LocalSolarEclipseItem,
} from '../../formatters/eclipses.formatter'
import type { PanelSource } from './MetricPanel.vue'
import { METRIC_COLORS } from '../../constants/metric-chart'
import { reactiveObserverLocation } from '../../composables/use-observer-location'

const props = defineProps<{
  source: PanelSource<FormattedEclipsesData>
}>()

const eclipses = computed(() =>
  Array.isArray(props.source.data?.solar) ? props.source.data.solar : [],
)

const selectedIndex = ref(0)

watch(eclipses, (list) => {
  if (selectedIndex.value >= list.length) selectedIndex.value = 0
})

const currentEclipse = computed<LocalSolarEclipseItem | null>(
  () => eclipses.value[selectedIndex.value] ?? null,
)

const SVG_SIZE = 136
const CENTER = SVG_SIZE / 2
const SUN_RADIUS = 24

function toSvgX(xSolarRadii: number): number {
  return CENTER + xSolarRadii * SUN_RADIUS
}

function toSvgY(ySolarRadii: number): number {
  return CENTER - ySolarRadii * SUN_RADIUS
}

const geometry = computed(() => {
  const eclipse = currentEclipse.value
  if (!eclipse) return null
  const path = Array.isArray(eclipse.path) ? eclipse.path : []
  const maxPoint = path.find((pt) => pt.label === 'max') ?? path[0]
  const startPoint = path[0]

  return {
    moonMaxCx: maxPoint ? toSvgX(maxPoint.xSolarRadii) : CENTER,
    moonMaxCy: maxPoint ? toSvgY(maxPoint.ySolarRadii) : CENTER,
    moonRadius: SUN_RADIUS * eclipse.moonToSunRadiusRatio,
    startX: startPoint ? toSvgX(startPoint.xSolarRadii) : CENTER,
    startY: startPoint ? toSvgY(startPoint.ySolarRadii) : CENTER,
    polylinePoints: path
      .map((pt) => `${toSvgX(pt.xSolarRadii).toFixed(1)},${toSvgY(pt.ySolarRadii).toFixed(1)}`)
      .join(' '),
  }
})

function formatKind(kind: LocalSolarEclipseItem['kind']): string {
  return `${kind.charAt(0).toUpperCase()}${kind.slice(1)} Solar Eclipse`
}

function formatEclipseDate(iso: string): string {
  const parsed = Date.parse(iso)
  if (!Number.isFinite(parsed)) return ''
  return new Intl.DateTimeFormat('en-US', {
    timeZone: reactiveObserverLocation.timeZone,
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(parsed))
}
</script>

<template>
  <PanelCard
    :id="source.name"
    title="Solar Eclipses"
    :updated-at="source.updatedAt"
    :attribution="source.attribution"
  >
    <div v-if="source.data == null" class="muted">Data not available yet.</div>
    <div v-else-if="!currentEclipse || !geometry" class="muted">
      No upcoming local solar eclipses found.
    </div>
    <div v-else class="planet-observation">
      <div class="night-chart-controls mt-05">
        <button
          type="button"
          class="night-chart-nav"
          aria-label="Previous solar eclipse"
          :disabled="selectedIndex === 0"
          @click="selectedIndex -= 1"
        >
          ‹
        </button>
        <div class="night-chart-range">
          {{ formatEclipseDate(currentEclipse.max) }} ({{ selectedIndex + 1 }} of {{ eclipses.length }})
        </div>
        <button
          type="button"
          class="night-chart-nav"
          aria-label="Next solar eclipse"
          :disabled="selectedIndex >= eclipses.length - 1"
          @click="selectedIndex += 1"
        >
          ›
        </button>
      </div>

      <div class="eclipse-summary">
        <svg
          :width="SVG_SIZE"
          :height="SVG_SIZE"
          :viewBox="`0 0 ${SVG_SIZE} ${SVG_SIZE}`"
          role="img"
          :aria-label="`${formatKind(currentEclipse.kind)} path diagram`"
        >
          <defs>
            <marker
              id="solar-eclipse-arrow"
              markerWidth="6"
              markerHeight="6"
              refX="5"
              refY="3"
              orient="auto"
            >
              <path d="M0,0 L6,3 L0,6 Z" :fill="METRIC_COLORS.gray" />
            </marker>
          </defs>

          <line
            :x1="CENTER"
            y1="6"
            :x2="CENTER"
            :y2="SVG_SIZE - 6"
            stroke="currentColor"
            stroke-opacity="0.15"
            stroke-dasharray="2 2"
          />
          <line
            x1="6"
            :y1="CENTER"
            :x2="SVG_SIZE - 6"
            :y2="CENTER"
            stroke="currentColor"
            stroke-opacity="0.15"
            stroke-dasharray="2 2"
          />

          <circle
            :cx="CENTER"
            :cy="CENTER"
            :r="SUN_RADIUS"
            :fill="METRIC_COLORS.sunEclipse"
            fill-opacity="0.88"
          />

          <circle
            :cx="geometry.moonMaxCx"
            :cy="geometry.moonMaxCy"
            :r="geometry.moonRadius"
            :fill="METRIC_COLORS.dark"
            :stroke="METRIC_COLORS.panel" 
            stroke-width="0.75"
          />

          <polyline
            v-if="geometry.polylinePoints"
            :points="geometry.polylinePoints"
            fill="none"
            :stroke="METRIC_COLORS.gray"
            stroke-width="1.25"
            stroke-dasharray="3 2"
            marker-end="url(#solar-eclipse-arrow)"
          />

          <circle
            v-if="geometry.polylinePoints"
            :cx="geometry.startX"
            :cy="geometry.startY"
            r="2.2"
            :fill="METRIC_COLORS.gray"
          />
        </svg>

        <div>
          <strong>{{ formatKind(currentEclipse.kind) }}</strong>
          <div class="muted">
            Obscuration: {{ currentEclipse.obscurationPct.toFixed(1) }}%
          </div>
          <div class="muted">
            Peak Alt: {{ currentEclipse.peakSunAltitudeDeg.toFixed(1) }}° ({{ azimuthToCompass(currentEclipse.peakSunAzimuthDeg) }})
          </div>
          <div class="muted">
            Direction: {{ currentEclipse.pathAngleDeg.toFixed(0) }}° from horizon
          </div>
        </div>
      </div>

      <div class="planet-observation-metrics">
        <div>Start</div>
        <div><strong>{{ formatObserverDateTime(currentEclipse.start) }}</strong></div>

        <template v-if="currentEclipse.totalBegin">
          <div>{{ currentEclipse.kind === 'annular' ? 'Annularity begins' : 'Totality begins' }}</div>
          <div><strong>{{ formatObserverDateTime(currentEclipse.totalBegin) }}</strong></div>
        </template>

        <div>Maximum</div>
        <div><strong>{{ formatObserverDateTime(currentEclipse.max) }}</strong></div>

        <template v-if="currentEclipse.totalEnd">
          <div>{{ currentEclipse.kind === 'annular' ? 'Annularity ends' : 'Totality ends' }}</div>
          <div><strong>{{ formatObserverDateTime(currentEclipse.totalEnd) }}</strong></div>
        </template>

        <div>End</div>
        <div><strong>{{ formatObserverDateTime(currentEclipse.end) }}</strong></div>
      </div>
    </div>
  </PanelCard>
</template>
