<script setup lang="ts">
import { computed, useId } from 'vue'

interface Point {
  x: number
  y: number
}

const VIEW_WIDTH = 120
const VIEW_HEIGHT = 44
const PADDING = 4

const gradientId = `dash-spark-${useId()}`

const props = defineProps<{
  data: number[]
  color: string
}>()

const points = computed<Point[]>(() => {
  const raw = Array.isArray(props.data) && props.data.length ? props.data : [0]
  const values = raw.map((value) => (Number.isFinite(value) ? value : 0))
  const max = Math.max(...values)
  const min = Math.min(...values)
  const span = max - min
  const step = values.length > 1 ? (VIEW_WIDTH - PADDING * 2) / (values.length - 1) : 0
  return values.map((value, index) => ({
    x: values.length > 1 ? PADDING + index * step : VIEW_WIDTH / 2,
    y: span === 0 ? VIEW_HEIGHT / 2 : VIEW_HEIGHT - PADDING - ((value - min) / span) * (VIEW_HEIGHT - PADDING * 2),
  }))
})

/** 用 Catmull-Rom 转三次贝塞尔，让迷你图更顺滑。 */
function buildSmoothPath(list: Point[]): string {
  if (!list.length) return ''
  const first = list[0]
  let path = `M ${first.x.toFixed(2)} ${first.y.toFixed(2)}`
  for (let index = 0; index < list.length - 1; index += 1) {
    const p0 = list[index - 1] ?? list[index]
    const p1 = list[index]
    const p2 = list[index + 1]
    const p3 = list[index + 2] ?? p2
    const cp1x = p1.x + (p2.x - p0.x) / 6
    const cp1y = p1.y + (p2.y - p0.y) / 6
    const cp2x = p2.x - (p3.x - p1.x) / 6
    const cp2y = p2.y - (p3.y - p1.y) / 6
    path += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`
  }
  return path
}

const linePath = computed(() => buildSmoothPath(points.value))

const areaPath = computed(() => {
  const list = points.value
  if (list.length < 2) return ''
  const first = list[0]
  const last = list[list.length - 1]
  return `${linePath.value} L ${last.x.toFixed(2)} ${VIEW_HEIGHT} L ${first.x.toFixed(2)} ${VIEW_HEIGHT} Z`
})

const lastPoint = computed(() => points.value[points.value.length - 1])
</script>

<template>
  <svg
    class="sparkline"
    :viewBox="`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`"
    preserveAspectRatio="xMidYMid meet"
    aria-hidden="true"
    focusable="false"
  >
    <defs>
      <linearGradient :id="gradientId" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" :stop-color="color" stop-opacity="0.26" />
        <stop offset="100%" :stop-color="color" stop-opacity="0" />
      </linearGradient>
    </defs>
    <path v-if="areaPath" :d="areaPath" :fill="`url(#${gradientId})`" />
    <path
      :d="linePath"
      fill="none"
      :stroke="color"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      vector-effect="non-scaling-stroke"
    />
    <circle
      v-if="lastPoint"
      :cx="lastPoint.x"
      :cy="lastPoint.y"
      r="2.6"
      :fill="color"
      stroke="#ffffff"
      stroke-width="1.4"
      vector-effect="non-scaling-stroke"
    />
  </svg>
</template>

<style scoped lang="less">
.sparkline {
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
}
</style>
