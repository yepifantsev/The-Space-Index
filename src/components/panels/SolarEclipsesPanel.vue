<script setup lang="ts">
import { computed } from 'vue'
import PanelCard from './PanelCard.vue'
import {
  formatEasternNavigation,
  azimuthToCompass,
} from '../../utils/panel-helpers'
import type {
  FormattedEclipsesData,
  LocalSolarEclipseItem,
} from '../../formatters/eclipses.formatter'
import type { PanelSource } from './MetricPanel.vue'

const props = defineProps<{
  source: PanelSource<FormattedEclipsesData>
}>()

const eclipses = computed(() =>
  Array.isArray(props.source.data?.solar) ? props.source.data.solar : [],
)

const SVG_SIZE = 120
const CENTER = SVG_SIZE / 2
const SUN_RADIUS = 22

function toSvgX(xSolarRadii: number): number {
  return CENTER + xSolarRadii * SUN_RADIUS
}

function toSvgY(ySolarRadii: number): number {
  // Invert Y because SVG Y increases downward while +ySolarRadii points toward zenith
  return CENTER - ySolarRadii * SUN_RADIUS
}

function buildChartGeometry(eclipse: LocalSolarEclipseItem) {
  const maxPoint = eclipse.path.find((pt) => pt.label === 'max') ?? eclipse.path[0]
  const startPoint = eclipse.path[0]
  const endPoint = eclipse.path[eclipse.path.length - 1]

  const polylinePoints = eclipse.path
    .map((pt) => `${toSvgX(pt.xSolarRadii).toFixed(1)},${toSvgY(pt.ySolarRadii).toFixed(1)}`)
    .join(' ')

  return {
    moonMaxCx: maxPoint ? toSvgX(maxPoint.xSolarRadii) : CENTER,
    moonMaxCy: maxPoint ? toSvgY(maxPoint.ySolarRadii) : CENTER,
    moonRadius: SUN_RADIUS * eclipse.moonToSunRadiusRatio,
    startX: startPoint ? toSvgX(startPoint.xSolarRadii) : CENTER,
    startY: startPoint ? toSvgY(startPoint.ySolarRadii) : CENTER,
    endX: endPoint ? toSvgX(endPoint.xSolarRadii) : CENTER,
    endY: endPoint ? toSvgY(endPoint.ySolarRadii) : CENTER,
    polylinePoints,
  }
}

function formatKind(kind: LocalSolarEclipseItem['kind']): string {
  return `${kind.charAt(0).toUpperCase()}${kind.slice(1)} Solar Eclipse`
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
    <div v-else-if="eclipses.length === 0" class="muted">
      No upcoming local solar eclipses found.
    </div>
    <div v-else class="planet-observation">
      <div
        v-for="(eclipse, idx) in eclipses"
        :key="eclipse.max"
        :class="idx > 0 ? 'mt-1' : ''"
      >
        <div class="moon-summary">
          <svg
            :width="SVG_SIZE"
            :height="SVG_SIZE"
            :viewBox="`0 0 ${SVG_SIZE} ${SVG_SIZE}`"
            role="img"
            :aria-label="`${formatKind(eclipse.kind)} path diagram`"
          >
            <defs>
              <marker
                :id="`solar-arrow-${idx}`"
                markerWidth="6"
                markerHeight="6"
                refX="5"
                refY="3"
                orient="auto"
              >
                <path d="M0,0 L6,3 L0,6 Z" fill="currentColor" />
              </marker>
            </defs>

            <!-- Horizon orientation reference lines -->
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

            <!-- Sun disk -->
            <circle
              :cx="CENTER"
              :cy="CENTER"
              :r="SUN_RADIUS"
              fill="#f59e0b"
              fill-opacity="0.85"
            />

            <!-- Moon silhouette at maximum eclipse -->
            <circle
              :cx="buildChartGeometry(eclipse).moonMaxCx"
              :cy="buildChartGeometry(eclipse).moonMaxCy"
              :r="buildChartGeometry(eclipse).moonRadius"
              fill="#111827"
              stroke="#e5e7eb"
              stroke-width="0.75"
            />

            <!-- Moon path across Sun from start to end -->
            <polyline
              :points="buildChartGeometry(eclipse).polylinePoints"
              fill="none"
              stroke="currentColor"
              stroke-width="1.25"
              stroke-dasharray="3 2"
              :marker-end="`url(#solar-arrow-${idx})`"
            />

            <!-- Start contact marker -->
            <circle
              :cx="buildChartGeometry(eclipse).startX"
              :cy="buildChartGeometry(eclipse).startY"
              r="2.2"
              fill="currentColor"
            />
          </svg>

          <div>
            <strong>{{ formatKind(eclipse.kind) }}</strong>
            <div class="muted">
              Obscuration: {{ eclipse.obscurationPct.toFixed(1) }}% · Alt {{ eclipse.peakSunAltitudeDeg.toFixed(1) }}° ({{ azimuthToCompass(eclipse.peakSunAzimuthDeg) }})
            </div>
            <div class="muted">
              Direction: {{ eclipse.pathAngleDeg.toFixed(0) }}° from horizon
            </div>
          </div>
        </div>

        <div class="planet-observation-metrics">
          <div>Start</div>
          <div><strong>{{ formatEasternNavigation(eclipse.start) }}</strong></div>

          <template v-if="eclipse.totalBegin">
            <div>{{ eclipse.kind === 'annular' ? 'Annularity begins' : 'Totality begins' }}</div>
            <div><strong>{{ formatEasternNavigation(eclipse.totalBegin) }}</strong></div>
          </template>

          <div>Maximum</div>
          <div><strong>{{ formatEasternNavigation(eclipse.max) }}</strong></div>

          <template v-if="eclipse.totalEnd">
            <div>{{ eclipse.kind === 'annular' ? 'Annularity ends' : 'Totality ends' }}</div>
            <div><strong>{{ formatEasternNavigation(eclipse.totalEnd) }}</strong></div>
          </template>

          <div>End</div>
          <div><strong>{{ formatEasternNavigation(eclipse.end) }}</strong></div>
        </div>
      </div>
    </div>
  </PanelCard>
</template>
