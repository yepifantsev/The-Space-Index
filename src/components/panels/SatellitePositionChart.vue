<script setup lang="ts">
import { computed } from 'vue'
import type { PlanetMoonPosition } from '../../formatters/planet-observations.formatter'

const props = defineProps<{
  moons: PlanetMoonPosition[]
  planetName: string
}>()

const colors = ['#ffd166', '#8dd3ff', '#c4a7ff', '#ff9f80']

const plottedMoons = computed(() => {
  const maxDistance = Math.max(
    1,
    ...props.moons.map((moon) => Math.hypot(moon.xArcsec, moon.yArcsec)),
  )
  const scale = 136 / maxDistance
  return props.moons.map((moon, index) => ({
    ...moon,
    cx: 160 + moon.xArcsec * scale,
    cy: 52 - moon.yArcsec * scale,
    color: colors[index % colors.length],
  }))
})

function formatOffset(value: number, positive: string, negative: string): string {
  return `${Math.abs(value).toFixed(1)}″ ${value >= 0 ? positive : negative}`
}
</script>

<template>
  <div class="satellite-chart">
    <p class="satellite-chart-heading">Moon(s) positions · east right · north up</p>
    <svg
      class="satellite-chart-svg"
      viewBox="0 0 320 104"
      role="img"
      :aria-label="`${planetName} moon positions, north up and east to the right`"
    >
      <line x1="20" y1="52" x2="300" y2="52" class="satellite-axis" />
      <line x1="160" y1="12" x2="160" y2="92" class="satellite-axis" />
      <circle cx="160" cy="52" r="3" class="satellite-planet-center" />
      <g v-for="moon in plottedMoons" :key="moon.name">
        <circle
          :cx="moon.cx"
          :cy="moon.cy"
          r="4"
          :fill="moon.color"
          :opacity="moon.behindPlanet && moon.overlappingDisk ? 0.5 : 1"
        >
          <title>{{ moon.name }}</title>
        </circle>
      </g>
      <text x="20" y="101" class="satellite-axis-label">W</text>
      <text x="292" y="101" class="satellite-axis-label">E</text>
      <text x="165" y="17" class="satellite-axis-label">N</text>
    </svg>
    <ul class="satellite-legend">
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
  </div>
</template>

<style scoped>
.satellite-chart {
  margin-top: 0.25rem;
  font-size: 0.76rem;
}

.satellite-chart-heading,
.satellite-chart-note {
  margin: 0.25rem 0;
  color: #9aa0b4;
  font-size: 0.6rem;
}

.satellite-chart-svg {
  display: block;
  width: 100%;
  height: 94px;
}

.satellite-axis {
  stroke: #39405c;
  stroke-width: 1;
  stroke-dasharray: 3 4;
}

.satellite-planet-center {
  fill: #e6e8f0;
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
