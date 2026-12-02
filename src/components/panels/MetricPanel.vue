<script setup>
import { onMounted, ref, watch } from 'vue'
import PanelCard from './PanelCard.vue'
import ChartTooltip from './ChartTooltip.vue'
import { renderStandaloneMetric } from './metric-chart.js'

const props = defineProps({
  source: {
    type: Object,
    required: true,
  },
  metric: {
    type: Object,
    required: true,
  },
})

const chartHost = ref(null)
const tooltip = ref(null)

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

  chartHost.value.append(renderStandaloneMetric(
    props.source.data.forecast ?? [],
    props.metric,
    tooltip.value,
  ))
}

onMounted(renderChart)
watch(() => [props.source.data, props.metric], renderChart, { deep: true })
</script>

<template>
  <PanelCard
    :id="source.name"
    :title="source.title"
    :updated-at="source.updatedAt"
    :attribution="source.attribution"
    :title-info="metric.titleInfo"
  >
    <div ref="chartHost"></div>
    <ChartTooltip ref="tooltip" />
  </PanelCard>
</template>
