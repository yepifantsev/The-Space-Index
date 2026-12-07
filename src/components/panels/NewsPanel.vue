<script setup lang="ts">
import { computed } from 'vue'
import PanelCard from './PanelCard.vue'
import PanelEmptyState from './PanelEmptyState.vue'
import SafeExternalLink from './SafeExternalLink.vue'
import type { PanelSource } from './MetricPanel.vue'
import type { FormattedNewsData } from '../../formatters/news.formatter'
import { formatLocationNavigation } from '../../utils/panel-helpers.ts'

const props = defineProps<{
  source: PanelSource<FormattedNewsData>
}>()

const articles = computed(() => props.source.data?.articles ?? [])
</script>

<template>
  <PanelCard
    :id="source.name"
    :title="source.title"
    :updated-at="source.updatedAt"
    :attribution="source.attribution"
  >
    <PanelEmptyState v-if="source.data == null" />
    <ul v-else>
      <li v-for="article in articles" :key="article.url">
        <SafeExternalLink :href="article.url">{{ article.title }}</SafeExternalLink>
        <br />
        <span class="muted">{{ article.site }} · {{ formatLocationNavigation(article.publishedAt) }}</span>
      </li>
    </ul>
  </PanelCard>
</template>
