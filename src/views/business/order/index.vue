<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import dayjs from 'dayjs'
import {
  CopyOutlined,
  DeleteOutlined,
  DownloadOutlined,
  FormOutlined,
  PlusOutlined,
} from '@ant-design/icons-vue'
import PageHeader from '@/components/PageHeader/index.vue'
import SearchForm from '@/components/SearchForm/index.vue'
import ProTable from '@/components/ProTable/index.vue'
import type { ProTableColumn } from '@/components/ProTable/types'
import type { SearchField } from '@/components/SearchForm/types'
import OrderFormModal from './components/OrderFormModal.vue'
import OrderStatusTag from './components/OrderStatusTag.vue'
import OrderChannelBadge from './components/OrderChannelBadge.vue'
import {
  batchDeleteOrdersApi,
  deleteOrderApi,
  getOrderListApi,
} from '@/api/order'
import {
  ORDER_CHANNEL_OPTIONS,
  ORDER_STATUS_OPTIONS,
} from '@/config/order'
import { useTable } from '@/composables/useTable'
import { usePermission } from '@/composables/usePermission'
import {
  getChannelLabel,
  getOrderStatusLabel,
  getPaymentMethodLabel,
} from './orderMeta'
import { copyText, exportCsv, type CsvColumn } from '@/utils/download'
import { formatDateTime, formatMoney, maskPhone } from '@/utils/format'
import type { OrderQuery, OrderRecord, TableSortPayload } from '@/types'

const router = useRouter()
const { hasPermission } = usePermission()

const canAdd = computed(() => hasPermission('business:order:add'))
const canEdit = computed(() => hasPermission('business:order:edit'))
const canDelete = computed(() => hasPermission('business:order:delete'))
const canExport = computed(() => hasPermission('business:order:export'))
const canView = computed(() => hasPermission('business:order:view'))

/* ------------------------------ 查询条件 ------------------------------ */

const searchFields: SearchField[] = [
  {
    prop: 'keyword',
    label: '关键词',
    placeholder: '订单号 / 客户姓名 / 手机号 / 商品',
    fieldProps: { maxlength: 60 },
  },
  {
    prop: 'status',
    label: '订单状态',
    type: 'select',
    options: ORDER_STATUS_OPTIONS,
    placeholder: '全部状态',
  },
  {
    prop: 'channel',
    label: '销售渠道',
    type: 'select',
    options: ORDER_CHANNEL_OPTIONS,
    placeholder: '全部渠道',
  },
  {
    prop: 'dateRange',
    label: '创建时间',
    type: 'dateRange',
  },
]

/** SearchForm 的实时输入与已生效的查询条件分离，翻页 / 排序不会带上未提交的输入 */
const searchModel = ref<Record<string, any>>({})

/** 把 SearchForm 的查询值转换为后端参数（dateRange → startDate / endDate） */
function extractFilters(values: Record<string, any>): Record<string, any> {
  const filters: Record<string, any> = {}
  const keyword = typeof values.keyword === 'string' ? values.keyword.trim() : ''
  if (keyword) filters.keyword = keyword
  if (values.status) filters.status = values.status
  if (values.channel) filters.channel = values.channel
  const range = Array.isArray(values.dateRange) ? values.dateRange : []
  if (range[0]) filters.startDate = String(range[0])
  if (range[1]) filters.endDate = String(range[1])
  return filters
}

const {
  query,
  list: listState,
  loading,
  pagination,
  sort,
  selectedRowKeys,
  handleSearch: handleTableSearch,
  handleReset: handleTableReset,
  handlePageChange,
  handleSortChange: handleTableSortChange,
  handleSelectionChange,
  clearSelection,
  refresh,
  reload,
} = useTable<OrderRecord>({
  fetcher: (params) => getOrderListApi(params as OrderQuery),
  transform: extractFilters,
  defaultPageSize: 10,
})

/** useTable 将 list 声明为 { value: T[] }（非 Ref），这里包一层 computed 以正确参与模板解包与类型检查 */
const list = computed<OrderRecord[]>(() => listState.value)

