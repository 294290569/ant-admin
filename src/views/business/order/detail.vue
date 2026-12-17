<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import dayjs from 'dayjs'
import {
  ArrowLeftOutlined,
  ClockCircleOutlined,
  CopyOutlined,
  DeleteOutlined,
  EditOutlined,
  EnvironmentOutlined,
  FileTextOutlined,
  PhoneOutlined,
  ProfileOutlined,
  ReloadOutlined,
  ShoppingOutlined,
  StopOutlined,
  UserOutlined,
  WalletOutlined,
} from '@ant-design/icons-vue'
import PageHeader from '@/components/PageHeader/index.vue'
import OrderFormModal from './components/OrderFormModal.vue'
import OrderStatusTag from './components/OrderStatusTag.vue'
import OrderChannelBadge from './components/OrderChannelBadge.vue'
import { deleteOrderApi, getOrderDetailApi } from '@/api/order'
import { ORDER_STATUS_META, PRODUCT_CATALOG } from '@/config/order'
import { usePermission } from '@/composables/usePermission'
import { useAppStore } from '@/stores/app'
import { copyText } from '@/utils/download'
import { formatDateTime, formatMoney, getInitial } from '@/utils/format'
import { ApiError } from '@/utils/http'
import { getChannelLabel, getPaymentMethodLabel } from './orderMeta'
import type { OrderRecord } from '@/types'

const route = useRoute()
const router = useRouter()
const appStore = useAppStore()
const { hasPermission } = usePermission()

const orderId = computed(() => Number(route.params.id))
const order = ref<OrderRecord | null>(null)
const loading = ref(true)
const errorCode = ref<number | null>(null)
const errorMessage = ref('')
const editOpen = ref(false)
const deleting = ref(false)

const canEdit = computed(() => hasPermission('business:order:edit'))
const canDelete = computed(() => hasPermission('business:order:delete'))

const stickyTop = computed(
  () =>
    `calc(var(--header-height, 64px) + ${
      appStore.settings.showTabs ? 'var(--tabsbar-height, 46px)' : '0px'
    } + 18px)`,
)

/* ------------------------------ 加载与错误态 ------------------------------ */

const isNotFound = computed(() => errorCode.value === 404)
const isForbidden = computed(() => errorCode.value === 403)

const errorTitle = computed(() => {
  if (isNotFound.value) return '订单不存在'
  if (isForbidden.value) return '暂无查看权限'
  return '订单加载失败'
})

const errorSubtitle = computed(() => {
  if (errorMessage.value) return errorMessage.value
  if (isNotFound.value) return '该订单可能已被删除，或链接地址有误'
  return '请稍后重试，或返回订单列表'
})

const errorResultStatus = computed<'404' | '403' | 'error'>(() => {
  if (isNotFound.value) return '404'
  if (isForbidden.value) return '403'
  return 'error'
})

const pageDescription = computed(() => {
  if (order.value) {
    return `订单号 ${order.value.orderNo} · 创建于 ${formatDateTime(order.value.createdAt)}`
  }
  if (loading.value) return '正在加载订单信息…'
  return '查看订单的客户、商品与履约信息'
})

let loadSerial = 0

async function loadOrder(options: { silent?: boolean } = {}): Promise<void> {
  const serial = ++loadSerial
  if (!options.silent) loading.value = true
  errorCode.value = null
  errorMessage.value = ''
  const id = orderId.value
  if (!Number.isFinite(id) || id <= 0) {
    order.value = null
    errorCode.value = 404
    errorMessage.value = '订单编号无效，无法查看该订单'
    loading.value = false
    return
  }
  try {
    const result = await getOrderDetailApi(id)
    if (serial !== loadSerial) return
    // 拷贝一份，避免直接持有接口返回对象引用（mock 更新时复用同一对象，可能导致局部视图不刷新）
    order.value = { ...result }
  } catch (error) {
    if (serial !== loadSerial) return
    order.value = null
    if (error instanceof ApiError) {
      errorCode.value = error.code
      errorMessage.value = error.message
    } else {
      errorCode.value = -1
      errorMessage.value = '订单加载失败，请稍后重试'
    }
    console.warn('[order] 加载订单详情失败：', error)
  } finally {
    if (serial === loadSerial) loading.value = false
  }
}

