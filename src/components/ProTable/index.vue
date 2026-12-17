<script setup lang="ts">
import { computed, reactive, ref, useSlots, watch } from 'vue'
import {
  ColumnHeightOutlined,
  ReloadOutlined,
  SettingOutlined,
} from '@ant-design/icons-vue'
import { useAppStore } from '@/stores/app'
import { useAuthStore } from '@/stores/auth'
import type { TableSortPayload } from '@/types'
import TablePagination from './TablePagination.vue'
import type {
  ProTableAction,
  ProTableActionColumn,
  ProTableColumn,
  ProTableProps,
} from './types'

const props = withDefaults(defineProps<ProTableProps<any>>(), {
  loading: false,
  rowKey: 'id',
  pagination: undefined,
  selectable: false,
  selectedRowKeys: () => [],
  actions: undefined,
  actionColumn: undefined,
  showRefresh: true,
  showColumnSetting: true,
  columnSettingKey: '',
  defaultExpandAllRows: false,
  expandedRowKeys: undefined,
})

const emit = defineEmits<{
  (e: 'update:selectedRowKeys', keys: Array<string | number>): void
  (e: 'selectionChange', keys: Array<string | number>, rows: any[]): void
  (e: 'pageChange', page: number, pageSize: number): void
  (e: 'refresh'): void
  (e: 'sortChange', payload: TableSortPayload): void
  (e: 'action', payload: { key: string; record: any }): void
  (e: 'update:expandedRowKeys', keys: Array<string | number>): void
}>()

const slots = useSlots()
const authStore = useAuthStore()
const appStore = useAppStore()
const pendingActions = reactive(new Set<string>())

function normalizeColumnKey(column: ProTableColumn<any>, index: number): string {
  if (column.key) return String(column.key)
  if (Array.isArray(column.dataIndex)) return column.dataIndex.join('.')
  if (column.dataIndex) return String(column.dataIndex)
  return `column_${index}`
}

const normalizedColumns = computed(() =>
  props.columns.map((column, index) => ({
    ...column,
    key: normalizeColumnKey(column, index),
  })),
)

const allColumnKeys = computed(() => normalizedColumns.value.map((column) => column.key))
const hiddenKeys = ref<string[]>([])
const settingInitialized = ref(false)

function readStoredHidden(): string[] {
  if (!props.columnSettingKey) return []
  try {
    const raw = localStorage.getItem(`ant-admin:columns:${props.columnSettingKey}`)
    const parsed: unknown = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.map(String) : []
  } catch {
    return []
  }
}

function initColumnSetting(): void {
  const stored = readStoredHidden()
  hiddenKeys.value = allColumnKeys.value.filter((key) => stored.includes(key))
  settingInitialized.value = true
}
initColumnSetting()

watch(allColumnKeys, (keys) => {
  if (!settingInitialized.value) return
  const previousHidden = hiddenKeys.value.filter((key) => keys.includes(key))
  hiddenKeys.value = previousHidden
})

function persistHidden(): void {
  if (!props.columnSettingKey) return
  try {
    localStorage.setItem(
      `ant-admin:columns:${props.columnSettingKey}`,
      JSON.stringify(hiddenKeys.value),
    )
  } catch {
    // ignore
  }
}

const visibleBaseColumns = computed(() =>
  normalizedColumns.value.filter((column) => !hiddenKeys.value.includes(column.key)),
)

const actionColumnConfig = computed<Required<ProTableActionColumn> | null>(() => {
  if (props.actionColumn === false) return null
  return {
    title: '操作',
    width: 160,
    fixed: 'right',
    ...(props.actionColumn || {}),
  }
})

const hasActionColumn = computed(
  () => Boolean(actionColumnConfig.value) && (Boolean(props.actions) || Boolean(slots.action)),
)

