<script setup lang="ts">
import { computed, ref } from 'vue'
import ChartTooltip from './ChartTooltip.vue'
import SafeExternalLink from './SafeExternalLink.vue'
import { isSafeUrl } from '../../h'
import {
  chartTooltipEvents,
  formatLocationNavigation,
  type ChartTooltipController,
  type DateInput,
} from '../../utils/panel-helpers'
import type { AttributionLink } from '../../types/attribution'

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

const tooltip = ref<InstanceType<typeof ChartTooltip> | null>(null)
const tooltipController: ChartTooltipController = {
  show: (event, rows, time, title) => tooltip.value?.show?.(event, rows, time, title),
  hide: () => tooltip.value?.hide?.(),
}
const titleInfoEvents = computed(() =>
  props.titleInfo
    ? chartTooltipEvents(tooltipController, [], undefined, props.titleInfo)
    : {},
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
    <h2 class="panel-header">
      <span class="panel-title-group">
        {{ title }}
        <button
          v-if="titleInfo"
          type="button"
          class="panel-title-info"
          :aria-label="`Information about ${title}`"
          :aria-describedby="`${id}-title-info-description`"
          v-on="titleInfoEvents"
        >&#9432;</button>
        <span
          v-if="titleInfo"
          :id="`${id}-title-info-description`"
          class="panel-title-info-description"
        >{{ titleInfo }}</span>
      </span>

      <span v-if="$slots['header-actions']" class="panel-header-actions">
        <slot name="header-actions" />
      </span>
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
          <SafeExternalLink :href="item.url">{{ item.label }}</SafeExternalLink>
        </template>
      </template>
    </p>
    <ChartTooltip v-if="titleInfo" ref="tooltip" />
  </section>
</template>

<style scoped>
.panel-header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.5rem;
}

.panel-header-actions {
  font-size: 0.78rem;
  font-weight: 400;
  white-space: nowrap;
}

.panel-title-info-description {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

</style>
