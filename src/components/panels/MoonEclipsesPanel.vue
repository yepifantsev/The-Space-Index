<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import PanelCard from './PanelCard.vue'
import {
  formatObserverDateTime,
  azimuthToCompass,
} from '../../utils/panel-helpers'
import type {
  FormattedEclipsesData,
  LocalLunarEclipseItem,
} from '../../formatters/eclipses.formatter'
import type { PanelSource } from './MetricPanel.vue'
import { METRIC_COLORS } from '../../constants/metric-chart'
import { reactiveObserverLocation } from '../../composables/use-observer-location'

const props = defineProps<{
  source: PanelSource<FormattedEclipsesData>
}>()

const eclipses = computed(() =>
  Array.isArray(props.source.data?.lunar) ? props.source.data.lunar : [],
)

const selectedIndex = ref(0)

watch(eclipses, (list) => {
  if (selectedIndex.value >= list.length) selectedIndex.value = 0
})

const currentEclipse = computed<LocalLunarEclipseItem | null>(
  () => eclipses.value[selectedIndex.value] ?? null,
)

const SVG_SIZE = 136
const CENTER = SVG_SIZE / 2
const MOON_RADIUS = 24

const geometry = computed(() => {
  const eclipse = currentEclipse.value
  if (!eclipse) return null

  const path = Array.isArray(eclipse.path) ? eclipse.path : []
  const maxPoint = path.find((pt) => pt.label === 'max') ?? path[0]
  const startPoint = path[0]
  const endPoint = path[path.length - 1]

  const shadowMaxCx = maxPoint ? CENTER + maxPoint.xMoonRadii * MOON_RADIUS : CENTER
  const shadowMaxCy = maxPoint ? CENTER - maxPoint.yMoonRadii * MOON_RADIUS : CENTER

  // Radial unit vector from Earth's shadow center through the Moon's center at maximum eclipse
  const rawRx = CENTER - shadowMaxCx
  const rawRy = CENTER - shadowMaxCy
  const rLen = Math.hypot(rawRx, rawRy) || 1
  const rx = rawRx / rLen
  const ry = rawRy / rLen

  // Overall Moon motion direction across the shadow (start -> end) to pick arrow direction
  const motionX = startPoint && endPoint ? -(endPoint.xMoonRadii - startPoint.xMoonRadii) : 1
  const motionY = startPoint && endPoint ? endPoint.yMoonRadii - startPoint.yMoonRadii : 0

  // Strict 90° tangent to the radial line, oriented in the direction of Moon travel
  const perp1X = -ry
  const perp1Y = rx
  const sign = perp1X * motionX + perp1Y * motionY >= 0 ? 1 : -1
  const ux = perp1X * sign
  const uy = perp1Y * sign

  // Anchor the curve midpoint just outside the Moon's bright limb along the radial centerline
  const clearance = MOON_RADIUS + 7
  const halfLength = MOON_RADIUS + 4
  const midX = CENTER + rx * clearance
  const midY = CENTER + ry * clearance

  const x1 = midX - ux * halfLength
  const y1 = midY - uy * halfLength
  const x2 = midX + ux * halfLength
  const y2 = midY + uy * halfLength

  // True physical bow along the radial axis (rx, ry) from start -> max -> end
  const toMoonSvg = (pt: typeof maxPoint) => ({
    x: -(pt?.xMoonRadii ?? 0) * MOON_RADIUS,
    y: (pt?.yMoonRadii ?? 0) * MOON_RADIUS,
  })
  const sPt = toMoonSvg(startPoint)
  const mPt = toMoonSvg(maxPoint)
  const ePt = toMoonSvg(endPoint)

  // Chord midpoint minus true peak position, projected onto radial vector (rx, ry)
  const chordMidX = (sPt.x + ePt.x) / 2
  const chordMidY = (sPt.y + ePt.y) / 2
  const rawBow = (mPt.x - chordMidX) * rx + (mPt.y - chordMidY) * ry

  // Clamp bow to a gentle ±3.5px so it stays subtle and never collides with the Moon disk
  const sagitta = Math.max(-3.5, Math.min(3.5, rawBow * 0.35))
  const ctrlX = midX + rx * (sagitta * 2)
  const ctrlY = midY + ry * (sagitta * 2)

  return {
    shadowMaxCx,
    shadowMaxCy,
    umbraRadius: MOON_RADIUS * (eclipse.umbraToMoonRadiusRatio ?? 2.6),
    penumbraRadius: MOON_RADIUS * (eclipse.penumbraToMoonRadiusRatio ?? 4.6),
    curvePath: `M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`,
    startX: x1,
    startY: y1,
  }
})

