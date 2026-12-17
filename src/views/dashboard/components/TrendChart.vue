<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { graphic, type EChartsCoreOption } from 'echarts/core'
import type { DashboardTrend } from '@/types'
import { formatMoney, formatNumber } from '@/utils/format'
import { toRgba } from '../utils/color'
import { escapeHtml, formatAxisMoney } from '../utils/format'
import { useEChart } from '../composables/useEChart'
import SectionCard from './SectionCard.vue'
import EmptyState from './EmptyState.vue'

const props = defineProps<{
  trend: DashboardTrend
  range: 7 | 30
  primaryColor: string
}>()

interface TooltipParam {
  axisValue?: string | number
  dataIndex?: number
}

const chartRef = ref<HTMLElement | null>(null)
const { setOption } = useEChart(chartRef)

const hasData = computed(() => props.trend.dates.length > 0)
const totalRevenue = computed(() => props.trend.revenue.reduce((sum, value) => sum + (Number(value) || 0), 0))
const totalOrders = computed(() => props.trend.orders.reduce((sum, value) => sum + (Number(value) || 0), 0))
const subtitle = computed(() => `近 ${props.range} 天每日成交金额与有效订单量`)
const ariaLabel = computed(() =>
  hasData.value
    ? `收入与订单趋势图，近 ${props.range} 天，总收入 ${formatMoney(totalRevenue.value, 0)} 元，总订单 ${formatNumber(totalOrders.value)} 笔`
    : '收入与订单趋势图，暂无数据',
)

function buildTooltip(params: unknown): string {
  const list = (Array.isArray(params) ? params : [params]) as TooltipParam[]
  const first = list[0]
  if (!first) return ''
  const index = typeof first.dataIndex === 'number' ? first.dataIndex : 0
  const date = escapeHtml(props.trend.dates[index] ?? first.axisValue ?? '')
  const revenue = Number(props.trend.revenue[index] ?? 0)
  const orders = Number(props.trend.orders[index] ?? 0)
  const primary = escapeHtml(props.primaryColor)
  return [
    '<div style="min-width:150px;font-family:inherit">',
    `<div style="margin-bottom:7px;font-size:12px;font-weight:600;opacity:.92">${date}</div>`,
    '<div style="display:flex;align-items:center;justify-content:space-between;gap:26px;font-size:12px;line-height:1.95">',
    `<span style="display:inline-flex;align-items:center;gap:6px"><span style="display:inline-block;width:7px;height:7px;border-radius:50%;background:${primary}"></span>销售额</span>`,
    `<strong style="font-weight:600">¥${formatMoney(revenue, 0)}</strong>`,
    '</div>',
    '<div style="display:flex;align-items:center;justify-content:space-between;gap:26px;font-size:12px;line-height:1.95">',
    `<span style="display:inline-flex;align-items:center;gap:6px"><span style="display:inline-block;width:7px;height:7px;border-radius:2px;background:${primary};opacity:.5"></span>订单量</span>`,
    `<strong style="font-weight:600">${formatNumber(orders)} 笔</strong>`,
    '</div>',
    '</div>',
  ].join('')
}

function buildOption(): EChartsCoreOption {
  const dates = props.trend.dates
  const revenue = props.trend.revenue
  const orders = props.trend.orders
  const primary = props.primaryColor
  const showSymbol = dates.length > 0 && dates.length <= 10

  return {
    animationDuration: 620,
    animationEasing: 'cubicOut',
    grid: { top: 14, left: 4, right: 8, bottom: 4, containLabel: true },
    tooltip: {
      trigger: 'axis',
      confine: true,
      backgroundColor: 'rgba(15, 23, 42, 0.92)',
      borderWidth: 0,
      padding: [10, 12],
      textStyle: { color: '#ffffff', fontSize: 12 },
      extraCssText: 'border-radius: 10px; box-shadow: 0 12px 32px rgba(15, 23, 42, 0.24);',
      axisPointer: {
        type: 'line',
        lineStyle: { color: '#cbd5e1', width: 1, type: 'dashed' },
      },
      formatter: buildTooltip,
    },
    xAxis: {
      type: 'category',
      boundaryGap: true,
      data: [...dates],
      axisLine: { lineStyle: { color: '#e4e7ec' } },
      axisTick: { show: false },
      axisLabel: {
        color: '#98a2b3',
        fontSize: 11,
        margin: 12,
        interval: dates.length > 10 ? 'auto' : 0,
        hideOverlap: true,
      },
    },
    yAxis: [
      {
        type: 'value',
        splitNumber: 4,
        minInterval: 1,
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          color: '#98a2b3',
          fontSize: 11,
          margin: 12,
          formatter: (value: number) => formatAxisMoney(value),
        },
        splitLine: { lineStyle: { color: '#eef1f5', type: 'dashed' } },
      },
      {
        type: 'value',
        splitNumber: 4,
        minInterval: 1,
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          color: '#98a2b3',
          fontSize: 11,
          margin: 12,
          formatter: (value: number) => String(Math.round(value)),
        },
        splitLine: { show: false },
      },
    ],
    series: [
      {
        name: '销售额',
        type: 'line',
        data: [...revenue],
        smooth: 0.32,
        smoothMonotone: 'x',
        showSymbol,
        symbol: 'circle',
        symbolSize: 7,
        itemStyle: { color: primary, borderColor: '#ffffff', borderWidth: 2 },
        lineStyle: {
          color: primary,
          width: 2.5,
          shadowColor: toRgba(primary, 0.24),
          shadowBlur: 10,
          shadowOffsetY: 6,
        },
        areaStyle: {
          color: new graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: toRgba(primary, 0.26) },
            { offset: 1, color: toRgba(primary, 0.015) },
          ]),
        },
        emphasis: { focus: 'series', scale: 1.1 },
        z: 3,
      },
      {
        name: '订单量',
        type: 'bar',
        yAxisIndex: 1,
        data: [...orders],
        barMaxWidth: 16,
        itemStyle: { color: toRgba(primary, 0.24), borderRadius: [4, 4, 0, 0] },
        emphasis: { itemStyle: { color: toRgba(primary, 0.42) } },
        z: 1,
      },
    ],
  }
}

