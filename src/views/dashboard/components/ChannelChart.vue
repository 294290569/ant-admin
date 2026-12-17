<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { BulbOutlined } from '@ant-design/icons-vue'
import type { EChartsCoreOption } from 'echarts/core'
import type { ChannelShareItem } from '@/types'
import { compactNumber, formatMoney } from '@/utils/format'
import { escapeHtml } from '../utils/format'
import { useEChart } from '../composables/useEChart'
import SectionCard from './SectionCard.vue'
import EmptyState from './EmptyState.vue'

const props = defineProps<{
  channelShare: ChannelShareItem[]
}>()

interface PieTooltipParam {
  name?: string
  value?: number
  percent?: number
  color?: string
}

const chartRef = ref<HTMLElement | null>(null)
const { setOption, dispatchAction } = useEChart(chartRef)

const channels = computed(() =>
  props.channelShare
    .filter((item) => Number(item.value) > 0)
    .slice()
    .sort((a, b) => b.value - a.value),
)
const total = computed(() => channels.value.reduce((sum, item) => sum + (Number(item.value) || 0), 0))
const hasData = computed(() => channels.value.length > 0 && total.value > 0)
const topChannel = computed(() => channels.value[0] ?? null)
const topShare = computed(() => {
  if (!topChannel.value || !total.value) return '0.0'
  return ((topChannel.value.value / total.value) * 100).toFixed(1)
})
const totalText = computed(() => `¥${compactNumber(total.value)}`)
const fullTotalText = computed(() => `¥${formatMoney(total.value, 0)}`)

function shareOf(value: number): string {
  if (!total.value) return '0.0'
  return ((value / total.value) * 100).toFixed(1)
}

function buildTooltip(params: unknown): string {
  const item = params as PieTooltipParam
  const name = escapeHtml(item.name ?? '')
  const value = Number(item.value ?? 0)
  const percent = Number(item.percent ?? 0)
  return [
    '<div style="min-width:132px;font-family:inherit">',
    `<div style="display:flex;align-items:center;gap:6px;margin-bottom:5px;font-size:12px;font-weight:600"><span style="display:inline-block;width:7px;height:7px;border-radius:50%;background:${escapeHtml(item.color || '#ffffff')}"></span>${name}</div>`,
    `<div style="display:flex;justify-content:space-between;gap:22px;font-size:12px;line-height:1.9"><span style="opacity:.72">成交额</span><strong style="font-weight:600">¥${formatMoney(value, 0)}</strong></div>`,
    `<div style="display:flex;justify-content:space-between;gap:22px;font-size:12px;line-height:1.9"><span style="opacity:.72">占比</span><strong style="font-weight:600">${percent.toFixed(1)}%</strong></div>`,
    '</div>',
  ].join('')
}

function buildOption(): EChartsCoreOption {
  return {
    animationDuration: 620,
    animationEasing: 'cubicOut',
    tooltip: {
      trigger: 'item',
      confine: true,
      backgroundColor: 'rgba(15, 23, 42, 0.92)',
      borderWidth: 0,
      padding: [10, 12],
      textStyle: { color: '#ffffff', fontSize: 12 },
      extraCssText: 'border-radius: 10px; box-shadow: 0 12px 32px rgba(15, 23, 42, 0.24);',
      formatter: buildTooltip,
    },
    series: [
      {
        name: '渠道成交占比',
        type: 'pie',
        radius: ['63%', '86%'],
        center: ['50%', '50%'],
        startAngle: 92,
        avoidLabelOverlap: false,
        itemStyle: { borderColor: '#ffffff', borderWidth: 3, borderRadius: 5 },
        label: { show: false },
        labelLine: { show: false },
        emphasis: {
          scale: true,
          scaleSize: 5,
          itemStyle: { shadowBlur: 18, shadowColor: 'rgba(15, 23, 42, 0.22)' },
        },
        data: channels.value.map((item) => ({
          name: item.name,
          value: item.value,
          itemStyle: { color: item.color },
        })),
        animationType: 'scale',
        animationDelay: (index: number) => index * 70,
      },
    ],
  }
}

function render(): void {
  setOption(buildOption())
}

function highlight(index: number): void {
  dispatchAction({ type: 'highlight', seriesIndex: 0, dataIndex: index })
}

function downplay(index: number): void {
  dispatchAction({ type: 'downplay', seriesIndex: 0, dataIndex: index })
}

onMounted(render)

watch(() => props.channelShare, render, { flush: 'post' })
</script>