function formatKind(kind: LocalLunarEclipseItem['kind']): string {
  return `${kind.charAt(0).toUpperCase()}${kind.slice(1)} Lunar Eclipse`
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

function visibilityNote(eclipse: LocalLunarEclipseItem): string {
  if (eclipse.visibleAtStart && eclipse.visibleAtMax && eclipse.visibleAtEnd) {
    return 'Entire eclipse visible'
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
    <div v-else-if="!currentEclipse || !geometry" class="muted">
      No upcoming local lunar eclipses found.
    </div>
    <div v-else class="planet-observation">
      <div class="night-chart-controls mt-05">
        <button
          type="button"
          class="night-chart-nav"
          aria-label="Previous lunar eclipse"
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
          aria-label="Next lunar eclipse"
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
          :aria-label="`${formatKind(currentEclipse.kind)} Earth shadow diagram`"
        >
          <defs>
            <marker
              id="lunar-eclipse-arrow"
              markerWidth="6"
              markerHeight="6"
              refX="5"
              refY="3"
              orient="auto"
            >
              <path d="M0,0 L6,3 L0,6 Z" :fill="METRIC_COLORS.gray" />
            </marker>
            <radialGradient id="umbra-gradient" cx="50%" cy="50%" r="50%">
              <stop offset="86%" :stop-color="`${METRIC_COLORS.earthUmbra}`" stop-opacity="1" />
              <stop offset="94%" :stop-color="`${METRIC_COLORS.earthUmbra}`" stop-opacity="0.55" />
              <stop offset="100%" :stop-color="`${METRIC_COLORS.earthUmbra}`" stop-opacity="0" />
            </radialGradient>
            <radialGradient id="penumbra-gradient" cx="50%" cy="50%" r="50%">
              <stop offset="86%" :stop-color="`${METRIC_COLORS.earthPenumbra}`" stop-opacity="1" />
              <stop offset="94%" :stop-color="`${METRIC_COLORS.earthPenumbra}`" stop-opacity="0.55" />
              <stop offset="100%" :stop-color="`${METRIC_COLORS.earthPenumbra}`" stop-opacity="0" />
            </radialGradient>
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

          <!-- Pale red Moon disk -->
          <circle
            :cx="CENTER"
            :cy="CENTER"
            :r="MOON_RADIUS"
            :fill="METRIC_COLORS.moonEclipse"
            fill-opacity="0.85"
          />

          <!-- Earth's outer penumbra cone (larger than SVG canvas, auto-clipped by viewBox) -->
          <circle
            :cx="geometry.shadowMaxCx"
            :cy="geometry.shadowMaxCy"
            :r="geometry.penumbraRadius"
            fill="url(#penumbra-gradient)"
            fill-opacity="0.35"
          />

          <!-- Earth's inner umbra cone (larger than SVG canvas, auto-clipped by viewBox) -->
          <circle
            :cx="geometry.shadowMaxCx"
            :cy="geometry.shadowMaxCy"
            :r="geometry.umbraRadius"
            fill="url(#umbra-gradient)"
            fill-opacity="0.72"
          />

          <!-- Moon subtly curved trajectory tangent to the Moon disk -->
          <path
            :d="geometry.curvePath"
            fill="none"
            :stroke="METRIC_COLORS.gray"
            stroke-width="1.4"
            stroke-dasharray="3 2"
            marker-end="url(#lunar-eclipse-arrow)"
          />
          <circle
            :cx="geometry.startX"
            :cy="geometry.startY"
            r="2.2"
            :fill="METRIC_COLORS.gray"
          />
        </svg>

        <div>
          <strong>{{ formatKind(currentEclipse.kind) }}</strong>
          <div class="muted">
            Obscuration: {{ currentEclipse.obscuration.toFixed(1) }}%
          </div>
          <div class="muted">
            Peak Alt: {{ currentEclipse.peakMoonAltitudeDeg.toFixed(1) }}° ({{ azimuthToCompass(currentEclipse.peakMoonAzimuthDeg) }})
          </div>
          <div class="muted">{{ visibilityNote(currentEclipse) }}</div>
        </div>
      </div>

      <div class="planet-observation-metrics">
        <div>Penumbral begins</div>
        <div><strong>{{ formatObserverDateTime(currentEclipse.penumbralBegin) }}</strong></div>

        <template v-if="currentEclipse.partialBegin">
          <div>Partial begins</div>
          <div><strong>{{ formatObserverDateTime(currentEclipse.partialBegin) }}</strong></div>
        </template>

        <template v-if="currentEclipse.totalBegin">
          <div>Totality begins</div>
          <div><strong>{{ formatObserverDateTime(currentEclipse.totalBegin) }}</strong></div>
        </template>

        <div>Maximum</div>
        <div><strong>{{ formatObserverDateTime(currentEclipse.max) }}</strong></div>

        <template v-if="currentEclipse.totalEnd">
          <div>Totality ends</div>
          <div><strong>{{ formatObserverDateTime(currentEclipse.totalEnd) }}</strong></div>
        </template>

        <template v-if="currentEclipse.partialEnd">
          <div>Partial ends</div>
          <div><strong>{{ formatObserverDateTime(currentEclipse.partialEnd) }}</strong></div>
        </template>

        <div>Penumbral ends</div>
        <div><strong>{{ formatObserverDateTime(currentEclipse.penumbralEnd) }}</strong></div>
      </div>
    </div>
  </PanelCard>
</template>