const displayColumns = computed(() => {
  const columns: Array<Record<string, any>> = visibleBaseColumns.value.map((column) => ({ ...column }))
  if (hasActionColumn.value && actionColumnConfig.value) {
    columns.push({
      key: '__actions__',
      title: actionColumnConfig.value.title,
      dataIndex: '__actions__',
      width: actionColumnConfig.value.width,
      fixed: actionColumnConfig.value.fixed,
      className: 'pro-table__action-column',
    })
  }
  return columns
})

const scrollX = computed(() => {
  const width = displayColumns.value.reduce((total, column) => {
    if (typeof column.width === 'number') return total + column.width
    return total + 160
  }, 0)
  return Math.max(width, 720)
})

const settingColumns = computed(() =>
  normalizedColumns.value.map((column) => ({
    key: column.key,
    title: column.title,
  })),
)

function resetColumnSetting(): void {
  hiddenKeys.value = []
  persistHidden()
}

function toggleColumn(key: string, visible: boolean): void {
  if (visible) {
    hiddenKeys.value = hiddenKeys.value.filter((item) => item !== key)
  } else if (!hiddenKeys.value.includes(key)) {
    hiddenKeys.value = [...hiddenKeys.value, key]
  }
  persistHidden()
}

const rowSelection = computed(() => {
  if (!props.selectable) return undefined
  return {
    selectedRowKeys: props.selectedRowKeys,
    fixed: true,
    columnWidth: 46,
    onChange: (keys: Array<string | number>, rows: any[]) => {
      emit('update:selectedRowKeys', keys)
      emit('selectionChange', keys, rows)
    },
  }
})

const showToolbar = computed(
  () =>
    Boolean(slots.toolbar) ||
    Boolean(slots['toolbar-right']) ||
    props.showRefresh ||
    (props.showColumnSetting && settingColumns.value.length > 0),
)

const tableBindings = computed(() => {
  if (props.expandedRowKeys !== undefined) {
    return {
      expandedRowKeys: props.expandedRowKeys,
      'onUpdate:expandedRowKeys': (keys: Array<string | number>) =>
        emit('update:expandedRowKeys', keys),
    }
  }
  return { defaultExpandAllRows: props.defaultExpandAllRows }
})

function getColumnSlot(column: Record<string, any>): string {
  return typeof column?.slot === 'string' ? column.slot : ''
}

function getRowKey(record: any, index?: number): string | number {
  if (typeof props.rowKey === 'function') return props.rowKey(record)
  const value = record?.[props.rowKey]
  return value ?? index ?? 0
}

function getVisibleActions(record: any): ProTableAction<any>[] {
  const raw =
    typeof props.actions === 'function' ? props.actions(record) : props.actions || []
  return raw.filter((action) => authStore.hasPermission(action.permission))
}

function isActionDisabled(action: ProTableAction<any>, record: any): boolean {
  return typeof action.disabled === 'function' ? action.disabled(record) : Boolean(action.disabled)
}

function getActionLabel(action: ProTableAction<any>, record: any): string {
  return typeof action.label === 'function' ? action.label(record) : action.label
}

function getConfirmTitle(action: ProTableAction<any>, record: any): string {
  return typeof action.confirm === 'function' ? action.confirm(record) : action.confirm || '确认执行该操作吗？'
}

function isActionLoading(record: any, index: number, key: string): boolean {
  return pendingActions.has(`${getRowKey(record, index)}:${key}`)
}

async function runAction(action: ProTableAction<any>, record: any, index: number): Promise<void> {
  const pendingKey = `${getRowKey(record, index)}:${action.key}`
  if (pendingActions.has(pendingKey)) return
  pendingActions.add(pendingKey)
  emit('action', { key: action.key, record })
  try {
    await action.onClick?.(record, index)
  } catch (error) {
    console.warn('[ProTable] 操作执行失败：', error)
  } finally {
    pendingActions.delete(pendingKey)
  }
}

