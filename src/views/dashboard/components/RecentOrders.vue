<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowRightOutlined } from '@ant-design/icons-vue'
import type { TableColumnsType } from 'ant-design-vue'
import type { OrderChannel, OrderRecord, OrderStatus } from '@/types'
import { ORDER_CHANNEL_MAP, ORDER_STATUS_META } from '@/config/order'
import { useAuthStore } from '@/stores/auth'
import { formatDateTime, formatMoney, maskPhone, relativeTime } from '@/utils/format'
import SectionCard from './SectionCard.vue'
import EmptyState from './EmptyState.vue'

const props = defineProps<{
  orders: OrderRecord[]
  range: 7 | 30
}>()

const router = useRouter()
const authStore = useAuthStore()

const canView = computed(() => authStore.hasPermission('business:order:view'))
const canList = computed(() => authStore.hasPermission('business:order:list'))
const subtitle = computed(() =>
  props.orders.length
    ? `近 ${props.range} 天最新 ${props.orders.length} 笔订单`
    : `近 ${props.range} 天订单记录`,
)

const columns: TableColumnsType<OrderRecord> = [
  { title: '订单编号', key: 'order', width: 144 },
  { title: '客户', key: 'customer', width: 104 },
  { title: '商品', key: 'product', width: 140 },
  { title: '金额', key: 'amount', width: 90, align: 'right' },
  { title: '渠道', key: 'channel', width: 84 },
  { title: '状态', key: 'status', width: 78 },
]

const FALLBACK_STATUS = { label: '未知状态', color: '#667085', bg: '#f2f4f7' }

function statusMeta(status: string): { label: string; color: string; bg: string } {
  return ORDER_STATUS_META[status as OrderStatus] ?? FALLBACK_STATUS
}

function channelMeta(channel: string): { label: string; color: string } {
  return ORDER_CHANNEL_MAP[channel as OrderChannel] ?? { label: '其他渠道', color: '#98a2b3' }
}

function openOrder(record: { id: number }): void {
  if (!canView.value) return
  void router.push(`/business/order/${record.id}`)
}

function customRow(record: { id: number }) {
  return {
    onClick: () => openOrder(record),
    style: canView.value ? { cursor: 'pointer' } : undefined,
  }
}
</script>

