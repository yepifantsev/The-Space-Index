<script setup lang="ts">
import MetricPanel, { type MetricPanelConfig, type PanelSource } from './MetricPanel.vue'
import { chartTitle, tooltipLabel, type FormattedWindData } from '../../formatters/wind.formatter'
import { STANDARD_METRIC_GRADIENT } from '../../constants/metric-chart'
import { WIND_SPEED_UNIT } from '../../constants/units'

defineProps<{
  source: PanelSource<FormattedWindData>
}>()

const metric: MetricPanelConfig = {
  type: 'wind',
  title: chartTitle,
  tooltipLabel,
  yLabel: `${tooltipLabel} (${WIND_SPEED_UNIT})`,
  max: 20,
  ticks: [
    { value: 0, label: `0 ${WIND_SPEED_UNIT}` },
    { value: 5, label: '5' },
    { value: 10, label: '10' },
    { value: 15, label: '15' },
    { value: 20, label: `≥20 ${WIND_SPEED_UNIT}` },
  ],
  legendTitle: chartTitle,
  legendLeft: `Calm (≤ 5 ${WIND_SPEED_UNIT})`,
  legendRight: `Strong (≥ 18 ${WIND_SPEED_UNIT})`,
  titleInfo: 'Ground-level wind speed indicates how much air currents will vibrate your telescope—calm breezes keep views steady, while gusts shake mounts and blur fine planetary and deep-sky details.',
  gradient: STANDARD_METRIC_GRADIENT,
}
</script>

<template>
  <MetricPanel :source="source" :metric="metric" />
</template>