function handleTableChange(
  _pagination: unknown,
  _filters: unknown,
  sorter: any,
): void {
  const currentSorter = Array.isArray(sorter) ? sorter[0] : sorter
  if (!currentSorter) return
  const rawField = currentSorter.field
  const field = Array.isArray(rawField) ? rawField.join('.') : rawField
  const payload: TableSortPayload = {
    field: field !== undefined && field !== null ? String(field) : currentSorter.columnKey,
    order: currentSorter.order,
  }
  emit('sortChange', payload)
}

function handlePageChange(page: number, pageSize: number): void {
  emit('pageChange', page, pageSize)
}

function handleRefresh(): void {
  emit('refresh')
}

</script>

<template>
  <div class="pro-table">
    <div v-if="showToolbar" class="pro-table__toolbar">
      <div class="pro-table__toolbar-left">
        <slot name="toolbar" />
      </div>
      <div class="pro-table__toolbar-right">
        <slot name="toolbar-right" />
        <a-tooltip v-if="showRefresh" title="刷新列表">
          <button
            type="button"
            class="pro-table__icon-btn"
            :class="{ 'is-loading': loading }"
            aria-label="刷新列表"
            @click="handleRefresh"
          >
            <ReloadOutlined />
          </button>
        </a-tooltip>
        <a-popover
          v-if="showColumnSetting && settingColumns.length"
          trigger="click"
          placement="bottomRight"
          overlay-class-name="pro-table__column-popover"
        >
          <template #content>
            <div class="column-setting">
              <div class="column-setting__header">
                <span>自定义列</span>
                <a-button type="link" size="small" @click="resetColumnSetting">恢复默认</a-button>
              </div>
              <div class="column-setting__list">
                <a-checkbox
                  v-for="column in settingColumns"
                  :key="column.key"
                  :checked="!hiddenKeys.includes(column.key)"
                  @change="(event: any) => toggleColumn(column.key, event.target.checked)"
                >
                  {{ column.title }}
                </a-checkbox>
              </div>
              <div class="column-setting__tip">
                <SettingOutlined /> 勾选需要展示的列，设置将自动保存
              </div>
            </div>
          </template>
          <button type="button" class="pro-table__icon-btn" aria-label="列设置" title="列设置">
            <ColumnHeightOutlined />
          </button>
        </a-popover>
      </div>
    </div>

    <a-table
      :columns="displayColumns"
      :data-source="dataSource"
      :loading="loading"
      :row-key="rowKey"
      :pagination="false"
      :row-selection="rowSelection"
      :scroll="{ x: scrollX }"
      :size="appStore.settings.componentSize"
      v-bind="tableBindings"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record, index, text }">
        <template v-if="column.key === '__actions__'">
          <div v-if="$slots.action" class="pro-table__actions">
            <slot name="action" :record="record" :index="index" :column="column" />
          </div>
          <div v-else class="pro-table__actions">
            <template
              v-for="action in getVisibleActions(record)"
              :key="action.key"
            >
              <a-popconfirm
                v-if="action.confirm && !isActionDisabled(action, record)"
                :title="getConfirmTitle(action, record)"
                ok-text="确定"
                cancel-text="取消"
                @confirm="runAction(action, record, index)"
              >
                <a-button
                  type="link"
                  size="small"
                  class="pro-table__action-btn"
                  :danger="action.danger"
                  :loading="isActionLoading(record, index, action.key)"
                >
                  {{ getActionLabel(action, record) }}
                </a-button>
              </a-popconfirm>
              <a-button
                v-else
                type="link"
                size="small"
                class="pro-table__action-btn"
                :danger="action.danger"
                :disabled="isActionDisabled(action, record)"
                :loading="isActionLoading(record, index, action.key)"
                @click="runAction(action, record, index)"
              >
                {{ getActionLabel(action, record) }}
              </a-button>
            </template>
            <span
              v-if="getVisibleActions(record).length === 0"
              class="pro-table__action-empty"
            >
              —
            </span>
          </div>
        </template>
        <template v-else-if="getColumnSlot(column)">
          <slot
            :name="getColumnSlot(column)"
            :record="record"
            :text="text"
            :index="index"
            :column="column"
          />
        </template>
        <template v-else>
          <span class="pro-table__cell-text">{{ text ?? '—' }}</span>
        </template>
      </template>
    </a-table>

    <TablePagination
      v-if="pagination"
      :current="pagination.current"
      :page-size="pagination.pageSize"
      :total="pagination.total"
      :selected-count="selectedRowKeys.length"
      @change="handlePageChange"
    />
  </div>
