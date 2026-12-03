<script setup lang="ts">
import MetricPanel, { type MetricPanelConfig, type MetricPanelData, type PanelSource } from './MetricPanel.vue'
import { seeingTitle, seeingTooltipLabel } from '../../formatters/transparency.formatter'

defineProps<{
  source: PanelSource<MetricPanelData>
}>()

const metric: MetricPanelConfig = {
  type: 'seeing',
  title: seeingTitle,
  tooltipLabel: seeingTooltipLabel,
  yLabel: `${seeingTooltipLabel} (arcseconds)`,
  min: 0.5,
  max: 3.0,
  ticks: [
    { value: 0.5, label: '0.5″' },
    { value: 1, label: '1.0″' },
    { value: 1.5, label: '1.5″' },
    { value: 2, label: '2.0″' },
    { value: 2.5, label: '2.5″' },
    { value: 3.0, label: '3.0″' },
  ],
  legendTitle: seeingTooltipLabel,
  legendLeft: 'Exceptional (≤0.5″)',
  legendRight: 'Poor (≥2.5″)',
  titleInfo: 'Astronomical Seeing measures atmospheric turbulence in arcseconds. Poor seeing makes stars twinkle violently and blurs fine planetary or double-star detail, even on a completely clear night.',
  gradient: [
    { offset: '0%', color: '#061160' },
    { offset: '20%', color: '#061160' },
    { offset: '100%', color: '#aaaaaa' },
  ],
}
</script>

<template>
  <MetricPanel :source="source" :metric="metric" />
</template>