<template>
  <SectionCard class="recent-orders" title="最近订单" :subtitle="subtitle">
    <template #extra>
      <router-link v-if="canList" to="/business/order" class="recent-orders__more">
        查看全部
        <ArrowRightOutlined aria-hidden="true" />
      </router-link>
    </template>

    <EmptyState
      v-if="!orders.length"
      title="暂无订单"
      description="当前统计周期内还没有订单记录"
    />
    <template v-else>
      <a-table
        class="recent-orders__table"
        :columns="columns"
        :data-source="orders"
        :pagination="false"
        row-key="id"
        :custom-row="customRow"
        :scroll="{ x: 640 }"
        size="middle"
      >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'order'">
          <div class="order-cell">
            <router-link
              v-if="canView"
              :to="`/business/order/${record.id}`"
              class="order-no order-no--link"
              @click.stop
            >
              {{ record.orderNo }}
            </router-link>
            <span v-else class="order-no">{{ record.orderNo }}</span>
            <span class="order-time" :title="formatDateTime(record.createdAt)">
              {{ relativeTime(record.createdAt) }}
            </span>
          </div>
        </template>

        <template v-else-if="column.key === 'customer'">
          <div class="customer-cell">
            <span class="customer-name">{{ record.customerName }}</span>
            <span class="customer-phone mono">{{ maskPhone(record.customerPhone) }}</span>
          </div>
        </template>

        <template v-else-if="column.key === 'product'">
          <div class="product-cell">
            <span class="product-cell__name" :title="record.productName">{{ record.productName }}</span>
            <span class="product-cell__qty">× {{ record.quantity }}</span>
          </div>
        </template>

        <template v-else-if="column.key === 'amount'">
          <span class="amount-cell" :title="`¥${formatMoney(record.amount, 2)}`">
            ¥{{ formatMoney(record.amount, 0) }}
          </span>
        </template>

        <template v-else-if="column.key === 'channel'">
          <span class="channel-cell">
            <span
              class="channel-cell__dot"
              :style="{ background: channelMeta(record.channel).color }"
              aria-hidden="true"
            />
            {{ channelMeta(record.channel).label }}
          </span>
        </template>

        <template v-else-if="column.key === 'status'">
          <span
            class="status-pill"
            :style="{
              color: statusMeta(record.status).color,
              background: statusMeta(record.status).bg,
            }"
          >
            <span
              class="status-pill__dot"
              :style="{ background: statusMeta(record.status).color }"
              aria-hidden="true"
            />
            {{ statusMeta(record.status).label }}
          </span>
        </template>
      </template>
      </a-table>

      <!-- 小屏使用紧凑卡片列表，避免表格必须横向滚动才能看到金额与状态 -->
      <ul class="order-cards" aria-label="最近订单列表">
        <li
          v-for="record in orders"
          :key="record.id"
          class="order-card"
          :class="{ 'is-clickable': canView }"
          @click="openOrder(record)"
        >
          <div class="order-card__top">
            <router-link
              v-if="canView"
              :to="`/business/order/${record.id}`"
              class="order-no order-no--link"
              @click.stop
            >
              {{ record.orderNo }}
            </router-link>
            <span v-else class="order-no">{{ record.orderNo }}</span>
            <span
              class="status-pill"
              :style="{
                color: statusMeta(record.status).color,
                background: statusMeta(record.status).bg,
              }"
            >
              <span
                class="status-pill__dot"
                :style="{ background: statusMeta(record.status).color }"
                aria-hidden="true"
              />
              {{ statusMeta(record.status).label }}
            </span>
          </div>
          <div class="order-card__mid">
            <span class="order-card__product" :title="record.productName">
              {{ record.productName }}
              <i>× {{ record.quantity }}</i>
            </span>
            <span class="amount-cell" :title="`¥${formatMoney(record.amount, 2)}`">
              ¥{{ formatMoney(record.amount, 0) }}
            </span>
          </div>
          <div class="order-card__meta">
            <span>{{ record.customerName }}</span>
            <span class="channel-cell">
              <span
                class="channel-cell__dot"
                :style="{ background: channelMeta(record.channel).color }"
                aria-hidden="true"
              />
              {{ channelMeta(record.channel).label }}
            </span>
            <span class="order-card__time" :title="formatDateTime(record.createdAt)">
              {{ relativeTime(record.createdAt) }}
            </span>
          </div>
        </li>
      </ul>
    </template>
  </SectionCard>
</template>

