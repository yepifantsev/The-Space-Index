<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import PanelCard from './PanelCard.vue'
import ChartTooltip from './ChartTooltip.vue'
import { renderNightSkyChart } from '../../utils/night-forecast-chart'
import type { PanelSource } from './MetricPanel.vue'
import type { FormattedNightForecastData } from '../../formatters/night-forecast.formatter'

export type NightForecastPanelData = {
  forecastHours?: FormattedNightForecastData['forecastHours']
  nightHours?: FormattedNightForecastData['forecastHours']
}

const props = defineProps<{
  source: PanelSource<NightForecastPanelData>
}>()

const chartHost = ref<HTMLDivElement | null>(null)
const tooltip = ref<InstanceType<typeof ChartTooltip> | null>(null)
const titleInfo = 'Cloud cover by altitude shows where moisture is blocking the sky—low and mid-level clouds hide celestial targets completely, while thin high-level clouds create haze and halos that dim faint objects.'

function renderChart(): void {
  tooltip.value?.hide?.()
  if (!chartHost.value) return
  chartHost.value.replaceChildren()

  if (props.source.data == null) {
    const fallback = document.createElement('p')
    fallback.className = 'muted'
    fallback.textContent = 'Data not available yet.'
    chartHost.value.append(fallback)
    return
  }

  chartHost.value.append(
    renderNightSkyChart(
      props.source.data.forecastHours ?? props.source.data.nightHours ?? [],
      tooltip.value ?? undefined,
    ),
  )
}

onMounted(renderChart)
watch(() => props.source.data, renderChart, { deep: true })
</script>

<template>
  <PanelCard
    :id="source.name"
    :title="source.title"
    :updated-at="source.updatedAt"
    :attribution="source.attribution"
    :title-info="titleInfo"
  >
    <div ref="chartHost"></div>
    <ChartTooltip ref="tooltip" />
  </PanelCard>
</template>