function handleSearch(values: Record<string, any>): void {
  searchModel.value = { ...values }
  void handleTableSearch(values)
}

function handleReset(values: Record<string, any>): void {
  searchModel.value = { ...values }
  void handleTableReset(values)
}

/* ------------------------------ 排序 ------------------------------ */

function normalizeSortField(field?: string): OrderQuery['sortField'] {
  return field === 'amount' || field === 'createdAt' ? field : undefined
}

/** 仅允许后端支持的金额 / 创建时间排序；sortField / sortOrder 由 useTable 注入请求参数 */
function handleOrderSort(payload: TableSortPayload): void {
  void handleTableSortChange({
    field: normalizeSortField(payload.field),
    order: payload.order,
  })
}

/* ------------------------------ 表格列 ------------------------------ */

// 列宽经过校准：多选 46 + 列宽合计 1106 ≤ 1440 视口下的 1154 容器宽度，默认无需横向滚动
// 数量 / 单价 / 支付方式在详情页展示，列表保留关键业务字段，避免状态等列被操作栏遮挡
const columns: ProTableColumn<OrderRecord>[] = [
  {
    title: '订单号',
    dataIndex: 'orderNo',
    key: 'orderNo',
    width: 180,
    slot: 'order-no',
  },
  {
    title: '客户',
    dataIndex: 'customerName',
    key: 'customer',
    width: 132,
    slot: 'customer',
  },
  {
    title: '商品',
    dataIndex: 'productName',
    key: 'product',
    width: 164,
    slot: 'product',
  },
  {
    title: '订单金额',
    dataIndex: 'amount',
    key: 'amount',
    width: 120,
    align: 'right',
    sorter: true,
    slot: 'amount',
  },
  {
    title: '销售渠道',
    dataIndex: 'channel',
    key: 'channel',
    width: 110,
    slot: 'channel',
  },
  {
    title: '订单状态',
    dataIndex: 'status',
    key: 'status',
    width: 102,
    slot: 'status',
  },
  {
    title: '创建时间',
    dataIndex: 'createdAt',
    key: 'createdAt',
    width: 146,
    sorter: true,
    defaultSortOrder: 'descend',
    slot: 'created-at',
  },
]

const exportColumns: CsvColumn<OrderRecord>[] = [
  { title: '订单号', value: (row) => row.orderNo },
  { title: '客户姓名', value: (row) => row.customerName },
  { title: '手机号', value: (row) => row.customerPhone },
  { title: '收货地址', value: (row) => row.address },
  { title: '商品名称', value: (row) => row.productName },
  { title: '商品 SKU', value: (row) => row.sku },
  { title: '数量', value: (row) => row.quantity },
  { title: '单价（元）', value: (row) => formatMoney(row.unitPrice) },
  { title: '订单金额（元）', value: (row) => formatMoney(row.amount) },
  { title: '销售渠道', value: (row) => getChannelLabel(row.channel) },
  { title: '订单状态', value: (row) => getOrderStatusLabel(row.status) },
  {
    title: '支付方式',
    value: (row) => getPaymentMethodLabel(row.paymentMethod),
  },
  { title: '创建时间', value: (row) => formatDateTime(row.createdAt, 'YYYY-MM-DD HH:mm:ss') },
  { title: '备注', value: (row) => row.remark ?? '' },
]

/* ------------------------------ 行操作 ------------------------------ */

function goDetail(record: OrderRecord): void {
  void router.push(`/business/order/${record.id}`)
}

const deletingRowId = ref<number | null>(null)

async function handleRowDelete(record: OrderRecord): Promise<void> {
  if (deletingRowId.value !== null) return
  deletingRowId.value = record.id
  try {
    await deleteOrderApi(record.id)
    message.success('订单已删除')
    if (selectedRowKeys.value.includes(record.id)) {
      handleSelectionChange(selectedRowKeys.value.filter((key) => key !== record.id))
    }
    await refresh()
  } catch (error) {
    // 错误提示由 http 拦截器统一处理
    console.warn('[order] 删除订单失败：', error)
  } finally {
    deletingRowId.value = null
  }
}