<style scoped lang="less">
.recent-orders__more {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  border-radius: 8px;
  color: var(--color-primary, #1677ff);
  font-size: 12.5px;
  font-weight: 500;
  line-height: 1.5;
  transition: background-color 0.18s ease;
}

.recent-orders__more:hover {
  background: rgba(var(--primary-rgb, 22, 119, 255), 0.08);
}

.recent-orders__more :deep(.anticon) {
  font-size: 10px;
  transition: transform 0.18s ease;
}

.recent-orders__more:hover :deep(.anticon) {
  transform: translateX(2px);
}

.recent-orders :deep(.ant-table-wrapper) {
  flex: 1;
}

.recent-orders :deep(.ant-table) {
  background: transparent;
  color: var(--app-text, #1f2937);
  font-size: 13px;
}

.recent-orders :deep(.ant-table-container) {
  border: none;
}

.recent-orders :deep(.ant-table-content) {
  overflow-x: auto;
}

.recent-orders :deep(.ant-table-thead > tr > th) {
  padding: 7px 8px;
  border-bottom: 1px solid var(--app-border-light, #eef1f5);
  background: transparent;
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 11.5px;
  font-weight: 500;
  letter-spacing: 0.01em;
  line-height: 1.5;
  white-space: nowrap;
}

.recent-orders :deep(.ant-table-thead > tr > th::before) {
  display: none;
}

.recent-orders :deep(.ant-table-tbody > tr > td) {
  padding: 11px 8px;
  border-bottom: 1px solid var(--app-border-light, #eef1f5);
  vertical-align: middle;
}

.recent-orders :deep(.ant-table-tbody > tr:last-child > td) {
  border-bottom: none;
}

.recent-orders :deep(.ant-table-tbody > tr.ant-table-row:hover > td) {
  background: #f8fafc;
}

.recent-orders :deep(.ant-table-thead > tr > th:first-child),
.recent-orders :deep(.ant-table-tbody > tr > td:first-child) {
  padding-left: 0;
}

.recent-orders :deep(.ant-table-thead > tr > th:last-child),
.recent-orders :deep(.ant-table-tbody > tr > td:last-child) {
  padding-right: 0;
}

.recent-orders :deep(.ant-table-tbody > tr > td.ant-table-cell-row-hover) {
  background: #f8fafc;
}

.recent-orders :deep(.ant-table-placeholder) {
  border-bottom: none;
}

.order-cell,
.customer-cell {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.order-no {
  overflow: hidden;
  color: var(--app-text, #1f2937);
  font-family: 'SFMono-Regular', 'JetBrains Mono', Menlo, Consolas, 'PingFang SC', monospace;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: -0.01em;
  line-height: 1.55;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.order-no--link {
  color: var(--color-primary, #1677ff);
  transition: color 0.16s ease;
}

.order-no--link:hover {
  color: var(--color-primary, #1677ff);
  text-decoration: underline;
  text-underline-offset: 3px;
}

.order-time {
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 11px;
  line-height: 1.5;
  white-space: nowrap;
}

.customer-name {
  overflow: hidden;
  color: var(--app-text, #1f2937);
  font-size: 13px;
  font-weight: 500;
  line-height: 1.55;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.customer-phone {
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 10.5px;
  line-height: 1.5;
  white-space: nowrap;
}

.product-cell {
  display: flex;
  align-items: baseline;
  gap: 4px;
  min-width: 0;
}

.product-cell__name {
  overflow: hidden;
  color: var(--app-text, #1f2937);
  font-size: 12.5px;
  line-height: 1.55;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.product-cell__qty {
  flex: 0 0 auto;
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 11px;
  line-height: 1.55;
  white-space: nowrap;
}

.amount-cell {
  color: var(--app-text-strong, #101828);
  font-size: 13px;
  font-weight: 650;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.channel-cell {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--app-text-secondary, #667085);
  font-size: 12px;
  line-height: 1.55;
  white-space: nowrap;
}

.channel-cell__dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  flex: 0 0 auto;
}

.status-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 22px;
  padding: 0 7px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 550;
  line-height: 1;
  white-space: nowrap;
}

.status-pill__dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  flex: 0 0 auto;
}

@media (max-width: 767px) {
  .recent-orders :deep(.ant-table-thead > tr > th) {
    padding: 6px 8px;
  }

  .recent-orders :deep(.ant-table-tbody > tr > td) {
    padding: 10px 8px;
  }
}

/* ---------------- 小屏订单卡片列表 ---------------- */
.order-cards {
  display: none;
  margin: 0;
  padding: 0;
  list-style: none;
}

@media (max-width: 700px) {
  .recent-orders__table {
    display: none;
  }

  .order-cards {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .order-card {
    margin: 0 -8px;
    padding: 11px 8px;
    border-top: 1px solid var(--app-border-light, #eef1f5);
    transition: background-color 0.18s ease;
  }

  .order-card:first-child {
    padding-top: 3px;
    border-top: none;
  }

  .order-card:last-child {
    padding-bottom: 3px;
  }

  .order-card.is-clickable {
    cursor: pointer;
  }

  .order-card:hover {
    border-radius: 10px;
    background: #f8fafc;
  }

  .order-card__top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .order-card__mid {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 10px;
    margin-top: 5px;
  }

  .order-card__product {
    min-width: 0;
    overflow: hidden;
    color: var(--app-text, #1f2937);
    font-size: 13px;
    font-weight: 600;
    line-height: 1.55;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .order-card__product i {
    margin-left: 2px;
    color: var(--app-text-tertiary, #98a2b3);
    font-size: 11px;
    font-style: normal;
    font-weight: 400;
  }

  .order-card__meta {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 4px 10px;
    margin-top: 5px;
    color: var(--app-text-secondary, #667085);
    font-size: 11.5px;
    line-height: 1.55;
  }

  .order-card__time {
    margin-left: auto;
    color: var(--app-text-tertiary, #98a2b3);
  }
}

@media (prefers-reduced-motion: reduce) {
  .order-card {
    transition: none;
  }
}
</style>