</template>

<style scoped lang="less">
.pro-table {
  background: #fff;
  border: 1px solid var(--app-border-light, #eef1f5);
  border-radius: var(--app-radius-card, 14px);
  box-shadow: var(--app-shadow-card, 0 1px 2px rgba(16, 24, 40, 0.03), 0 6px 20px rgba(15, 23, 42, 0.035));
  overflow: hidden;
}

.pro-table__toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px 16px;
  padding: 16px 20px;
  min-height: 62px;
}

.pro-table__toolbar-left {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  min-width: 0;
}

.pro-table__toolbar-right {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-left: auto;
}

.pro-table__icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  padding: 0;
  color: var(--app-text-secondary, #667085);
  font-size: 15px;
  background: #fff;
  border: 1px solid var(--app-border-light, #eef1f5);
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.18s ease;
}

.pro-table__icon-btn:hover {
  color: var(--color-primary, #1677ff);
  border-color: color-mix(in srgb, var(--color-primary, #1677ff) 36%, #fff);
  background: color-mix(in srgb, var(--color-primary, #1677ff) 5%, #fff);
}

.pro-table__icon-btn.is-loading :deep(.anticon) {
  animation: pro-table-spin 0.9s linear infinite;
}

@keyframes pro-table-spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

.pro-table :deep(.ant-table-wrapper) {
  border-radius: 0;
}

.pro-table :deep(.ant-table) {
  border-radius: 0;
}

.pro-table :deep(.ant-table-thead > tr > th) {
  font-weight: 600;
  font-size: 13px;
  white-space: nowrap;
}

.pro-table :deep(.ant-table-tbody > tr > td) {
  color: var(--app-text, #1f2937);
}

.pro-table :deep(.ant-table-thead > tr > th::before) {
  display: none;
}

.pro-table :deep(.ant-table-tbody > tr:last-child > td) {
  border-bottom: none;
}

.pro-table :deep(.ant-table-cell-fix-right-first::after) {
  box-shadow: -8px 0 12px -8px rgba(15, 23, 42, 0.09);
}

.pro-table__cell-text {
  display: inline-block;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  vertical-align: bottom;
}

.pro-table__actions {
  display: flex;
  align-items: center;
  flex-wrap: nowrap;
  gap: 1px;
  white-space: nowrap;
}

.pro-table__action-btn {
  height: 26px !important;
  padding: 0 7px !important;
  font-size: 13px;
  border-radius: 6px;
}

.pro-table__action-btn:hover {
  background: color-mix(in srgb, var(--color-primary, #1677ff) 7%, #fff) !important;
}

.pro-table__action-empty {
  color: var(--app-text-tertiary, #98a2b3);
}

.column-setting {
  width: 210px;
  max-height: 360px;
  overflow: auto;
  padding: 4px 2px;
}

.column-setting__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
  color: var(--app-text, #1f2937);
  font-size: 13px;
  font-weight: 600;
}

.column-setting__list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 6px 2px 10px;
}

.column-setting__list :deep(.ant-checkbox-wrapper) {
  margin-inline-start: 0;
  font-size: 13px;
}

.column-setting__tip {
  display: flex;
  align-items: center;
  gap: 5px;
  padding-top: 9px;
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 12px;
  border-top: 1px dashed var(--app-border-light, #eef1f5);
}

@media (max-width: 767px) {
  .pro-table__toolbar {
    padding: 14px;
  }

  .pro-table__toolbar-right {
    margin-left: 0;
  }
}
</style>
