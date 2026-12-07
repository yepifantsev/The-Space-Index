<script setup lang="ts">
import MetricPanel, { type MetricPanelConfig, type PanelSource } from './MetricPanel.vue'
import { title, type FormattedUpperAirWindData } from '../../formatters/upper-air-wind.formatter'
import { STANDARD_METRIC_GRADIENT } from '../../constants/metric-chart'
import { WIND_SPEED_UNIT } from '../../constants/units'

defineProps<{
  source: PanelSource<FormattedUpperAirWindData>
}>()

const metric: MetricPanelConfig = {
  type: 'jet',
  title,
  yLabel: `Wind Speed (${WIND_SPEED_UNIT})`,
  min: 25,
  max: 125,
  ticks: [
    { value: 25, label: `25 ${WIND_SPEED_UNIT}` },
    { value: 50, label: '50' },
    { value: 75, label: '75' },
    { value: 100, label: '100' },
    { value: 125, label: `125 ${WIND_SPEED_UNIT}` },
  ],
  legendTitle: 'Jet stream speed',
  legendLeft: `Steady (<45 ${WIND_SPEED_UNIT})`,
  legendRight: `Strong (>78 ${WIND_SPEED_UNIT})`,
  titleInfo: `High winds at the 200–300 hPa (approx. 30,000–39,000 ft) level cause rapid temperature mixing aloft, which ruins seeing even when surface winds are completely calm. Anything over ~65–90 ${WIND_SPEED_UNIT} usually degrades high-magnification views.`,
  gradient: STANDARD_METRIC_GRADIENT,
}
</script>

<template>
  <MetricPanel :source="source" :metric="metric" />
</template>
