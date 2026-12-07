<script setup lang="ts">
import { computed } from 'vue'
import { isSafeUrl } from '../../h'

const props = defineProps<{
  href: string | null | undefined
}>()

const safeHref = computed(() => isSafeUrl(props.href) ? props.href : null)
</script>

<template>
  <a
    v-if="safeHref !== null"
    :href="safeHref"
    target="_blank"
    rel="noopener noreferrer"
  >
    <slot />
  </a>
  <span v-else>
    <slot />
  </span>
</template>
