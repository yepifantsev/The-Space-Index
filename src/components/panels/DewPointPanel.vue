<script setup lang="ts">
import MetricPanel, { type MetricPanelConfig, type PanelSource } from './MetricPanel.vue'
import { chartTitle, type FormattedDewPointData } from '../../formatters/dew-point.formatter'
import { STANDARD_METRIC_GRADIENT } from '../../constants/metric-chart'

defineProps<{
  source: PanelSource<FormattedDewPointData>
}>()

const metric: MetricPanelConfig = {
  type: 'dew',
  title: chartTitle,
  yLabel: chartTitle,
  max: 18,
  ticks: [
    { value: 0, label: '≤ 1°F' },
    { value: 5, label: '5°F' },
    { value: 11, label: '11°F' },
    { value: 18, label: '> 18°F' },
  ],
  legendTitle: 'Dew point spread',
  legendLeft: 'Very Dry (> 18°F)',
  legendRight: 'Fog / Condensation (≤ 1°F)',
  titleInfo: 'Dew point spread shows how close the air is to saturation—smaller temperature gaps mean moisture will rapidly condense onto your telescope lenses and mirrors, fogging your optics.',
  gradient: STANDARD_METRIC_GRADIENT,
}
</script>

<template>
  <MetricPanel :source="source" :metric="metric" />
</template>
