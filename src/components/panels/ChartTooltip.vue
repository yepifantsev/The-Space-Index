<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, reactive, ref } from 'vue'
import {
  formatEasternNavigation,
  type ChartTooltipController,
  type DateInput,
  type TooltipRow,
} from '../../utils/panel-helpers'

interface TooltipState {
  visible: boolean
  x: number
  y: number
  title: string
  rows: TooltipRow[]
}

const tooltipElement = ref<HTMLDivElement | null>(null)
const tooltip = reactive<TooltipState>({
  visible: false,
  x: 0,
  y: 0,
  title: '',
  rows: [],
})

function hide(): void {
  tooltip.visible = false
}

function show(event: Event, rows: TooltipRow[], time?: DateInput, title?: string): void {
  const target = event.currentTarget instanceof Element ? event.currentTarget : null
  const bounds = target?.getBoundingClientRect()
  const clientX = 'clientX' in event && typeof event.clientX === 'number' ? event.clientX : (bounds?.right ?? 0)
  const clientY = 'clientY' in event && typeof event.clientY === 'number' ? event.clientY : (bounds?.top ?? 0)
  const x = clientX + 12
  const y = clientY + 12
  Object.assign(tooltip, {
    visible: true,
    x,
    y,
    title: title ?? formatEasternNavigation(time),
    rows,
  })
  nextTick(() => {
    if (!tooltip.visible || !tooltipElement.value) return
    const { width, height } = tooltipElement.value.getBoundingClientRect()
    tooltip.x = Math.max(8, Math.min(x, window.innerWidth - width - 8))
    tooltip.y = Math.max(8, Math.min(y, window.innerHeight - height - 8))
  })
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') hide()
}

onMounted(() => {
  document.addEventListener('pointerdown', hide)
  document.addEventListener('click', hide)
  document.addEventListener('keydown', onKeydown)
  window.addEventListener('scroll', hide, true)
  window.addEventListener('resize', hide)
})
onUnmounted(() => {
  document.removeEventListener('pointerdown', hide)
  document.removeEventListener('click', hide)
  document.removeEventListener('keydown', onKeydown)
  window.removeEventListener('scroll', hide, true)
  window.removeEventListener('resize', hide)
})

defineExpose<ChartTooltipController>({ show, hide })
</script>

<template>
  <Teleport to="body">
    <div
      v-if="tooltip.visible"
      ref="tooltipElement"
      class="chart-tooltip"
      role="tooltip"
      :style="{ left: `${tooltip.x}px`, top: `${tooltip.y}px` }"
    >
      <div v-if="tooltip.rows.length" class="chart-tooltip-time">
        <strong>{{ tooltip.title }}</strong>
      </div>
      <div v-else class="chart-tooltip-description">{{ tooltip.title }}</div>
      <div v-for="row in tooltip.rows" :key="row.label" class="chart-tooltip-row">
        <span>{{ row.label }}</span>
        <span>{{ row.value }}</span>
      </div>
    </div>
  </Teleport>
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

.chart-tooltip-description {
  line-height: 1.4;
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

.chart-tooltip {
  max-width: min(400px, calc(100vw - 16px));
}
</style>
