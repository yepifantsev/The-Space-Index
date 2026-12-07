<script setup lang="ts">
import MetricPanel, { type MetricPanelConfig, type PanelSource } from './MetricPanel.vue'
import {
  vectorShearTitle,
  type FormattedVectorShearData,
} from '../../formatters/upper-air-wind.formatter'
import { STANDARD_METRIC_GRADIENT } from '../../constants/metric-chart'
import { WIND_SPEED_UNIT } from '../../constants/units'

defineProps<{
  source: PanelSource<FormattedVectorShearData>
}>()

const metric: MetricPanelConfig = {
  type: 'shear',
  title: vectorShearTitle,
  yLabel: `Wind Shear (${WIND_SPEED_UNIT})`,
  max: 101,
  ticks: [
    { value: 0, label: `0 ${WIND_SPEED_UNIT}` },
    { value: 25, label: '25' },
    { value: 50, label: '50' },
    { value: 75, label: '75' },
    { value: 100, label: `100 ${WIND_SPEED_UNIT}` },
  ],
  legendTitle: 'Vector wind shear',
  legendLeft: `Negligible (<25 ${WIND_SPEED_UNIT})`,
  legendRight: `High (≥ 100 ${WIND_SPEED_UNIT})`,
  titleInfo: 'Vector wind shear measures how sharply wind speed and direction change between high-altitude air layers (250-500 hPa or 18,000-34,000 ft), creating invisible turbulence that blurs stars and softens telescope views even when ground winds feel calm.',
  gradient: STANDARD_METRIC_GRADIENT,
}
</script>

<template>
  <MetricPanel :source="source" :metric="metric" />
</template>
