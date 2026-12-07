<script setup lang="ts">
import MetricPanel, { type MetricPanelConfig, type MetricPanelData, type PanelSource } from './MetricPanel.vue'
import { title } from '../../formatters/upper-air-wind.formatter'
import { STANDARD_METRIC_GRADIENT } from '../../constants/metric-chart'

defineProps<{
  source: PanelSource<MetricPanelData>
}>()

const metric: MetricPanelConfig = {
  type: 'jet',
  title,
  yLabel: 'Wind Speed (mph)',
  min: 25,
  max: 125,
  ticks: [
    { value: 25, label: '25 mph' },
    { value: 50, label: '50' },
    { value: 75, label: '75' },
    { value: 100, label: '100' },
    { value: 125, label: '125 mph' },
  ],
  legendTitle: 'Jet stream speed',
  legendLeft: 'Steady (<45 mph)',
  legendRight: 'Strong (>78 mph)',
  titleInfo: 'High winds at the 200–300 hPa (approx. 30,000–39,000 ft) level cause rapid temperature mixing aloft, which ruins seeing even when surface winds are completely calm. Anything over ~65–90 mph usually degrades high-magnification views.',
  gradient: STANDARD_METRIC_GRADIENT,
}
</script>

<template>
  <MetricPanel :source="source" :metric="metric" />
</template>