function render(): void {
  setOption(buildOption())
}

onMounted(render)

watch([() => props.trend, () => props.range, () => props.primaryColor], render, { flush: 'post' })
</script>

<template>
  <SectionCard class="trend-card" title="收入与订单趋势" :subtitle="subtitle">
    <template #extra>
      <div class="trend-summary" aria-label="本周期汇总">
        <div class="trend-summary__item">
          <span class="trend-summary__mark trend-summary__mark--line" :style="{ background: primaryColor }" aria-hidden="true" />
          <span class="trend-summary__label">总收入</span>
          <strong class="trend-summary__value">¥{{ formatMoney(totalRevenue, 0) }}</strong>
        </div>
        <span class="trend-summary__divider" aria-hidden="true" />
        <div class="trend-summary__item">
          <span
            class="trend-summary__mark trend-summary__mark--bar"
            :style="{ background: toRgba(primaryColor, 0.32) }"
            aria-hidden="true"
          />
          <span class="trend-summary__label">总订单</span>
          <strong class="trend-summary__value">{{ formatNumber(totalOrders) }} 笔</strong>
        </div>
      </div>
    </template>

    <div class="trend-chart">
      <div
        ref="chartRef"
        class="trend-chart__canvas"
        :class="{ 'is-empty': !hasData }"
        role="img"
        :aria-label="ariaLabel"
      />
      <EmptyState
        v-if="!hasData"
        class="trend-chart__empty"
        title="暂无趋势数据"
        description="当前统计周期内还没有成交记录，换个时间范围试试"
      />
    </div>
  </SectionCard>
</template>

<style scoped lang="less">
.trend-summary {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px 12px;
  padding: 5px 10px;
  border: 1px solid var(--app-border-light, #eef1f5);
  border-radius: 10px;
  background: var(--app-bg, #f4f6fa);
}

.trend-summary__item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  white-space: nowrap;
  line-height: 1.5;
}

.trend-summary__mark {
  display: inline-block;
  flex: 0 0 auto;
}

.trend-summary__mark--line {
  width: 9px;
  height: 9px;
  border-radius: 50%;
}

.trend-summary__mark--bar {
  width: 8px;
  height: 8px;
  border-radius: 2px;
}

.trend-summary__label {
  color: var(--app-text-secondary, #667085);
  font-size: 11.5px;
}

.trend-summary__value {
  color: var(--app-text-strong, #101828);
  font-size: 12.5px;
  font-weight: 650;
  font-variant-numeric: tabular-nums;
}

.trend-summary__divider {
  width: 1px;
  height: 11px;
  background: var(--app-border, #e4e7ec);
}

.trend-chart {
  position: relative;
  display: flex;
  flex: 1;
  min-height: 292px;
}

.trend-chart__canvas {
  flex: 1;
  width: 100%;
  min-height: 292px;
  height: 100%;
  transition: opacity 0.2s ease;
}

.trend-chart__canvas.is-empty {
  opacity: 0;
}

.trend-chart__empty {
  position: absolute;
  inset: 0;
}

@media (max-width: 767px) {
  .trend-summary {
    padding: 4px 8px;
    gap: 4px 9px;
  }

  .trend-chart,
  .trend-chart__canvas {
    min-height: 250px;
  }
}
</style>
