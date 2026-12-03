<script setup>
import MetricPanel from './MetricPanel.vue'
import { title } from '../../formatters/upper-air-wind.formatter.ts'

defineProps({
  source: {
    type: Object,
    required: true,
  },
})

const metric = {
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