<template>
  <SectionCard class="channel-card" title="渠道成交占比" subtitle="各渠道销售额分布">
    <div class="channel-body">
      <div class="channel-chart">
        <div
          ref="chartRef"
          class="channel-chart__canvas"
          :class="{ 'is-empty': !hasData }"
          role="img"
          :aria-label="
            hasData
              ? `渠道成交占比环形图，成交总额 ${fullTotalText}，主力渠道 ${topChannel?.name ?? ''} 占比 ${topShare}%`
              : '渠道成交占比环形图，暂无数据'
          "
        />
        <div v-if="hasData" class="channel-chart__center" aria-hidden="true">
          <span class="channel-chart__center-label">成交总额</span>
          <strong class="channel-chart__center-value" :title="fullTotalText">{{ totalText }}</strong>
          <span class="channel-chart__center-sub">{{ channels.length }} 个渠道</span>
        </div>
        <EmptyState
          v-if="!hasData"
          class="channel-chart__empty"
          title="暂无渠道数据"
          description="当前统计周期内还没有渠道成交记录"
        />
      </div>

      <ul v-if="hasData" class="channel-legend" aria-label="渠道成交额明细">
        <li
          v-for="(item, index) in channels"
          :key="item.name"
          class="channel-legend__item"
          tabindex="0"
          @mouseenter="highlight(index)"
          @mouseleave="downplay(index)"
          @focus="highlight(index)"
          @blur="downplay(index)"
        >
          <span class="channel-legend__dot" :style="{ background: item.color }" aria-hidden="true" />
          <div class="channel-legend__text">
            <div class="channel-legend__row">
              <span class="channel-legend__name">{{ item.name }}</span>
              <span class="channel-legend__percent">{{ shareOf(item.value) }}%</span>
            </div>
            <div class="channel-legend__value">¥{{ formatMoney(item.value, 0) }}</div>
          </div>
        </li>
      </ul>
    </div>

    <div v-if="hasData" class="channel-foot">
      <BulbOutlined class="channel-foot__icon" aria-hidden="true" />
      <span>
        主力渠道
        <strong>{{ topChannel?.name }}</strong>
        贡献
        <strong>{{ topShare }}%</strong>
        成交额
      </span>
    </div>
  </SectionCard>
</template>

<style scoped lang="less">
.channel-body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 14px;
  min-height: 0;
}

.channel-chart {
  position: relative;
  width: 100%;
  height: 196px;
  flex: 0 0 auto;
}

.channel-chart__canvas {
  width: 100%;
  height: 100%;
  transition: opacity 0.2s ease;
}

.channel-chart__canvas.is-empty {
  opacity: 0;
}

.channel-chart__center {
  position: absolute;
  top: 50%;
  left: 50%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  width: 112px;
  padding: 0 4px;
  text-align: center;
  pointer-events: none;
  transform: translate(-50%, -50%);
}

.channel-chart__center-label {
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 11px;
  letter-spacing: 0.02em;
  line-height: 1.4;
}

.channel-chart__center-value {
  color: var(--app-text-strong, #101828);
  font-size: 19px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.02em;
  line-height: 1.35;
  white-space: nowrap;
}

.channel-chart__center-sub {
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 10.5px;
  line-height: 1.4;
}

.channel-chart__empty {
  position: absolute;
  inset: 0;
  min-height: 0;
}

.channel-legend {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.channel-legend__item {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  min-width: 0;
  padding: 8px 10px;
  border: 1px solid var(--app-border-light, #eef1f5);
  border-radius: 10px;
  background: #fbfcfe;
  outline: none;
  transition:
    border-color 0.18s ease,
    background-color 0.18s ease;
  cursor: default;
}

.channel-legend__item:hover,
.channel-legend__item:focus-visible {
  border-color: var(--app-border, #e4e7ec);
  background: #ffffff;
}

.channel-legend__item:focus-visible {
  box-shadow: 0 0 0 2px rgba(var(--primary-rgb, 22, 119, 255), 0.25);
}

.channel-legend__dot {
  flex: 0 0 auto;
  width: 8px;
  height: 8px;
  margin-top: 5px;
  border-radius: 50%;
}

.channel-legend__text {
  flex: 1;
  min-width: 0;
}

.channel-legend__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  min-width: 0;
}

.channel-legend__name {
  overflow: hidden;
  color: var(--app-text, #1f2937);
  font-size: 12px;
  font-weight: 500;
  line-height: 1.5;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.channel-legend__percent {
  flex: 0 0 auto;
  color: var(--app-text-secondary, #667085);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  line-height: 1.5;
}

.channel-legend__value {
  margin-top: 1px;
  color: var(--app-text-strong, #101828);
  font-size: 13px;
  font-weight: 650;
  font-variant-numeric: tabular-nums;
  line-height: 1.5;
}

.channel-foot {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin-top: 14px;
  padding-top: 11px;
  border-top: 1px dashed var(--app-border-light, #eef1f5);
  color: var(--app-text-secondary, #667085);
  font-size: 12px;
  line-height: 1.55;
}

.channel-foot__icon {
  flex: 0 0 auto;
  margin-top: 2px;
  color: var(--color-primary, #1677ff);
  font-size: 13px;
}

.channel-foot strong {
  color: var(--app-text, #1f2937);
  font-weight: 600;
}

/* 8/4 栅格堆叠为整行后，环形图与图例左右排布，避免卡片显得空旷 */
@media (max-width: 1340px) {
  .channel-body {
    flex-direction: row;
    align-items: center;
    gap: 22px;
  }

  .channel-chart {
    flex: 0 0 206px;
    width: 206px;
    height: 206px;
  }

  .channel-legend {
    flex: 1;
    min-width: 0;
  }
}

@media (max-width: 767px) {
  .channel-chart {
    height: 188px;
  }

  .channel-body {
    flex-direction: column;
    align-items: stretch;
    gap: 12px;
  }

  .channel-chart {
    flex: 0 0 auto;
    width: 100%;
  }

  .channel-legend {
    gap: 8px;
  }

  .channel-legend__item {
    padding: 7px 9px;
  }
}

@media (max-width: 420px) {
  .channel-legend {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
