<script setup lang="ts">
import MetricPanel, { type MetricPanelConfig, type MetricPanelData, type PanelSource } from './MetricPanel.vue'
import { vectorShearTitle } from '../../formatters/upper-air-wind.formatter'

defineProps<{
  source: PanelSource<MetricPanelData>
}>()

const metric: MetricPanelConfig = {
  type: 'shear',
  title: vectorShearTitle,
  yLabel: 'Wind Shear (mph)',
  max: 101,
  ticks: [
    { value: 0, label: '0 mph' },
    { value: 25, label: '25' },
    { value: 50, label: '50' },
    { value: 75, label: '75' },
    { value: 100, label: '100 mph' },
  ],
  legendTitle: 'Vector wind shear',
  legendLeft: 'Negligible (<25 mph)',
  legendRight: 'High (≥ 100 mph)',
  titleInfo: 'Vector wind shear measures how sharply wind speed and direction change between high-altitude air layers (250-500 hPa or 18,000-34,000 ft), creating invisible turbulence that blurs stars and softens telescope views even when ground winds feel calm.',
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
