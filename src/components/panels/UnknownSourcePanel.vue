<script setup lang="ts">
import PanelCard from './PanelCard.vue'
import type { PanelSource } from './MetricPanel.vue'

defineProps<{
  source: Omit<PanelSource, 'title'> & { title?: string }
}>()
</script>

<template>
  <PanelCard
    :id="source.name"
    :title="source.title ?? source.name"
    :updated-at="source.updatedAt"
    :attribution="source.attribution"
  >
    <p class="muted">No panel exists for this source.</p>
  </PanelCard>
</template>
