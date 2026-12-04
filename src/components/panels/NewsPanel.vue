<script setup lang="ts">
import { computed } from 'vue'
import PanelCard from './PanelCard.vue'
import { isSafeUrl } from '../../h'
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
    <div v-if="source.data == null" class="muted">Data not available yet.</div>
    <ul v-else>
      <li v-for="article in articles" :key="article.url">
        <a
          v-if="typeof article.url === 'string' && isSafeUrl(article.url)"
          :href="article.url"
          target="_blank"
          rel="noopener noreferrer"
        >
          {{ article.title }}
        </a>
        <span v-else>{{ article.title }}</span>
        <br />
        <span class="muted">{{ article.site }} · {{ formatLocationNavigation(article.publishedAt) }}</span>
      </li>
    </ul>
  </PanelCard>
</template>
