<script setup lang="ts">
import { computed } from 'vue'
import { marked } from 'marked'
import guideContent from '../../assets/moon-tilt-implementation-summary.md?raw'

const renderedHtml = computed<string>(() => marked.parse(guideContent, { async: false }))
</script>

<template>
  <main class="guide-page">
    <a href="./">← Back to Home</a>
    <article class="markdown-body" v-html="renderedHtml" />
  </main>
</template>

<style scoped>
.guide-page {
  max-width: 800px;
  margin: 0 auto;
  padding: 24px;
}
.markdown-body {
  background-color: transparent;
}
</style>
