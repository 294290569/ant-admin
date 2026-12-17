<script setup lang="ts">
import { computed } from 'vue'
import type { TopProduct } from '@/types'
import { formatMoney, formatNumber } from '@/utils/format'
import { normalizeHex, toRgba } from '../utils/color'
import SectionCard from './SectionCard.vue'
import EmptyState from './EmptyState.vue'

const props = defineProps<{
  products: TopProduct[]
  range: 7 | 30
}>()

const displayProducts = computed(() => props.products.slice(0, 5))
const maxRatio = computed(() => Math.max(...displayProducts.value.map((item) => item.ratio), 1))
const subtitle = computed(() => `近 ${props.range} 天按销售额排序，展示前 5 名`)

function barWidth(ratio: number): string {
  const safeRatio = Number.isFinite(ratio) && ratio > 0 ? ratio : 0
  const width = Math.max(6, Math.min(100, Math.round((safeRatio / maxRatio.value) * 100)))
  return `${width}%`
}

function thumbStyle(item: TopProduct): Record<string, string> {
  const color = normalizeHex(item.color)
  return {
    background: toRgba(color, 0.13),
    color,
    boxShadow: `inset 0 0 0 1px ${toRgba(color, 0.16)}`,
  }
}

function fillStyle(item: TopProduct): Record<string, string> {
  const color = normalizeHex(item.color)
  return {
    width: barWidth(item.ratio),
    background: `linear-gradient(90deg, ${color}, ${toRgba(color, 0.72)})`,
  }
}
</script>

<template>
  <SectionCard class="top-products" title="热销商品 Top 5" :subtitle="subtitle">
    <EmptyState
      v-if="!displayProducts.length"
      title="暂无热销商品"
      description="当前统计周期内还没有商品成交记录"
    />
    <ol v-else class="product-list">
      <li v-for="(item, index) in displayProducts" :key="item.name" class="product-item">
        <span class="product-rank" :class="`product-rank--${index + 1}`" aria-hidden="true">{{ index + 1 }}</span>
        <span class="product-thumb" :style="thumbStyle(item)" aria-hidden="true">{{ item.name.slice(0, 1) }}</span>
        <div class="product-info">
          <div class="product-info__top">
            <span class="product-name" :title="item.name">{{ item.name }}</span>
            <span class="product-revenue" :title="`销售额 ¥${formatMoney(item.revenue, 0)}`">
              ¥{{ formatMoney(item.revenue, 0) }}
            </span>
          </div>
          <div class="product-info__meta">
            <span class="product-category" :title="item.category">{{ item.category }}</span>
            <span class="product-meta-dot" aria-hidden="true" />
            <span class="product-sales">销量 {{ formatNumber(item.sales) }} 件</span>
            <span class="product-share">占比 {{ item.ratio }}%</span>
          </div>
          <div class="product-bar" aria-hidden="true">
            <span class="product-bar__fill" :style="fillStyle(item)" />
          </div>
        </div>
      </li>
    </ol>
  </SectionCard>
</template>

<style scoped lang="less">
.product-list {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.product-item {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  min-width: 0;
  padding: 10px 0;
  border-top: 1px solid var(--app-border-light, #eef1f5);
}

.product-item:first-child {
  padding-top: 2px;
  border-top: none;
}

.product-item:last-child {
  padding-bottom: 2px;
}

.product-rank {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  margin-top: 6px;
  border-radius: 6px;
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 11.5px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  line-height: 1;
}

.product-rank--1 {
  background: linear-gradient(135deg, #fef0c7, #fde68a);
  color: #b45309;
}

.product-rank--2 {
  background: linear-gradient(135deg, #eef2f6, #e2e8f0);
  color: #475467;
}

.product-rank--3 {
  background: linear-gradient(135deg, #ffead5, #fed7aa);
  color: #b45309;
}

.product-thumb {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  margin-top: 1px;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 650;
  line-height: 1;
}

.product-info {
  flex: 1;
  min-width: 0;
}

.product-info__top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  min-width: 0;
}

.product-name {
  overflow: hidden;
  color: var(--app-text, #1f2937);
  font-size: 13px;
  font-weight: 600;
  line-height: 1.5;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.product-revenue {
  flex: 0 0 auto;
  color: var(--app-text-strong, #101828);
  font-size: 12.5px;
  font-weight: 650;
  font-variant-numeric: tabular-nums;
  line-height: 1.5;
  white-space: nowrap;
}

.product-info__meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 3px 6px;
  margin-top: 2px;
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 11px;
  line-height: 1.5;
}

.product-category {
  overflow: hidden;
  max-width: 100%;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.product-meta-dot {
  width: 2px;
  height: 2px;
  border-radius: 50%;
  background: var(--app-text-tertiary, #98a2b3);
}

.product-sales {
  white-space: nowrap;
}

.product-share {
  margin-left: auto;
  color: var(--app-text-secondary, #667085);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.product-bar {
  height: 4px;
  margin-top: 7px;
  overflow: hidden;
  border-radius: 999px;
  background: #f1f4f8;
}

.product-bar__fill {
  display: block;
  height: 100%;
  border-radius: inherit;
  transition: width 0.5s cubic-bezier(0.22, 0.61, 0.36, 1);
}

@media (max-width: 1340px) and (min-width: 768px) {
  .product-list {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    column-gap: 30px;
    align-content: start;
  }

  .product-item:nth-child(2) {
    border-top: none;
    padding-top: 2px;
  }

  .product-item:nth-child(5) {
    border-top: 1px solid var(--app-border-light, #eef1f5);
  }
}

@media (max-width: 420px) {
  .product-item {
    gap: 8px;
  }

  .product-thumb {
    width: 30px;
    height: 30px;
    border-radius: 9px;
    font-size: 13px;
  }
}
</style>