/* ------------------------------ 工具栏摘要 ------------------------------ */

/** 已生效的查询条件是否非空：用于在工具栏展示「当前筛选 N 笔订单」 */
const hasActiveFilters = computed(() => Object.keys(extractFilters(query.value)).length > 0)

/* ------------------------------ 新增 / 编辑 ------------------------------ */

const formOpen = ref(false)
const editingOrder = ref<OrderRecord | null>(null)

function openCreate(): void {
  editingOrder.value = null
  formOpen.value = true
}

function openEdit(record: OrderRecord): void {
  editingOrder.value = record
  formOpen.value = true
}

function handleFormSuccess(): void {
  if (editingOrder.value?.id) {
    // 编辑：保留当前筛选、页码与排序，仅刷新数据
    void refresh()
  } else {
    // 新增：回到第一页，按当前排序查看最新数据
    void reload()
  }
}

function goCreatePage(): void {
  void router.push('/business/form')
}

/* ------------------------------ 批量删除 ------------------------------ */

const batchDeleting = ref(false)

const batchDeleteTitle = computed(() =>
  selectedRowKeys.value.length
    ? `确定删除已选的 ${selectedRowKeys.value.length} 个订单吗？删除后不可恢复。`
    : '请先选择要删除的订单',
)

async function handleBatchDelete(): Promise<void> {
  if (batchDeleting.value) return
  const ids = selectedRowKeys.value
    .map((key) => Number(key))
    .filter((id) => Number.isFinite(id))
  if (!ids.length) {
    message.warning('请先选择要删除的订单')
    return
  }
  batchDeleting.value = true
  try {
    const result = await batchDeleteOrdersApi(ids)
    message.success(`已删除 ${result.removed} 条订单`)
    clearSelection()
    await refresh()
  } catch (error) {
    console.warn('[order] 批量删除失败：', error)
  } finally {
    batchDeleting.value = false
  }
}

/* ------------------------------ 导出 CSV ------------------------------ */

const exporting = ref(false)

async function handleExport(): Promise<void> {
  if (exporting.value) return
  exporting.value = true
  try {
    // 使用已生效的 query（而非尚未提交的搜索输入）与当前排序
    const params: OrderQuery = {
      ...(extractFilters(query.value) as Partial<OrderQuery>),
      pageNum: 1,
      pageSize: 1000,
    }
    const sortField = normalizeSortField(sort.field)
    if (sortField && sort.order) {
      params.sortField = sortField
      params.sortOrder = sort.order
    }
    const result = await getOrderListApi(params)
    if (!result.list.length) {
      message.warning('当前筛选条件下暂无可导出的订单')
      return
    }
    const filename = `订单数据_${dayjs().format('YYYY-MM-DD')}.csv`
    exportCsv(filename, exportColumns, result.list)
    message.success(`已导出 ${result.list.length} 条订单`)
  } catch (error) {
    console.warn('[order] 导出订单失败：', error)
  } finally {
    exporting.value = false
  }
}

/* ------------------------------ 小工具 ------------------------------ */

async function handleCopy(text: string, label: string): Promise<void> {
  try {
    await copyText(text)
    message.success(`${label}已复制`)
  } catch (error) {
    console.warn('[order] 复制失败：', error)
    message.warning('复制失败，请手动选择文本复制')
  }
}
</script>