watch(
  orderId,
  () => {
    order.value = null
    void loadOrder()
  },
  { immediate: true },
)

/* ------------------------------ 操作 ------------------------------ */

function goBack(): void {
  void router.push('/business/order')
}

function openEdit(): void {
  if (!order.value || !canEdit.value) return
  editOpen.value = true
}

function handleEditSuccess(record: OrderRecord): void {
  // 使用新对象替换，确保商品明细表格等子视图随订单更新重新渲染
  order.value = { ...record }
}

async function handleDelete(): Promise<void> {
  if (!order.value || deleting.value) return
  deleting.value = true
  try {
    await deleteOrderApi(order.value.id)
    message.success('订单已删除')
    await router.replace('/business/order')
  } catch (error) {
    // 错误提示由 http 拦截器统一处理
    console.warn('[order] 删除订单失败：', error)
  } finally {
    deleting.value = false
  }
}

async function handleCopy(text: string, label: string): Promise<void> {
  if (!text) return
  try {
    await copyText(text)
    message.success(`${label}已复制`)
  } catch (error) {
    console.warn('[order] 复制失败：', error)
    message.warning('复制失败，请手动选择文本复制')
  }
}

/* ------------------------------ 展示数据 ------------------------------ */

const STATUS_HINTS: Record<OrderRecord['status'], string> = {
  pending: '订单已创建，等待客户完成支付',
  paid: '客户已付款，等待商家安排发货',
  shipped: '商品已发出，等待客户确认收货',
  completed: '订单已完成，感谢客户的信任',
  cancelled: '订单已取消，不再进入后续履约流程',
}

const statusHint = computed(() => (order.value ? STATUS_HINTS[order.value.status] ?? '' : ''))

const stepsCurrent = computed(() => {
  const current = order.value
  if (!current) return 0
  if (current.status === 'completed') return 3
  return Math.max(0, ORDER_STATUS_META[current.status]?.step ?? 0)
})

const stepsStatus = computed<'process' | 'finish'>(() =>
  order.value?.status === 'completed' ? 'finish' : 'process',
)

const stepItems = computed(() => {
  const current = order.value
  if (!current) return []
  return [
    { title: '待付款', description: `下单 ${formatDateTime(current.createdAt)}` },
    {
      title: '待发货',
      description: current.paidAt ? `支付 ${formatDateTime(current.paidAt)}` : '',
    },
    {
      title: '已发货',
      description: current.shippedAt ? `发货 ${formatDateTime(current.shippedAt)}` : '',
    },
    {
      title: '已完成',
      description: current.completedAt ? `完成 ${formatDateTime(current.completedAt)}` : '',
    },
  ]
})

interface OrderActivity {
  key: string
  label: string
  time: string
  color: string
  description?: string
}

const activities = computed<OrderActivity[]>(() => {
  const current = order.value
  if (!current) return []
  const events: OrderActivity[] = [
    {
      key: 'created',
      label: '订单创建',
      time: current.createdAt,
      color: ORDER_STATUS_META.pending.color,
    },
  ]
  if (current.paidAt) {
    events.push({
      key: 'paid',
      label: '完成支付',
      time: current.paidAt,
      color: ORDER_STATUS_META.paid.color,
      description: `支付方式：${getPaymentMethodLabel(current.paymentMethod)}`,
    })
  }
  if (current.shippedAt) {
    events.push({
      key: 'shipped',
      label: '商品发货',
      time: current.shippedAt,
      color: ORDER_STATUS_META.shipped.color,
    })
  }
  if (current.completedAt) {
    events.push({
      key: 'completed',
      label: '订单完成',
      time: current.completedAt,
      color: ORDER_STATUS_META.completed.color,
    })
  }
  if (current.cancelledAt) {
    events.push({
      key: 'cancelled',
      label: '订单取消',
      time: current.cancelledAt,
      color: ORDER_STATUS_META.cancelled.color,
    })
  }
  return events.sort((a, b) => dayjs(a.time).valueOf() - dayjs(b.time).valueOf())
})

