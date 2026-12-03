<script setup lang="ts">
import MetricPanel, { type MetricPanelConfig, type MetricPanelData, type PanelSource } from './MetricPanel.vue'
import { chartTitle, tooltipLabel } from '../../formatters/wind.formatter'

defineProps<{
  source: PanelSource<MetricPanelData>
}>()

const metric: MetricPanelConfig = {
  type: 'wind',
  title: chartTitle,
  tooltipLabel,
  yLabel: `${tooltipLabel} (mph)`,
  max: 20,
  ticks: [
    { value: 0, label: '0 mph' },
    { value: 5, label: '5' },
    { value: 10, label: '10' },
    { value: 15, label: '15' },
    { value: 20, label: '≥20 mph' },
  ],
  legendTitle: chartTitle,
  legendLeft: 'Calm (≤ 5 mph)',
  legendRight: 'Strong (≥ 18 mph)',
  titleInfo: 'Ground-level wind speed indicates how much air currents will vibrate your telescope—calm breezes keep views steady, while gusts shake mounts and blur fine planetary and deep-sky details.',
  gradient: [
    { offset: '0%', color: '#061160' },
    { offset: '25%', color: '#4369a5' },
    { offset: '50%', color: '#78a9c8' },
    { offset: '75%', color: '#e6a04a' },
    { offset: '100%', color: '#d66b63' },
  ],
}
</script>

<template>
  <MetricPanel :source="source" :metric="metric" />
</template>