<template>
  <div class="page order-list-page">
    <PageHeader
      eyebrow="业务中心"
      title="订单管理"
      description="集中管理订单状态与履约进度，支持条件筛选、批量删除与数据导出"
    >
      <template #extra>
        <a-button v-if="canAdd" @click="goCreatePage">
          <template #icon><FormOutlined aria-hidden="true" /></template>
          创建订单
        </a-button>
      </template>
    </PageHeader>

    <SearchForm
      v-model="searchModel"
      :fields="searchFields"
      :loading="loading"
      @search="handleSearch"
      @reset="handleReset"
    />

    <ProTable
      :columns="columns"
      :data-source="list"
      :loading="loading"
      :pagination="pagination"
      :action-column="{ width: 152 }"
      :selectable="canDelete"
      :selected-row-keys="selectedRowKeys"
      row-key="id"
      column-setting-key="business:order:list"
      @update:selected-row-keys="handleSelectionChange"
      @page-change="handlePageChange"
      @refresh="refresh"
      @sort-change="handleOrderSort"
    >
      <template #toolbar>
        <span
          class="toolbar-summary"
          :class="{ 'is-filtered': hasActiveFilters }"
          aria-live="polite"
        >
          <span class="toolbar-summary__dot" aria-hidden="true" />
          <span class="toolbar-summary__text">{{ hasActiveFilters ? '当前筛选' : '共' }} <strong>{{ pagination.total }}</strong> 笔订单</span>
        </span>
        <a-button v-if="canAdd" type="primary" @click="openCreate">
          <template #icon><PlusOutlined aria-hidden="true" /></template>
          新增订单
        </a-button>
        <a-popconfirm
          v-if="canDelete"
          :title="batchDeleteTitle"
          ok-text="确定删除"
          cancel-text="取消操作"
          :ok-button-props="{ danger: true }"
          :disabled="selectedRowKeys.length === 0"
          @confirm="handleBatchDelete"
        >
          <a-button
            danger
            :disabled="selectedRowKeys.length === 0"
            :loading="batchDeleting"
          >
            <template #icon><DeleteOutlined aria-hidden="true" /></template>
            批量删除{{ selectedRowKeys.length ? `（${selectedRowKeys.length}）` : '' }}
          </a-button>
        </a-popconfirm>
        <a-button v-if="canExport" :loading="exporting" @click="handleExport">
          <template #icon><DownloadOutlined aria-hidden="true" /></template>
          导出 CSV
        </a-button>
        <a-button
          v-if="canDelete && selectedRowKeys.length"
          type="link"
          size="small"
          class="clear-selection"
          @click="clearSelection"
        >
          清空选择
        </a-button>
      </template>

      <template #order-no="{ record }">
        <div class="order-no">
          <router-link
            v-if="canView"
            :to="`/business/order/${record.id}`"
            class="order-no__link mono"
            :title="`查看订单 ${record.orderNo}`"
          >
            {{ record.orderNo }}
          </router-link>
          <span v-else class="order-no__text mono">{{ record.orderNo }}</span>
          <a-tooltip title="复制订单号">
            <button
              type="button"
              class="order-icon-btn"
              aria-label="复制订单号"
              @click="handleCopy(record.orderNo, '订单号')"
            >
              <CopyOutlined aria-hidden="true" />
            </button>
          </a-tooltip>
        </div>
      </template>

      <template #customer="{ record }">
        <div class="customer-cell">
          <span class="customer-cell__name">{{ record.customerName }}</span>
          <span class="customer-cell__phone mono">{{ maskPhone(record.customerPhone) }}</span>
        </div>
      </template>

      <template #product="{ record }">
        <div class="product-cell">
          <span class="product-cell__name" :title="record.productName">{{ record.productName }}</span>
          <span class="product-cell__meta mono">{{ record.sku || '—' }}</span>
        </div>
      </template>

      <template #amount="{ record }">
        <span class="money-strong mono">¥{{ formatMoney(record.amount) }}</span>
      </template>

      <template #channel="{ record }">
        <OrderChannelBadge :channel="record.channel" />
      </template>

      <template #status="{ record }">
        <OrderStatusTag :status="record.status" />
      </template>

      <template #created-at="{ record }">
        <span class="time-cell">{{ formatDateTime(record.createdAt) }}</span>
      </template>

      <template #action="{ record }">
        <div class="row-actions">
          <a-button
            v-if="canView"
            type="link"
            size="small"
            class="row-action"
            @click="goDetail(record as OrderRecord)"
          >
            查看
          </a-button>
          <a-button
            v-if="canEdit"
            type="link"
            size="small"
            class="row-action"
            @click="openEdit(record as OrderRecord)"
          >
            编辑
          </a-button>
          <a-popconfirm
            v-if="canDelete"
            :title="`确定删除订单 ${record.orderNo} 吗？删除后不可恢复。`"
            ok-text="确定删除"
            cancel-text="取消操作"
            :ok-button-props="{ danger: true }"
            @confirm="handleRowDelete(record as OrderRecord)"
          >
            <a-button
              type="link"
              size="small"
              danger
              class="row-action"
              :loading="deletingRowId === record.id"
            >
              删除
            </a-button>
          </a-popconfirm>
          <span v-if="!canView && !canEdit && !canDelete" class="row-actions__empty">—</span>
        </div>
      </template>
    </ProTable>

    <OrderFormModal v-model:open="formOpen" :order="editingOrder" @success="handleFormSuccess" />
  </div>