const productMeta = computed(() =>
  order.value ? PRODUCT_CATALOG.find((item) => item.value === order.value?.productName) : undefined,
)
const productColor = computed(() => productMeta.value?.color || '#1677ff')
const productCategory = computed(() => productMeta.value?.category || '')

const productColumns = [
  { title: '商品', key: 'product', dataIndex: 'productName' },
  { title: '单价', key: 'unitPrice', dataIndex: 'unitPrice', width: 120, align: 'right' as const },
  { title: '数量', key: 'quantity', dataIndex: 'quantity', width: 80, align: 'center' as const },
  { title: '小计', key: 'subtotal', dataIndex: 'amount', width: 120, align: 'right' as const },
]

const productRows = computed<OrderRecord[]>(() => (order.value ? [order.value] : []))
</script>

<template>
  <div class="page order-detail-page">
    <PageHeader eyebrow="订单管理" title="订单详情" :description="pageDescription">
      <template #extra>
        <a-button v-if="order" @click="goBack">
          <template #icon><ArrowLeftOutlined aria-hidden="true" /></template>
          返回订单列表
        </a-button>
        <template v-if="order">
          <a-button v-if="canEdit" type="primary" @click="openEdit">
            <template #icon><EditOutlined aria-hidden="true" /></template>
            编辑订单
          </a-button>
          <a-popconfirm
            v-if="canDelete"
            :title="`确定删除订单 ${order.orderNo} 吗？删除后不可恢复。`"
            ok-text="确定删除"
            cancel-text="取消操作"
            :ok-button-props="{ danger: true }"
            @confirm="handleDelete"
          >
            <a-button danger :loading="deleting">
              <template #icon><DeleteOutlined aria-hidden="true" /></template>
              删除订单
            </a-button>
          </a-popconfirm>
        </template>
      </template>
    </PageHeader>

    <!-- 加载骨架 -->
    <div v-if="loading" class="panel detail-skeleton">
      <a-skeleton active :title="{ width: '28%' }" :paragraph="{ rows: 9 }" />
    </div>

    <!-- 友好错误态 -->
    <div v-else-if="!order" class="panel detail-error">
      <a-result :status="errorResultStatus" :title="errorTitle" :sub-title="errorSubtitle">
        <template #extra>
          <a-button type="primary" @click="goBack">
            <template #icon><ArrowLeftOutlined aria-hidden="true" /></template>
            返回订单列表
          </a-button>
          <a-button @click="loadOrder()">
            <template #icon><ReloadOutlined aria-hidden="true" /></template>
            重新加载
          </a-button>
        </template>
      </a-result>
    </div>

    <div v-else class="detail-body">
      <!-- 状态与履约进度 -->
      <section class="panel status-panel" :class="{ 'is-cancelled': order.status === 'cancelled' }">
        <div class="status-panel__top">
          <div class="status-panel__main">
            <span class="status-panel__caption">当前订单状态</span>
            <div class="status-panel__status">
              <OrderStatusTag :status="order.status" size="large" />
              <span class="status-panel__no mono">#{{ order.orderNo }}</span>
            </div>
            <p class="status-panel__hint">{{ statusHint }}</p>
          </div>
          <div class="status-panel__facts">
            <div class="fact">
              <span class="fact__label">订单金额</span>
              <strong class="fact__value mono">¥{{ formatMoney(order.amount) }}</strong>
            </div>
            <div class="fact">
              <span class="fact__label">商品数量</span>
              <strong class="fact__value mono">{{ order.quantity }} 件</strong>
            </div>
          </div>
        </div>

        <div v-if="order.status === 'cancelled'" class="cancel-notice">
          <span class="cancel-notice__icon"><StopOutlined aria-hidden="true" /></span>
          <div class="cancel-notice__body">
            <div class="cancel-notice__title">订单已取消</div>
            <p class="cancel-notice__desc">
              该订单已取消，不再进入待付款 → 待发货 → 已发货 → 已完成的履约流程。
              <template v-if="order.cancelledAt">
                取消时间：{{ formatDateTime(order.cancelledAt) }}。
              </template>
            </p>
          </div>
        </div>
        <a-steps
          v-else
          class="status-panel__steps"
          :current="stepsCurrent"
          :status="stepsStatus"
          :items="stepItems"
          responsive
        />
      </section>

      <div class="detail-grid">
        <div class="detail-main">
          <!-- 订单信息 -->
          <section class="panel detail-card">
            <header class="detail-card__head">
              <div class="detail-card__title-wrap">
                <span class="detail-card__icon"><ProfileOutlined aria-hidden="true" /></span>
                <h2 class="detail-card__title">订单信息</h2>
              </div>
              <span class="detail-card__extra">ID #{{ order.id }}</span>
            </header>
            <div class="info-grid">
              <div class="info-item">
                <span class="info-item__label">订单号</span>
                <div class="info-item__value">
                  <span class="mono info-item__mono">{{ order.orderNo }}</span>
                  <button
                    type="button"
                    class="copy-btn"
                    aria-label="复制订单号"
                    @click="handleCopy(order.orderNo, '订单号')"
                  >
                    <CopyOutlined aria-hidden="true" />
                  </button>
                </div>
              </div>
              <div class="info-item">
                <span class="info-item__label">订单状态</span>
                <div class="info-item__value">
                  <OrderStatusTag :status="order.status" />
                </div>
              </div>
              <div class="info-item">
                <span class="info-item__label">销售渠道</span>
                <div class="info-item__value">
                  <OrderChannelBadge :channel="order.channel" />
                </div>
              </div>
              <div class="info-item">
                <span class="info-item__label">支付方式</span>
                <div class="info-item__value">
                  <span>{{ getPaymentMethodLabel(order.paymentMethod) }}</span>
                </div>
              </div>
              <div class="info-item">
                <span class="info-item__label">创建时间</span>
                <div class="info-item__value">
                  <span class="time-value">{{ formatDateTime(order.createdAt) }}</span>
                </div>
              </div>
              <div class="info-item">
                <span class="info-item__label">更新时间</span>
                <div class="info-item__value">
                  <span class="time-value">{{ formatDateTime(order.updatedAt) }}</span>
                </div>
              </div>
            </div>
          </section>

          <!-- 客户信息 -->
          <section class="panel detail-card">
            <header class="detail-card__head">
              <div class="detail-card__title-wrap">
                <span class="detail-card__icon"><UserOutlined aria-hidden="true" /></span>
                <h2 class="detail-card__title">客户信息</h2>
              </div>
            </header>
            <div class="customer-head">
              <span class="customer-avatar">{{ getInitial(order.customerName) }}</span>
              <div class="customer-head__main">
                <div class="customer-name">
                  {{ order.customerName }}
                  <span class="customer-tag">收货人</span>
                </div>
                <div class="customer-sub">
                  共 {{ order.quantity }} 件商品 · {{ getChannelLabel(order.channel) }}下单
                </div>
              </div>
            </div>
            <div class="customer-lines">
              <div class="customer-line">
                <PhoneOutlined class="customer-line__icon" aria-hidden="true" />
                <span class="customer-line__label">联系电话</span>
                <span class="customer-line__value mono">{{ order.customerPhone }}</span>
                <button
                  type="button"
                  class="copy-btn"
                  aria-label="复制联系电话"
                  @click="handleCopy(order.customerPhone, '联系电话')"
                >
                  <CopyOutlined aria-hidden="true" />
                </button>
              </div>
              <div class="customer-line">
                <EnvironmentOutlined class="customer-line__icon" aria-hidden="true" />
                <span class="customer-line__label">收货地址</span>
                <span class="customer-line__value">{{ order.address }}</span>
              </div>
            </div>
          </section>

          <!-- 商品明细 -->
          <section class="panel detail-card">
            <header class="detail-card__head">
              <div class="detail-card__title-wrap">
                <span class="detail-card__icon"><ShoppingOutlined aria-hidden="true" /></span>
                <h2 class="detail-card__title">商品明细</h2>
              </div>
              <span class="detail-card__extra">共 {{ order.quantity }} 件</span>
            </header>
            <a-table
              class="product-table"
              :columns="productColumns"
              :data-source="productRows"
              :pagination="false"
              row-key="id"
              :scroll="{ x: 620 }"
              size="middle"
            >
              <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'product'">
                  <div class="product-detail">
                    <span
                      class="product-detail__avatar"
                      :style="{ backgroundColor: `${productColor}1a`, color: productColor }"
                    >
                      {{ (record.productName || '商').slice(0, 1) }}
                    </span>
                    <div class="product-detail__main">
                      <div class="product-detail__name">{{ record.productName }}</div>
                      <div class="product-detail__meta">
                        <span class="mono">SKU {{ record.sku || '—' }}</span>
                        <span v-if="productCategory" class="product-detail__chip">
                          {{ productCategory }}
                        </span>
                      </div>
                    </div>
                  </div>
                </template>
                <template v-else-if="column.key === 'unitPrice'">
                  <span class="money-cell mono">¥{{ formatMoney(record.unitPrice) }}</span>
                </template>
                <template v-else-if="column.key === 'quantity'">
                  <span class="qty-cell">× {{ record.quantity }}</span>
                </template>
                <template v-else-if="column.key === 'subtotal'">
                  <span class="money-strong mono">¥{{ formatMoney(record.amount) }}</span>
                </template>
              </template>
            </a-table>
          </section>

          <!-- 备注 -->
          <section class="panel detail-card">
            <header class="detail-card__head">
              <div class="detail-card__title-wrap">
                <span class="detail-card__icon"><FileTextOutlined aria-hidden="true" /></span>
                <h2 class="detail-card__title">备注</h2>
              </div>
            </header>
            <p v-if="order.remark" class="remark-text">{{ order.remark }}</p>
            <p v-else class="remark-empty">该订单暂无备注</p>
          </section>
        </div>

        <aside class="detail-side" :style="{ top: stickyTop }">
          <!-- 金额汇总 -->
          <section class="panel detail-card summary-card">
            <header class="detail-card__head">
              <div class="detail-card__title-wrap">
                <span class="detail-card__icon"><WalletOutlined aria-hidden="true" /></span>
                <h2 class="detail-card__title">金额汇总</h2>
              </div>
              <span class="summary-card__badge">共 {{ order.quantity }} 件</span>
            </header>
            <div class="summary-rows">
              <div class="summary-row">
                <span>商品单价</span>
                <span class="mono">¥{{ formatMoney(order.unitPrice) }}</span>
              </div>
              <div class="summary-row">
                <span>商品数量</span>
                <span>× {{ order.quantity }}</span>
              </div>
              <div class="summary-row">
                <span>商品金额</span>
                <span class="mono">¥{{ formatMoney(order.amount) }}</span>
              </div>
            </div>
            <div class="summary-total">
              <div class="summary-total__info">
                <span class="summary-total__label">订单金额</span>
                <span class="summary-total__hint">共 {{ order.quantity }} 件商品</span>
              </div>
              <strong class="summary-total__value mono">¥{{ formatMoney(order.amount) }}</strong>
            </div>
            <p class="summary-note">订单金额按「商品单价 × 商品数量」由系统自动计算。</p>
          </section>

          <!-- 订单动态 -->
          <section class="panel detail-card activity-card">
            <header class="detail-card__head">
              <div class="detail-card__title-wrap">
                <span class="detail-card__icon"><ClockCircleOutlined aria-hidden="true" /></span>
                <h2 class="detail-card__title">订单动态</h2>
              </div>
            </header>
            <a-timeline v-if="activities.length" class="activity-timeline">
              <a-timeline-item
                v-for="event in activities"
                :key="event.key"
                :color="event.color"
              >
                <div class="activity-item">
                  <div class="activity-item__top">
                    <span class="activity-item__label">{{ event.label }}</span>
                    <span class="activity-item__time">{{ formatDateTime(event.time) }}</span>
                  </div>
                  <p v-if="event.description" class="activity-item__desc">
                    {{ event.description }}
                  </p>
                </div>
              </a-timeline-item>
            </a-timeline>
            <p v-else class="remark-empty">暂无订单动态</p>
          </section>
        </aside>
      </div>
    </div>

    <OrderFormModal v-model:open="editOpen" :order="order" @success="handleEditSuccess" />
  </div>
