<script setup lang="ts">
import { computed, type Component } from 'vue'
import {
  AccountBookOutlined,
  ArrowDownOutlined,
  ArrowUpOutlined,
  MinusOutlined,
  ShoppingCartOutlined,
  TeamOutlined,
  WalletOutlined,
} from '@ant-design/icons-vue'
import type { DashboardStat } from '@/types'
import { formatMoney, formatNumber } from '@/utils/format'
import { formatDelta } from '../utils/format'
import { rgbChannels } from '../utils/color'
import Sparkline from './Sparkline.vue'

const props = defineProps<{
  stat: DashboardStat
  /** 跟随「界面设置」主色，收入卡的强调色实时联动 */
  primaryColor: string
}>()

const ICON_MAP: Record<DashboardStat['key'], Component> = {
  revenue: AccountBookOutlined,
  orders: ShoppingCartOutlined,
  customers: TeamOutlined,
  avgOrderValue: WalletOutlined,
}

const HINT_MAP: Record<DashboardStat['key'], string> = {
  revenue: '累计成交金额',
  orders: '不含已取消订单',
  customers: '去重成交客户数',
  avgOrderValue: '销售额 / 有效订单',
}

/** 收入卡使用主题主色；其余指标使用稳定的辅助强调色。 */
const ACCENT_MAP: Record<DashboardStat['key'], string | null> = {
  revenue: null,
  orders: '#0d9488',
  customers: '#7c5cfc',
  avgOrderValue: '#e08a00',
}

const icon = computed<Component>(() => ICON_MAP[props.stat.key] ?? AccountBookOutlined)
const hint = computed(() => HINT_MAP[props.stat.key] ?? '')
const accent = computed(() => ACCENT_MAP[props.stat.key] ?? props.primaryColor)
const cardStyle = computed<Record<string, string>>(() => ({
  '--stat-color': accent.value,
  '--stat-rgb': rgbChannels(accent.value),
}))

const trend = computed(() => (Number.isFinite(props.stat.trend) ? props.stat.trend : 0))
const deltaText = computed(() => formatDelta(trend.value))
const trendClass = computed(() => {
  if (trend.value > 0) return 'is-up'
  if (trend.value < 0) return 'is-down'
  return 'is-flat'
})
const trendTitle = computed(() => {
  const action = trend.value > 0 ? '增长' : trend.value < 0 ? '下降' : '持平'
  return `${props.stat.comparison || '较上期'}${action} ${trend.value === 0 ? '' : deltaText.value}`.trim()
})

const valueText = computed(() => {
  const value = Number.isFinite(props.stat.value) ? props.stat.value : 0
  const precision = Math.max(0, Math.min(4, Math.round(props.stat.precision ?? 0)))
  if (props.stat.prefix === '¥' || precision > 0) return formatMoney(value, precision)
  return formatNumber(value)
})
</script>

<template>
  <article class="stat-card" :style="cardStyle">
    <header class="stat-card__head">
      <span class="stat-card__icon" aria-hidden="true">
        <component :is="icon" />
      </span>
      <div class="stat-card__heading">
        <h3 class="stat-card__title">{{ stat.title }}</h3>
        <p v-if="hint" class="stat-card__hint">{{ hint }}</p>
      </div>
      <span class="stat-card__trend" :class="trendClass" :title="trendTitle">
        <ArrowUpOutlined v-if="trend > 0" aria-hidden="true" />
        <ArrowDownOutlined v-else-if="trend < 0" aria-hidden="true" />
        <MinusOutlined v-else aria-hidden="true" />
        <span>{{ trend === 0 ? '持平' : deltaText }}</span>
      </span>
    </header>

    <div class="stat-card__value">
      <span v-if="stat.prefix" class="stat-card__prefix">{{ stat.prefix }}</span>
      <span class="stat-card__number">{{ valueText }}</span>
      <span v-if="stat.suffix" class="stat-card__suffix">{{ stat.suffix }}</span>
    </div>

    <footer class="stat-card__foot">
      <span class="stat-card__comparison" :title="trendTitle">{{ stat.comparison }}</span>
      <span class="stat-card__spark" aria-hidden="true">
        <Sparkline :data="stat.sparkline" :color="accent" />
      </span>
    </footer>
  </article>
</template>

<style scoped lang="less">
.stat-card {
  position: relative;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 148px;
  padding: 17px 18px 15px;
  overflow: hidden;
  border: 1px solid var(--app-border-light, #eef1f5);
  border-radius: var(--app-radius-card, 14px);
  background:
    radial-gradient(170px 100px at 100% 0%, rgba(var(--stat-rgb), 0.085), transparent 72%),
    var(--app-surface, #ffffff);
  box-shadow: var(--app-shadow-card, 0 1px 2px rgba(16, 24, 40, 0.03), 0 6px 20px rgba(15, 23, 42, 0.035));
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease,
    border-color 0.2s ease;
}

.stat-card:hover {
  transform: translateY(-2px);
  border-color: rgba(var(--stat-rgb), 0.22);
  box-shadow: 0 12px 28px rgba(15, 23, 42, 0.085);
}

.stat-card__head {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.stat-card__icon {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 11px;
  background: rgba(var(--stat-rgb), 0.1);
  color: var(--stat-color);
  font-size: 18px;
}

.stat-card__heading {
  flex: 1;
  min-width: 0;
}

.stat-card__title {
  margin: 0;
  color: var(--app-text, #1f2937);
  font-size: 13px;
  font-weight: 600;
  line-height: 1.4;
  white-space: nowrap;
}

.stat-card__hint {
  margin: 2px 0 0;
  overflow: hidden;
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 11px;
  line-height: 1.4;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.stat-card__trend {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 3px;
  height: 24px;
  padding: 0 7px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 650;
  font-variant-numeric: tabular-nums;
  line-height: 1;
  white-space: nowrap;
}

.stat-card__trend :deep(.anticon) {
  font-size: 10px;
}

.stat-card__trend.is-up {
  background: #ecfdf3;
  color: #067647;
}

.stat-card__trend.is-down {
  background: #fef3f2;
  color: #d92d20;
}

.stat-card__trend.is-flat {
  background: #f2f4f7;
  color: #667085;
}

.stat-card__value {
  display: flex;
  align-items: baseline;
  gap: 2px;
  min-width: 0;
  margin-top: 13px;
  color: var(--app-text-strong, #101828);
  font-variant-numeric: tabular-nums;
  line-height: 1.15;
}

.stat-card__number {
  font-size: 27px;
  font-weight: 700;
  letter-spacing: -0.025em;
}

.stat-card__prefix {
  margin-right: 1px;
  font-size: 16px;
  font-weight: 600;
}

.stat-card__suffix {
  margin-left: 4px;
  color: var(--app-text-secondary, #667085);
  font-size: 12.5px;
  font-weight: 500;
}

.stat-card__foot {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
  margin-top: auto;
  padding-top: 12px;
}

.stat-card__comparison {
  overflow: hidden;
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 11.5px;
  line-height: 1.5;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.stat-card__spark {
  display: block;
  flex: 0 0 auto;
  width: 78px;
  height: 32px;
}

@media (max-width: 767px) {
  .stat-card {
    min-height: 136px;
    padding: 14px 15px 12px;
  }

  .stat-card__number {
    font-size: 25px;
  }
}
</style>
