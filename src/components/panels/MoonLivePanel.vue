<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import PanelCard from './PanelCard.vue'
import {
  formatLocationNavigation,
  azimuthToCompass,
  altitudeStatus,
} from '../../utils/panel-helpers'
import {
  calculateLiveMoon,
  type FormattedMoonLiveData,
  type LiveMoonData,
} from '../../formatters/moon-live.formatter'
import type { PanelSource } from './MetricPanel.vue'
import { reactiveObserverLocation } from '../../composables/use-observer-location'

const props = defineProps<{
  source: PanelSource<FormattedMoonLiveData>
}>()

const liveMoon = ref<LiveMoonData | null>(null)
let timer: number | null = null

function refreshLiveMoon(): void {
  liveMoon.value = calculateLiveMoon(reactiveObserverLocation.lat, reactiveObserverLocation.lon)
}

watch(
  () => [reactiveObserverLocation.lat, reactiveObserverLocation.lon],
  refreshLiveMoon,
  { immediate: true },
)

onMounted(() => {
  timer = window.setInterval(refreshLiveMoon, 60 * 1000)
})

onUnmounted(() => {
  if (timer != null) window.clearInterval(timer)
})

const moon = computed(() => ({
  ...(props.source.data?.moon ?? {}),
  ...(liveMoon.value ?? {}),
}))


const moonGlyphStyle = computed(() => {
  const { glyph, tiltRelativeToHorizon: tilt } = moon.value
  const waxing = glyph != null && ['🌒', '🌓', '🌔'].includes(glyph)
  const waning = glyph != null && ['🌖', '🌗', '🌘'].includes(glyph)
  // The angle is measured eastward from zenith; emoji start illuminated on the right or left.
  const rotation = typeof tilt === 'number' && Number.isFinite(tilt) && (waxing || waning)
    ? (waning ? 90 : -90) - tilt
    : 0
  return {
    transform: `rotate(${rotation}deg)`,
    transformOrigin: 'center',
    display: 'inline-block',
  }
})
</script>

<template>
  <PanelCard
    :id="source.name"
    :title="source.title"
    :updated-at="source.updatedAt"
    :attribution="source.attribution"
  >
    <div v-if="source.data == null" class="muted">Data not available yet.</div>
    <div v-else class="planet-observation">
      <div class="moon-summary mt-1">
        <span class="moon-glyph" role="img" :aria-label="moon.name" :style="moonGlyphStyle">
          {{ moon.glyph ?? '◐' }}
        </span>
        <div>
          <strong class="moon-name">{{ moon.name ?? 'Moon phase' }}</strong>
          <span v-if="typeof moon.ageDays === 'number' && Number.isFinite(moon.ageDays)" class="muted moon-age">
            (Age: {{ moon.ageDays.toFixed(1) }} days)
          </span>
          <div class="muted moon-illumination">{{ moon.illumination ?? '—' }}% illuminated</div>
        </div>
      </div>

      <div :class="`planet-observation-metrics ${moon.aboveHorizon === false ? ' muted' : ''}`">
        <div>Altitude (<i>h</i>)</div>
        <div>
          <strong class="moon-altitude">
            {{
              typeof moon.altitude === 'number' && Number.isFinite(moon.altitude)
                ? `${moon.altitude.toFixed(1)}° (${altitudeStatus(moon.altitude)})`
                : '—'
            }}
          </strong>
        </div>
        <div>Azimuth (<i>A</i>)</div>
        <div>
          <strong class="moon-azimuth">
            {{
              typeof moon.azimuth === 'number' && Number.isFinite(moon.azimuth)
                ? `${moon.azimuth.toFixed(1)}° (${azimuthToCompass(moon.azimuth)})`
                : '—'
            }}
          </strong>
        </div>
        <div>Magnitude (<i>m</i>)</div>
        <div>
          <strong class="moon-apparent-magnitude">
            {{ typeof moon.apparentMag === 'number' && Number.isFinite(moon.apparentMag) ? moon.apparentMag.toFixed(1) : '—' }}
          </strong>
        </div>
        <div>Sky glow</div>
        <div>
          <strong class="moon-sky-glow">
            {{ typeof moon.zenithSkySqm === 'number' && Number.isFinite(moon.zenithSkySqm) ? `${moon.zenithSkySqm.toFixed(1)} mag/arcsec²` : '—' }}
          </strong>
        </div>
        <div>Bright limb position (𝜒)</div>
        <div>
          <strong>
            {{
              typeof moon.brightLimbPositionAngle === 'number' && Number.isFinite(moon.brightLimbPositionAngle)
                ? `${moon.brightLimbPositionAngle.toFixed(1)}°`
                : '—'
            }}
          </strong>
        </div>
        <div>Parallactic angle (𝑞)</div>
        <div>
          <strong>
            {{
              typeof moon.parallacticAngle === 'number' && Number.isFinite(moon.parallacticAngle)
                ? `${moon.parallacticAngle.toFixed(1)}°`
                : '—'
            }}
          </strong>
        </div>
        <div><a href="./moon-tilt.html">Limb tilt (𝑉)</a></div>
        <div>
          <strong>
            {{
              typeof moon.tiltRelativeToHorizon === 'number' && Number.isFinite(moon.tiltRelativeToHorizon)
                ? `${moon.tiltRelativeToHorizon.toFixed(1)}°`
                : '—'
            }}
          </strong>
        </div>
      </div>

      <div class="planet-observation-metrics">
        <div class="mt-1">Moonrise</div>
        <div>        <strong>{{ formatLocationNavigation(moon.moonrise, reactiveObserverLocation.timeZone) }}</strong></div>
        <div class="moon-info">Moonset</div>
        <div><strong>{{ formatLocationNavigation(moon.moonset, reactiveObserverLocation.timeZone) }}</strong></div>
        <div class="moon-info">
          Next phase ({{ moon.nextPhase?.name ?? '—' }})
        </div>
        <div>
          <strong>
            {{ moon.nextPhase?.time ? formatLocationNavigation(moon.nextPhase.time, reactiveObserverLocation.timeZone) : '—' }}
          </strong>
        </div>
      </div>
    </div>
  </PanelCard>
</template>
