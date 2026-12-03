<script setup lang="ts">
import { computed } from 'vue'
import { isSafeUrl } from '../../h'
import { formatLocationNavigation, type DateInput } from '../../utils/panel-helpers'
import type { AttributionLink } from '../../formatters/transparency.formatter'

const props = withDefaults(
  defineProps<{
    id: string
    title: string
    updatedAt?: DateInput | null
    attribution?: AttributionLink | AttributionLink[] | null
    titleInfo?: string | null
  }>(),
  {
    updatedAt: null,
    attribution: null,
    titleInfo: null,
  },
)

// Format the updatedAt date for display
const attributionLinks = computed<AttributionLink[]>(() => {
  const items = Array.isArray(props.attribution)
    ? props.attribution
    : props.attribution
      ? [props.attribution]
      : []

  return items.filter((item): item is AttributionLink =>
    Boolean(item) &&
    typeof item.label === 'string' &&
    typeof item.url === 'string' &&
    isSafeUrl(item.url),
  )
})
</script>

<template>
  <section :id="id" class="card">
    <h2>
      {{ title }}
      <span
        v-if="titleInfo"
        class="panel-title-info"
        :title="titleInfo"
        :aria-label="titleInfo"
        role="img"
      >&#9432;</span>
    </h2>

    <div class="card-body">
      <slot />
    </div>

    <p class="meta">
      <span class="grey-emoji-updated" title="Last updated">🕒</span> {{ formatLocationNavigation(updatedAt) }}
      <template v-if="attributionLinks.length">
        <span> · <span class="grey-emoji-source" title="Data source(s)">🌐 </span> </span>
        <template
          v-for="(item, index) in attributionLinks"
          :key="`${item.label}-${item.url}-${index}`"
        >
          <span v-if="index > 0"> · </span>
          <a :href="item.url" target="_blank" rel="noopener noreferrer">
            {{ item.label }}
          </a>
        </template>
      </template>
    </p>
  </section>
</template>