</template>

<style scoped lang="less">
.order-list-page {
  position: relative;
}

.order-no {
  display: flex;
  align-items: center;
  gap: 2px;
  min-width: 0;
}

.order-no__link,
.order-no__text {
  overflow: hidden;
  color: var(--app-text-strong, #101828);
  font-size: 12.5px;
  font-weight: 600;
  letter-spacing: 0.01em;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.order-no__link {
  transition: color 0.16s ease;
}

.order-no__link:hover {
  color: var(--color-primary, #1677ff);
  text-decoration: underline;
  text-underline-offset: 2px;
}

.order-icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  width: 22px;
  height: 22px;
  padding: 0;
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 11px;
  background: transparent;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  opacity: 0.6;
  transition:
    color 0.16s ease,
    background-color 0.16s ease,
    opacity 0.16s ease;
}

.order-no:hover .order-icon-btn,
.order-icon-btn:focus-visible {
  color: var(--color-primary, #1677ff);
  opacity: 1;
}

.order-icon-btn:hover {
  color: var(--color-primary, #1677ff);
  background: rgba(var(--primary-rgb, 22, 119, 255), 0.08);
}

.order-icon-btn:focus-visible {
  outline: 2px solid rgba(var(--primary-rgb, 22, 119, 255), 0.35);
  outline-offset: 1px;
}

.customer-cell,
.product-cell {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  line-height: 1.4;
}

.customer-cell__name,
.product-cell__name {
  overflow: hidden;
  color: var(--app-text, #1f2937);
  font-size: 13.5px;
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.customer-cell__phone,
.product-cell__meta {
  overflow: hidden;
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 11.5px;
  letter-spacing: 0;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.money-strong {
  color: var(--app-text-strong, #101828);
  font-size: 13.5px;
  font-weight: 700;
  letter-spacing: -0.005em;
  white-space: nowrap;
}

.time-cell {
  color: var(--app-text-secondary, #667085);
  font-size: 12.5px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.clear-selection {
  padding-inline: 4px !important;
  font-size: 12.5px;
  font-weight: 500;
}

.row-actions {
  display: flex;
  align-items: center;
  gap: 1px;
  white-space: nowrap;
}

.row-action {
  height: 26px !important;
  padding: 0 6px !important;
  font-size: 13px;
  border-radius: 6px;
}

.row-actions__empty {
  color: var(--app-text-tertiary, #98a2b3);
}

.toolbar-summary {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-right: 4px;
  padding-right: 12px;
  color: var(--app-text-secondary, #667085);
  font-size: 12.5px;
  line-height: 1.5;
  white-space: nowrap;
  border-right: 1px solid var(--app-border-light, #eef1f5);
}

.toolbar-summary strong {
  margin: 0 1px;
  color: var(--app-text-strong, #101828);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.toolbar-summary__dot {
  flex: 0 0 auto;
  width: 6px;
  height: 6px;
  background: #98a2b3;
  border-radius: 50%;
}

.toolbar-summary.is-filtered .toolbar-summary__dot {
  background: var(--color-primary, #1677ff);
}

@media (max-width: 767px) {
  .order-list-page :deep(.pro-table__toolbar-left) {
    row-gap: 8px;
  }

  .toolbar-summary {
    flex-basis: 100%;
    padding-right: 0;
    border-right: none;
  }
}
</style>
