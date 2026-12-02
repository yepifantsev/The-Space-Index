<script setup>
import { computed } from 'vue'
import { isSafeUrl } from '../../h.js'
import { formatLocationNavigation } from './panel-helpers.js'

const props = defineProps({
  id: {
    type: String,
    required: true,
  },
  title: {
    type: String,
    required: true,
  },
  updatedAt: {
    type: [String, Number, Date],
    default: null,
  },
  attribution: {
    type: [Object, Array],
    default: null,
  },
  titleInfo: {
    type: String,
    default: null,
  },
})

const attributionLinks = computed(() => {
  const items = Array.isArray(props.attribution)
    ? props.attribution
    : props.attribution
      ? [props.attribution]
      : []

  return items.filter((item) =>
    item
    && typeof item.label === 'string'
    && typeof item.url === 'string'
    && isSafeUrl(item.url),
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
