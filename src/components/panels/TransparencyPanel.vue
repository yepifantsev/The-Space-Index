<script setup lang="ts">
import MetricPanel, { type MetricPanelConfig, type PanelSource } from './MetricPanel.vue'
import { title, type FormattedTransparencyData } from '../../formatters/transparency.formatter'
import { MONOCHROME_METRIC_GRADIENT } from '../../constants/metric-chart'

defineProps<{
  source: PanelSource<FormattedTransparencyData>
}>()

const metric: MetricPanelConfig = {
  type: 'transparency',
  title,
  yLabel: 'Extinction (mag / air mass)',
  min: 0.2,
  max: 1.2,
  ticks: [
    { value: 0.2, label: '0.2' },
    { value: 0.4, label: '0.4' },
    { value: 0.6, label: '0.6' },
    { value: 0.8, label: '0.8' },
    { value: 1, label: '1.0' },
    { value: 1.2, label: '1.2' },
  ],
  legendTitle: 'Transparency',
  legendLeft: 'Crystal Clear (< 0.3)',
  legendRight: 'Murky (> 1.0)',
  titleInfo: "Atmospheric extinction (mag/airmass) measures how much the Earth's atmosphere dims starlight—meaning higher values wash out faint galaxies and nebulae, especially when looking lower toward the horizon. The 7Timer! estimate is increased only when Open-Meteo AOD exceeds 0.12; dust and PM2.5 are shown for context.",
  gradient: MONOCHROME_METRIC_GRADIENT,
}
</script>

<template>
  <MetricPanel :source="source" :metric="metric" />
</template>
