<script setup>
import { nextTick, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import PanelCard from './PanelCard.vue'
import { renderStandaloneMetric } from './metric-chart.js'
import { formatEasternNavigation } from './panel-helpers.js'

const props = defineProps({
  source: {
    type: Object,
    required: true,
  },
  metric: {
    type: Object,
    required: true,
  },
})

const chartHost = ref(null)
const tooltipElement = ref(null)
const tooltip = reactive({ visible: false, x: 0, y: 0, time: '', rows: [] })

function hideTooltip() {
  tooltip.visible = false
}

function showTooltip(event, rows, time) {
  const bounds = event.currentTarget.getBoundingClientRect()
  const x = ('clientX' in event ? event.clientX : bounds.right) + 12
  const y = ('clientY' in event ? event.clientY : bounds.top) + 12
  Object.assign(tooltip, { visible: true, x, y, time: formatEasternNavigation(time), rows })
  nextTick(() => {
    if (!tooltip.visible || !tooltipElement.value) return
    const { width, height } = tooltipElement.value.getBoundingClientRect()
    tooltip.x = Math.max(8, Math.min(x, window.innerWidth - width - 8))
    tooltip.y = Math.max(8, Math.min(y, window.innerHeight - height - 8))
  })
}

function onKeydown(event) {
  if (event.key === 'Escape') hideTooltip()
}

function renderChart() {
  hideTooltip()
  if (!chartHost.value) return
  chartHost.value.replaceChildren()

  if (props.source.data == null) {
    const fallback = document.createElement('p')
    fallback.className = 'muted'
    fallback.textContent = 'Data not available yet.'
    chartHost.value.append(fallback)
    return
  }

  chartHost.value.append(renderStandaloneMetric(
    props.source.data.forecast ?? [],
    props.metric,
    { show: showTooltip, hide: hideTooltip },
  ))
}

onMounted(() => {
  renderChart()
  if (props.metric.type !== 'transparency') return
  document.addEventListener('click', hideTooltip)
  document.addEventListener('keydown', onKeydown)
  window.addEventListener('scroll', hideTooltip, true)
  window.addEventListener('resize', hideTooltip)
})
onUnmounted(() => {
  document.removeEventListener('click', hideTooltip)
  document.removeEventListener('keydown', onKeydown)
  window.removeEventListener('scroll', hideTooltip, true)
  window.removeEventListener('resize', hideTooltip)
})
watch(() => [props.source.data, props.metric], renderChart, { deep: true })
</script>

<template>
  <PanelCard
    :id="source.name"
    :title="source.title"
    :updated-at="source.updatedAt"
    :attribution="source.attribution"
    :title-info="metric.titleInfo"
  >
    <div ref="chartHost"></div>
    <Teleport to="body">
      <div
        v-if="tooltip.visible"
        ref="tooltipElement"
        class="chart-tooltip"
        role="tooltip"
        :style="{ left: `${tooltip.x}px`, top: `${tooltip.y}px` }"
      >
        <div class="chart-tooltip-time"><strong>{{ tooltip.time }}</strong></div>
        <div v-for="row in tooltip.rows" :key="row.label" class="chart-tooltip-row">
          <span>{{ row.label }}</span>
          <span>{{ row.value }}</span>
        </div>
      </div>
    </Teleport>
  </PanelCard>
</template>

<style scoped>
.chart-tooltip {
  position: fixed;
  pointer-events: none;
  z-index: 50;
  width: max-content;
  max-width: calc(100vw - 16px);
  box-sizing: border-box;
  padding: 8px 12px;
  border: 1px solid #343b50;
  border-radius: 6px;
  background: #1e293b;
  color: #fff;
  font-size: 0.6rem;
  box-shadow: 0 4px 12px rgb(0 0 0 / 30%);
}

.chart-tooltip-time {
  margin-bottom: 6px;
  padding-bottom: 6px;
  border-bottom: 1px solid #343b50;
}

.chart-tooltip-row {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 12px;
}

.chart-tooltip-row + .chart-tooltip-row {
  margin-top: 4px;
}
</style>
