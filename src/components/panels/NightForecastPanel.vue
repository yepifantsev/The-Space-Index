<script setup>
import { onMounted, ref, watch } from 'vue'
import PanelCard from './PanelCard.vue'
import ChartTooltip from './ChartTooltip.vue'
import { renderNightSkyChart } from './night-forecast-chart.js'

const props = defineProps({
  source: {
    type: Object,
    required: true,
  },
})

const chartHost = ref(null)
const tooltip = ref(null)
const titleInfo = 'Cloud cover by altitude shows where moisture is blocking the sky—low and mid-level clouds hide celestial targets completely, while thin high-level clouds create haze and halos that dim faint objects.'

function renderChart() {
  tooltip.value?.hide()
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
      tooltip.value,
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
