<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import PanelCard from './PanelCard.vue'
import ChartTooltip from './ChartTooltip.vue'
import {
  renderStandaloneMetric,
  type MetricChartConfig,
  type MetricHourPoint,
} from '../../utils/metric-chart'
import type { DateInput } from '../../utils/panel-helpers'
import type { AttributionLink } from '../../types/attribution'

export interface PanelSource<T = unknown> {
  name: string
  title: string
  updatedAt?: DateInput | null
  attribution?: AttributionLink | AttributionLink[] | null
  data?: T | null
  rawData?: unknown
}

export interface MetricPanelData {
  forecast?: MetricHourPoint[]
}

export interface MetricPanelConfig extends MetricChartConfig {
  titleInfo?: string | null
}

const props = defineProps<{
  source: PanelSource<MetricPanelData>
  metric: MetricPanelConfig
}>()

const chartHost = ref<HTMLDivElement | null>(null)
const tooltip = ref<InstanceType<typeof ChartTooltip> | null>(null)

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
    renderStandaloneMetric(
      props.source.data.forecast ?? [],
      props.metric,
      tooltip.value ?? undefined,
    ),
  )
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
