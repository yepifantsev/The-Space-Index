<script setup>
import MetricPanel from './MetricPanel.vue'

defineProps({
  source: {
    type: Object,
    required: true,
  },
})

const metric = {
  type: 'seeing',
  title: 'Astronomical Seeing',
  yLabel: 'Seeing (arcseconds)',
  min: 0.25,
  max: 2.75,
  ticks: [
    { value: 0.25, label: '<0.5″' },
    { value: 0.5, label: '0.5″' },
    { value: 1, label: '1.0″' },
    { value: 1.5, label: '1.5″' },
    { value: 2, label: '2.0″' },
    { value: 2.5, label: '2.5″' },
    { value: 2.75, label: '>2.5″' },
  ],
  legendTitle: 'Seeing',
  legendLeft: 'Exceptional (<0.5″)',
  legendRight: 'Poor (>2.5″)',
  titleInfo: 'Astronomical Seeing measures atmospheric turbulence in arcseconds. Poor seeing makes stars twinkle violently and blurs fine planetary or double-star detail, even on a completely clear night.',
  gradient: [
    { offset: '0%', color: '#061160' },
    { offset: '100%', color: '#aaaaaa' },
  ],
}
</script>

<template>
  <MetricPanel :source="source" :metric="metric" />
</template>
