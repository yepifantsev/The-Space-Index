  <script setup lang="ts">
import { computed, ref } from 'vue'
import ChartTooltip from './ChartTooltip.vue'
import {
  chartTooltipEvents,
  type ChartTooltipController,
  type TooltipRow,
} from '../../utils/panel-helpers'
import type { PlanetMoonPosition } from '../../formatters/planet-observations.formatter'

const MIN_MOON_RADIUS = 2.2
const MAX_MOON_RADIUS = 4.8
const BRIGHT_MAG = 4.5 // Ganymede / Io near opposition
const FAINT_MAG = 10.5 // Rhea / Tethys / Dione range


const props = withDefaults(defineProps<{
  moons: PlanetMoonPosition[]
  planetName: string
  positionTitle: string
  showMoonTooltips?: boolean
  eastOnLeft?: boolean
}>(), {
  showMoonTooltips: false,
  eastOnLeft: false,
})

const colors = ['#ffd166', '#8dd3ff', '#c4a7ff', '#ff9f80']
const tooltip = ref<InstanceType<typeof ChartTooltip> | null>(null)
const tooltipController: ChartTooltipController = {
  show: (event, rows, time, title) => tooltip.value?.show?.(event, rows, time, title),
  hide: () => tooltip.value?.hide?.(),
}

function moonRadius(magnitude?: number): number {
  if (typeof magnitude !== 'number' || !Number.isFinite(magnitude)) return 3.5
  const t = Math.max(0, Math.min(1, (FAINT_MAG - magnitude) / (FAINT_MAG - BRIGHT_MAG)))
  return Number((MIN_MOON_RADIUS + t * (MAX_MOON_RADIUS - MIN_MOON_RADIUS)).toFixed(2))
}

const plottedMoons = computed(() => {
  const maxDistance = Math.max(
    1,
    ...props.moons.map((moon) => Math.hypot(moon.xArcsec, moon.yArcsec)),
  )
  const scale = 136 / maxDistance
  const eastWestDirection = props.eastOnLeft ? -1 : 1
  return props.moons.map((moon, index) => ({
    ...moon,
    cx: 160 + eastWestDirection * moon.xArcsec * scale,
    cy: 62 - moon.yArcsec * scale,
    color: colors[index % colors.length],
    r: moonRadius(moon.magnitude),
  }))
})

function formatArcsec(value: number): string {
  return `${value.toFixed(1)}″`
}

function formatOffset(value: number, positive: string, negative: string): string {
  if (Math.abs(value) < 0.05) return '0.0″'
  return `${Math.abs(value).toFixed(1)}″ ${value > 0 ? positive : negative}`
}

function tooltipRows(moon: PlanetMoonPosition): TooltipRow[] {
  const separation = Math.hypot(moon.xArcsec, moon.yArcsec)
  const rows: TooltipRow[] = [
    { label: 'Distance from planet', value: formatArcsec(separation) },
    { label: 'East–West offset', value: formatOffset(moon.xArcsec, 'E', 'W') },
    { label: 'North–South offset', value: formatOffset(moon.yArcsec, 'N', 'S') },
  ]
  if (typeof moon.magnitude === 'number') {
    rows.push({ label: 'Magnitude', value: moon.magnitude.toFixed(1) })
  }
  return rows
}

function moonAriaLabel(moon: PlanetMoonPosition): string {
  return `${moon.name}: ${tooltipRows(moon).map((row) => `${row.label} ${row.value}`).join(', ')}`
}

function moonEvents(moon: PlanetMoonPosition) {
  return props.showMoonTooltips
    ? chartTooltipEvents(tooltipController, tooltipRows(moon), undefined, moon.name)
    : {}
}
</script>

<template>
  <div class="satellite-chart">
    <svg
      class="satellite-chart-svg"
      viewBox="0 0 320 124"
      role="img"
      :aria-label="`${planetName} moon positions, north up and east to the ${props.eastOnLeft ? 'left' : 'right'}`"
    >
      <line x1="20" y1="62" x2="300" y2="62" class="satellite-axis" />
      <line x1="160" y1="12" x2="160" y2="112" class="satellite-axis" />
      <g v-for="moon in plottedMoons" :key="moon.name">
        <circle
          :cx="moon.cx"
          :cy="moon.cy"
          :r="moon.r"
          :fill="moon.color"
          :opacity="moon.behindPlanet && moon.overlappingDisk ? 0.5 : 1"
          :class="{ 'satellite-marker-interactive': showMoonTooltips }"
          :tabindex="showMoonTooltips ? 0 : undefined"
          :role="showMoonTooltips ? 'img' : undefined"
          :aria-label="showMoonTooltips ? moonAriaLabel(moon) : undefined"
          v-on="moonEvents(moon)"
        >
          <title v-if="!showMoonTooltips">{{ moon.name }}</title>
        </circle>
      </g>
      <text x="15" y="60" class="satellite-axis-label">{{ props.eastOnLeft ? 'E' : 'W' }}</text>
      <text x="295" y="60" class="satellite-axis-label">{{ props.eastOnLeft ? 'W' : 'E' }}</text>
      <text x="162" y="13" class="satellite-axis-label">N</text>
      <text x="162" y="115" class="satellite-axis-label">S</text>
    </svg>
    <ul v-if="!showMoonTooltips" class="satellite-legend">
      <li v-for="moon in plottedMoons" :key="moon.name">
        <span class="satellite-dot" :style="{ backgroundColor: moon.color }"></span>
        <strong>{{ moon.name }}</strong>
        <span>{{ formatOffset(moon.xArcsec, 'E', 'W') }}</span>
        <span>{{ formatOffset(moon.yArcsec, 'N', 'S') }}</span>
        <span class="muted">
          {{
            moon.behindPlanet
              ? moon.overlappingDisk ? 'behind disk' : 'behind'
              : moon.overlappingDisk ? 'in front of disk' : 'in front'
          }}
        </span>
      </li>
    </ul>
    <p class="satellite-chart-note">Offsets are to scale within this diagram; not to the planet illustration.</p>
    <ChartTooltip v-if="showMoonTooltips" ref="tooltip" />
  </div>
</template>

<style scoped>
.satellite-chart {
  min-height: 150px;
  font-size: 0.76rem;
}

.satellite-chart-note {
  margin: 0.25rem 0;
  color: #9aa0b4;
  font-size: 0.6rem;
}

.satellite-chart-svg {
  padding-top: 5px;
  display: block;
  width: 100%;
  height: 114px;
}

.satellite-axis {
  stroke: #39405c;
  stroke-width: 1;
  stroke-dasharray: 3 4;
}

.satellite-marker-interactive {
  cursor: pointer;
}

.satellite-axis-label {
  fill: #9aa0b4;
  font-size: 9px;
}

.satellite-legend {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.15rem 0.5rem;
  list-style: none;
  margin: 0.15rem 0;
  padding: 0;
}

.satellite-legend li {
  display: grid;
  grid-template-columns: 0.55rem auto 1fr 1fr;
  align-items: center;
  column-gap: 0.25rem;
}

.satellite-legend li .muted {
  grid-column: 2 / -1;
  font-size: 0.68rem;
}

.satellite-dot {
  width: 0.45rem;
  height: 0.45rem;
  border-radius: 50%;
}
</style>