</template>

<style scoped lang="less">
.order-detail-page {
  position: relative;
}

.order-detail-page :deep(.page-header__extra) {
  flex-wrap: wrap;
}

.detail-skeleton {
  padding: 26px 24px;
}

.detail-error {
  padding: 6px 12px 18px;
}

.detail-body {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

/* ---------------- 状态与进度 ---------------- */
.status-panel {
  position: relative;
  padding: 22px 24px 20px;
  overflow: hidden;
}

.status-panel::before {
  position: absolute;
  inset: 0 0 auto;
  height: 3px;
  background: linear-gradient(
    90deg,
    var(--color-primary, #1677ff),
    rgba(var(--primary-rgb, 22, 119, 255), 0.3)
  );
  content: '';
}

.status-panel.is-cancelled::before {
  background: linear-gradient(90deg, #98a2b3, #d0d5dd);
}

.status-panel__top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 16px 28px;
  margin-bottom: 20px;
}

.status-panel__main {
  min-width: 0;
}

.status-panel__caption {
  display: block;
  margin-bottom: 8px;
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 0.04em;
}

.status-panel__status {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.status-panel__no {
  color: var(--app-text-secondary, #667085);
  font-size: 12.5px;
}

.status-panel__hint {
  margin: 10px 0 0;
  color: var(--app-text-secondary, #667085);
  font-size: 13px;
  line-height: 1.6;
}

.status-panel__facts {
  display: flex;
  flex: 0 0 auto;
  align-items: stretch;
  overflow: hidden;
  border: 1px solid var(--app-border-light, #eef1f5);
  border-radius: 12px;
  background: #fbfcfe;
}

.fact {
  min-width: 110px;
  padding: 9px 18px 10px;
}

.fact + .fact {
  border-left: 1px solid var(--app-border-light, #eef1f5);
}

.fact__label {
  display: block;
  margin-bottom: 2px;
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 11.5px;
  line-height: 1.5;
}

.fact__value {
  color: var(--app-text-strong, #101828);
  font-size: 16px;
  font-weight: 700;
  letter-spacing: -0.01em;
  white-space: nowrap;
}

.status-panel__steps {
  padding-top: 2px;
}

.status-panel__steps :deep(.ant-steps-item-title) {
  font-size: 13.5px;
  font-weight: 600;
}

.status-panel__steps :deep(.ant-steps-item-description) {
  padding-top: 2px;
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 11.5px;
}

.status-panel__steps :deep(.ant-steps-item-icon) {
  font-size: 13px;
}

.cancel-notice {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px 16px;
  border: 1px dashed #d0d5dd;
  border-radius: 12px;
  background: #f8fafc;
}

.cancel-notice__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  width: 34px;
  height: 34px;
  color: #667085;
  font-size: 16px;
  background: #eef2f6;
  border-radius: 10px;
}

.cancel-notice__body {
  min-width: 0;
}

.cancel-notice__title {
  color: var(--app-text-strong, #101828);
  font-size: 14px;
  font-weight: 600;
  line-height: 1.5;
}

.cancel-notice__desc {
  margin: 4px 0 0;
  color: var(--app-text-secondary, #667085);
  font-size: 12.5px;
  line-height: 1.65;
}

/* ---------------- 两栏布局 ---------------- */
.detail-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 340px;
  align-items: start;
  gap: 18px;
}

.detail-main {
  display: flex;
  flex-direction: column;
  gap: 18px;
  min-width: 0;
}

.detail-side {
  position: sticky;
  display: flex;
  flex-direction: column;
  align-self: start;
  gap: 18px;
  min-width: 0;
}

/* ---------------- 通用卡片 ---------------- */
.detail-card {
  padding: 20px 24px 22px;
}

.detail-card__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
}

.detail-card__title-wrap {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
}

.detail-card__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  width: 30px;
  height: 30px;
  color: var(--color-primary, #1677ff);
  font-size: 14px;
  background: rgba(var(--primary-rgb, 22, 119, 255), 0.09);
  border-radius: 9px;
}

.detail-card__title {
  margin: 0;
  color: var(--app-text-strong, #101828);
  font-size: 14.5px;
  font-weight: 600;
  line-height: 1.45;
}

.detail-card__extra {
  flex: 0 0 auto;
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 12px;
  white-space: nowrap;
}

/* ---------------- 订单信息 ---------------- */
.info-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px 24px;
}

.info-item {
  min-width: 0;
}

.info-item__label {
  display: block;
  margin-bottom: 5px;
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 12px;
  line-height: 1.4;
}

.info-item__value {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
  min-height: 24px;
  color: var(--app-text, #1f2937);
  font-size: 13.5px;
  line-height: 1.5;
  word-break: break-word;
}

.info-item__mono {
  color: var(--app-text-strong, #101828);
  font-size: 12.5px;
  font-weight: 600;
  letter-spacing: 0.01em;
}

.time-value {
  color: var(--app-text, #1f2937);
  font-size: 13px;
  font-variant-numeric: tabular-nums;
}

.copy-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  width: 24px;
  height: 24px;
  padding: 0;
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 12px;
  background: transparent;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  transition:
    color 0.16s ease,
    background-color 0.16s ease;
}

.copy-btn:hover {
  color: var(--color-primary, #1677ff);
  background: rgba(var(--primary-rgb, 22, 119, 255), 0.08);
}

.copy-btn:focus-visible {
  outline: 2px solid rgba(var(--primary-rgb, 22, 119, 255), 0.35);
  outline-offset: 1px;
}

/* ---------------- 客户信息 ---------------- */
.customer-head {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
}

.customer-avatar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  width: 44px;
  height: 44px;
  color: var(--color-primary, #1677ff);
  font-size: 17px;
  font-weight: 700;
  background: linear-gradient(
    135deg,
    rgba(var(--primary-rgb, 22, 119, 255), 0.18),
    rgba(var(--primary-rgb, 22, 119, 255), 0.06)
  );
  border-radius: 50%;
}

.customer-head__main {
  min-width: 0;
}

.customer-name {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 7px;
  color: var(--app-text-strong, #101828);
  font-size: 15px;
  font-weight: 600;
  line-height: 1.4;
}

.customer-tag {
  display: inline-block;
  padding: 1px 7px;
  color: var(--app-text-secondary, #667085);
  font-size: 11px;
  font-weight: 500;
  line-height: 1.6;
  background: #f2f4f7;
  border-radius: 999px;
}

.customer-sub {
  margin-top: 3px;
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 12px;
  line-height: 1.5;
}

.customer-lines {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-top: 14px;
  border-top: 1px dashed var(--app-border-light, #eef1f5);
}

.customer-line {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  color: var(--app-text, #1f2937);
  font-size: 13px;
  line-height: 1.65;
}

.customer-line__icon {
  flex: 0 0 auto;
  margin-top: 4px;
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 13px;
}

.customer-line__label {
  flex: 0 0 60px;
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 12.5px;
}

.customer-line__value {
  flex: 0 1 auto;
  min-width: 0;
  word-break: break-word;
}

/* ---------------- 商品明细 ---------------- */
.product-table :deep(.ant-table-container) {
  overflow: hidden;
  border: 1px solid var(--app-border-light, #eef1f5);
  border-radius: 12px;
}

.product-table :deep(.ant-table-thead > tr > th) {
  padding: 9px 12px;
  color: var(--app-text-secondary, #667085);
  font-size: 12px;
  font-weight: 500;
  background: #f8fafc;
}

.product-table :deep(.ant-table-thead > tr > th::before) {
  display: none;
}

.product-table :deep(.ant-table-tbody > tr > td) {
  padding: 14px 12px;
}

.product-table :deep(.ant-table-tbody > tr:last-child > td) {
  border-bottom: none;
}

.product-detail {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.product-detail__avatar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  width: 42px;
  height: 42px;
  font-size: 16px;
  font-weight: 700;
  border-radius: 12px;
}

.product-detail__main {
  min-width: 0;
}

.product-detail__name {
  overflow: hidden;
  color: var(--app-text-strong, #101828);
  font-size: 13.5px;
  font-weight: 600;
  line-height: 1.45;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.product-detail__meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 3px;
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 11.5px;
  line-height: 1.5;
}

.product-detail__chip {
  padding: 0 6px;
  color: var(--app-text-secondary, #667085);
  font-size: 11px;
  line-height: 18px;
  background: #f4f6f9;
  border-radius: 4px;
}

.money-cell {
  color: var(--app-text-secondary, #475467);
  font-size: 13px;
  white-space: nowrap;
}

.money-strong {
  color: var(--app-text-strong, #101828);
  font-size: 13.5px;
  font-weight: 700;
  letter-spacing: -0.005em;
  white-space: nowrap;
}

.qty-cell {
  color: var(--app-text-secondary, #667085);
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

/* ---------------- 备注 ---------------- */
.remark-text {
  margin: 0;
  padding: 12px 14px;
  color: var(--app-text, #1f2937);
  font-size: 13px;
  line-height: 1.7;
  white-space: pre-wrap;
  word-break: break-word;
  background: #f9fafb;
  border: 1px solid var(--app-border-light, #eef1f5);
  border-radius: 10px;
}

.remark-empty {
  margin: 0;
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 13px;
  line-height: 1.6;
}

/* ---------------- 金额汇总 ---------------- */
.summary-card__badge {
  flex: 0 0 auto;
  padding: 2px 9px;
  color: var(--app-text-secondary, #667085);
  font-size: 11.5px;
  line-height: 1.6;
  background: #f4f6f9;
  border-radius: 999px;
}

.summary-rows {
  display: flex;
  flex-direction: column;
  gap: 11px;
  padding-bottom: 14px;
  border-bottom: 1px dashed var(--app-border-light, #eef1f5);
}

.summary-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  color: var(--app-text-secondary, #667085);
  font-size: 13px;
  line-height: 1.5;
}

.summary-row > span:last-child {
  color: var(--app-text, #1f2937);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.summary-total {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 0 2px;
}

.summary-total__info {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.summary-total__label {
  color: var(--app-text, #1f2937);
  font-size: 13.5px;
  font-weight: 600;
}

.summary-total__hint {
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 11.5px;
}

.summary-total__value {
  color: var(--color-primary, #1677ff);
  font-size: 24px;
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.2;
  white-space: nowrap;
}

.summary-note {
  margin: 12px 0 0;
  padding: 8px 10px;
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 11.5px;
  line-height: 1.6;
  background: #f9fafb;
  border-radius: 8px;
}

/* ---------------- 订单动态 ---------------- */
.activity-timeline {
  margin: 2px 0 0;
  padding-top: 2px;
}

.activity-timeline :deep(.ant-timeline-item) {
  padding-bottom: 18px;
}

.activity-timeline :deep(.ant-timeline-item:last-child) {
  padding-bottom: 0;
}

.activity-timeline :deep(.ant-timeline-item-tail) {
  border-inline-start-color: var(--app-border-light, #eef1f5);
}

.activity-timeline :deep(.ant-timeline-item-head) {
  background: #fff;
}

.activity-item__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 2px 8px;
}

.activity-item__label {
  color: var(--app-text, #1f2937);
  font-size: 13px;
  font-weight: 500;
  line-height: 1.45;
}

.activity-item__time {
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 11.5px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.activity-item__desc {
  margin: 3px 0 0;
  color: var(--app-text-secondary, #667085);
  font-size: 12px;
  line-height: 1.55;
}

@media (max-width: 1279px) {
  .detail-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .detail-side {
    position: static;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    align-items: start;
  }
}

@media (max-width: 767px) {
  .status-panel {
    padding: 18px 16px 16px;
  }

  .status-panel__facts {
    width: 100%;
  }

  .fact {
    flex: 1 1 0;
    min-width: 0;
    padding: 9px 14px 10px;
  }

  .detail-card {
    padding: 16px 16px 18px;
  }

  .info-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 14px;
  }

  .detail-side {
    grid-template-columns: minmax(0, 1fr);
  }

  .customer-line__label {
    flex-basis: 56px;
  }

  .summary-total__value {
    font-size: 22px;
  }
}
</style>
