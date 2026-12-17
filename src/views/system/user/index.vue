<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { message, Modal } from 'ant-design-vue'
import { DeleteOutlined, DownloadOutlined, PlusOutlined } from '@ant-design/icons-vue'
import PageHeader from '@/components/PageHeader/index.vue'
import SearchForm from '@/components/SearchForm/index.vue'
import ProTable from '@/components/ProTable/index.vue'
import type { ProTableColumn } from '@/components/ProTable/types'
import type { SearchField } from '@/components/SearchForm/types'
import { useTable } from '@/composables/useTable'
import { useAuthStore } from '@/stores/auth'
import { getRoleOptionsApi } from '@/api/role'
import {
  batchDeleteUsersApi,
  deleteUserApi,
  getUserListApi,
  resetUserPasswordApi,
  updateUserStatusApi,
} from '@/api/user'
import { exportCsv, type CsvColumn } from '@/utils/download'
import { formatDateTime } from '@/utils/format'
import type { PageResult, RoleOption, UserItem, UserQuery } from '@/types'
import UserAvatar from './components/UserAvatar.vue'
import UserFormModal from './components/UserFormModal.vue'
import {
  getGenderLabel,
  USER_STATUS_LABELS,
  USER_STATUS_OPTIONS,
} from './constants'

type UserFilters = Omit<UserQuery, 'pageNum' | 'pageSize'>

const router = useRouter()
const authStore = useAuthStore()

const canAdd = computed(() => authStore.hasPermission('system:user:add'))
const canEdit = computed(() => authStore.hasPermission('system:user:edit'))
const canDelete = computed(() => authStore.hasPermission('system:user:delete'))
const canExport = computed(() => authStore.hasPermission('system:user:export'))
const canReset = computed(() => authStore.hasPermission('system:user:reset'))
const canView = computed(() => authStore.hasPermission('system:user:view'))
const hasAnyRowAction = computed(() =>
  authStore.hasPermission([
    'system:user:view',
    'system:user:reset',
    'system:user:edit',
    'system:user:delete',
  ]),
)

const loadFailed = ref(false)

/** 把 SearchForm 的值转换为列表 / 导出接口的查询参数 */
function buildUserFilters(values: Record<string, any>): UserFilters {
  const filters: UserFilters = {}
  const keyword = typeof values.keyword === 'string' ? values.keyword.trim() : ''
  if (keyword) filters.keyword = keyword
  if (values.roleId !== undefined && values.roleId !== null && values.roleId !== '') {
    filters.roleId = Number(values.roleId)
  }
  if (values.status !== undefined && values.status !== null && values.status !== '') {
    filters.status = Number(values.status) === 0 ? 0 : 1
  }
  const range = values.createdAtRange
  if (Array.isArray(range) && range.length === 2 && range[0] && range[1]) {
    filters.startDate = String(range[0])
    filters.endDate = String(range[1])
  }
  return filters
}

async function fetchUsers(params: Record<string, any>): Promise<PageResult<UserItem>> {
  try {
    const result = await getUserListApi(params as UserQuery)
    loadFailed.value = false
    return result
  } catch (error) {
    loadFailed.value = true
    throw error
  }
}

const {
  query,
  list: rawList,
  loading,
  pagination,
  selectedRowKeys,
  refresh,
  reload,
  handleSearch,
  handleReset,
  handlePageChange,
  handleSortChange,
  handleSelectionChange,
  clearSelection,
} = useTable<UserItem>({
  fetcher: fetchUsers,
  defaultQuery: {},
  defaultPageSize: 10,
  transform: (values) => buildUserFilters(values),
})

const tableData = computed<UserItem[]>(() => rawList.value)

// ------------------------------ 角色下拉 ------------------------------
const roleOptions = ref<RoleOption[]>([])
const roleOptionsLoading = ref(false)

async function loadRoleOptions(force = false): Promise<void> {
  if (roleOptionsLoading.value) return
  if (!force && roleOptions.value.length) return
  roleOptionsLoading.value = true
  try {
    roleOptions.value = await getRoleOptionsApi()
  } catch (error) {
    console.warn('[user] 角色选项加载失败：', error)
  } finally {
    roleOptionsLoading.value = false
  }
}

// ------------------------------ 搜索条件 ------------------------------
const searchFields = computed<SearchField[]>(() => [
  {
    prop: 'keyword',
    label: '关键词',
    placeholder: '账号 / 姓名 / 手机号 / 邮箱',
  },
  {
    prop: 'roleId',
    label: '角色',
    type: 'select',
    placeholder: '全部角色',
    options: roleOptions.value.map((role) => ({
      label: role.label,
      value: role.value,
      disabled: role.disabled,
    })),
  },
  {
    prop: 'status',
    label: '状态',
    type: 'select',
    placeholder: '全部状态',
    options: USER_STATUS_OPTIONS.map((option) => ({ ...option })),
  },
  {
    prop: 'createdAtRange',
    label: '创建时间',
    type: 'dateRange',
  },
])

// ------------------------------ 表格列 ------------------------------
const columns: ProTableColumn<UserItem>[] = [
  { title: '用户', key: 'user', dataIndex: 'nickname', width: 212, fixed: 'left', slot: 'user' },
  { title: '角色', key: 'role', dataIndex: 'roleName', width: 112, slot: 'role' },
  { title: '所属部门', key: 'department', dataIndex: 'department', width: 112, slot: 'department' },
  { title: '手机号', key: 'phone', dataIndex: 'phone', width: 128, slot: 'phone' },
  { title: '状态', key: 'status', dataIndex: 'status', width: 104, align: 'center', slot: 'status' },
  { title: '创建时间', key: 'createdAt', dataIndex: 'createdAt', width: 150, slot: 'createdAt' },
]

const actionColumn = computed(() => (hasAnyRowAction.value ? { width: 232 } : (false as const)))

// ------------------------------ 行状态 / 操作 ------------------------------
function isSelfRecord(record: UserItem): boolean {
  return authStore.user?.id === record.id
}

function canOpenDetail(record: UserItem): boolean {
  const resolved = router.resolve(`/system/user/${record.id}`)
  return Boolean(resolved.name) && resolved.name !== 'NotFound' && resolved.name !== 'NotFoundPage'
}

function goDetail(record: UserItem): void {
  void router.push(`/system/user/${record.id}`)
}

const statusLoadingId = ref<number | null>(null)
const resetLoadingId = ref<number | null>(null)
const deleteLoadingId = ref<number | null>(null)
const batchDeleting = ref(false)
const exporting = ref(false)

async function handleStatusChange(
  record: UserItem,
  checked: boolean | string | number,
): Promise<void> {
  if (isSelfRecord(record)) {
    message.warning('不能停用当前登录账号')
    return
  }
  if (statusLoadingId.value !== null) return
  const nextStatus: 0 | 1 = checked ? 1 : 0
  statusLoadingId.value = record.id
  try {
    const updated = await updateUserStatusApi(record.id, nextStatus)
    record.status = updated?.status === 0 ? 0 : nextStatus
    message.success(
      nextStatus === 1
        ? `已启用用户「${record.nickname}」`
        : `已停用用户「${record.nickname}」`,
    )
  } catch (error) {
    // 错误提示由 http 拦截器统一处理，开关保持原状态
    console.warn('[user] 更新用户状态失败：', error)
  } finally {
    statusLoadingId.value = null
  }
}

async function handleResetPassword(record: UserItem): Promise<void> {
  if (isSelfRecord(record)) {
    message.warning('请前往个人中心修改当前登录账号的密码')
    return
  }
  if (resetLoadingId.value !== null) return
  resetLoadingId.value = record.id
  try {
    const result = await resetUserPasswordApi(record.id)
    message.success(
      `「${record.nickname}」的密码已重置为 ${result?.password || '123456'}`,
      5,
    )
  } catch (error) {
    console.warn('[user] 重置用户密码失败：', error)
  } finally {
    resetLoadingId.value = null
  }
}

async function handleDelete(record: UserItem): Promise<void> {
  if (isSelfRecord(record)) {
    message.warning('不能删除当前登录账号')
    return
  }
  if (deleteLoadingId.value !== null) return
  deleteLoadingId.value = record.id
  try {
    await deleteUserApi(record.id)
    message.success(`已删除用户「${record.nickname}」`)
    if (selectedRowKeys.value.includes(record.id)) {
      selectedRowKeys.value = selectedRowKeys.value.filter((key) => key !== record.id)
    }
    await refresh()
  } catch (error) {
    console.warn('[user] 删除用户失败：', error)
  } finally {
    deleteLoadingId.value = null
  }
}

function confirmBatchDelete(): void {
  if (!canDelete.value) return
  const ids = selectedRowKeys.value
    .map((key) => Number(key))
    .filter((id) => Number.isFinite(id))
  if (!ids.length) {
    message.warning('请先选择要删除的用户')
    return
  }
  const currentId = authStore.user?.id
  if (currentId !== undefined && ids.includes(currentId)) {
    message.warning('所选用户包含当前登录账号，请取消勾选后再删除')
    return
  }
  Modal.confirm({
    title: `确认删除选中的 ${ids.length} 位用户？`,
    content: '删除后这些账号将无法登录且不可恢复，请谨慎操作。',
    okText: '确认删除',
    cancelText: '取消操作',
    okType: 'danger',
    async onOk() {
      if (batchDeleting.value) return
      batchDeleting.value = true
      try {
        const result = await batchDeleteUsersApi(ids)
        const removed = result?.removed ?? ids.length
        message.success(`已删除 ${removed} 位用户`)
        clearSelection()
        await refresh()
      } catch (error) {
        console.warn('[user] 批量删除用户失败：', error)
        throw error
      } finally {
        batchDeleting.value = false
      }
    },
  })
}

// ------------------------------ 导出 CSV ------------------------------
const csvColumns: CsvColumn<UserItem>[] = [
  { title: '用户ID', value: (row) => row.id },
  { title: '登录账号', value: (row) => row.username },
  { title: '姓名', value: (row) => row.nickname },
  { title: '性别', value: (row) => getGenderLabel(row.gender) },
  { title: '手机号', value: (row) => row.phone },
  { title: '邮箱', value: (row) => row.email },
  { title: '所属部门', value: (row) => row.department },
  { title: '角色', value: (row) => row.roleName },
  { title: '状态', value: (row) => USER_STATUS_LABELS[row.status] || '—' },
  { title: '创建时间', value: (row) => formatDateTime(row.createdAt) },
  {
    title: '最后登录时间',
    value: (row) => (row.lastLoginAt ? formatDateTime(row.lastLoginAt) : '尚未登录'),
  },
  { title: '备注', value: (row) => row.remark || '' },
]

async function handleExport(): Promise<void> {
  if (!canExport.value || exporting.value) return
  exporting.value = true
  try {
    const filters = buildUserFilters(query.value)
    const result = await getUserListApi({ ...filters, pageNum: 1, pageSize: 1000 })
    const rows = result.list || []
    if (!rows.length) {
      message.info('当前筛选条件下没有可导出的用户')
      return
    }
    const filename = `用户列表_${formatDateTime(new Date(), 'YYYYMMDD_HHmmss')}.csv`
    exportCsv<UserItem>(filename, csvColumns, rows)
    if (result.total > rows.length) {
      message.warning(
        `当前筛选共 ${result.total} 条，已导出前 ${rows.length} 条（单次最多导出 1000 条）`,
        5,
      )
    } else {
      message.success(`已导出 ${rows.length} 条用户数据`)
    }
  } catch (error) {
    console.warn('[user] 导出用户数据失败：', error)
  } finally {
    exporting.value = false
  }
}

// ------------------------------ 新增 / 编辑弹窗 ------------------------------
const formOpen = ref(false)
const editingUser = ref<UserItem | null>(null)

function openCreate(): void {
  editingUser.value = null
  formOpen.value = true
  void loadRoleOptions(true)
}

function openEdit(record: UserItem): void {
  editingUser.value = record
  formOpen.value = true
  void loadRoleOptions(true)
}

async function handleFormSuccess(mode: 'create' | 'edit'): Promise<void> {
  if (mode === 'create') {
    clearSelection()
    await reload()
  } else {
    await refresh()
  }
}

async function retryLoad(): Promise<void> {
  loadFailed.value = false
  await refresh()
}


onMounted(() => {
  void loadRoleOptions(false)
})
</script>

<template>
  <div class="user-page">
    <PageHeader
      eyebrow="系统管理"
      title="用户管理"
      description="管理后台账号、角色与状态，支持关键词检索、批量操作与数据导出。"
    >
      <template #extra>
        <div class="page-summary">
          <span class="page-summary__dot" aria-hidden="true"></span>
          共 <strong>{{ pagination.total }}</strong> 位用户
        </div>
      </template>
    </PageHeader>

    <SearchForm
      :model-value="query"
      :fields="searchFields"
      :loading="loading"
      @search="handleSearch"
      @reset="handleReset"
    />

    <a-alert
      v-if="loadFailed"
      class="page-alert"
      type="warning"
      show-icon
      message="用户列表加载失败，请检查网络后重试"
    >
      <template #action>
        <a-button size="small" type="link" @click="retryLoad">重新加载</a-button>
      </template>
    </a-alert>

    <ProTable
      v-model:selected-row-keys="selectedRowKeys"
      :columns="columns"
      :data-source="tableData"
      :loading="loading"
      :pagination="pagination"
      :selectable="canDelete"
      :action-column="actionColumn"
      column-setting-key="system-user"
      row-key="id"
      @page-change="handlePageChange"
      @refresh="refresh"
      @sort-change="handleSortChange"
      @selection-change="handleSelectionChange"
    >
      <template #toolbar>
        <a-button v-if="canAdd" type="primary" @click="openCreate">
          <template #icon><PlusOutlined /></template>
          新增用户
        </a-button>
        <a-button
          v-if="canDelete"
          danger
          :disabled="selectedRowKeys.length === 0"
          :loading="batchDeleting"
          @click="confirmBatchDelete"
        >
          <template #icon><DeleteOutlined /></template>
          批量删除
        </a-button>
        <a-button v-if="canExport" :loading="exporting" @click="handleExport">
          <template #icon><DownloadOutlined /></template>
          导出 CSV
        </a-button>
        <a-button
          v-if="selectedRowKeys.length > 0"
          type="link"
          size="small"
          class="toolbar-clear"
          @click="clearSelection"
        >
          清空选择
        </a-button>
      </template>

      <template #user="{ record }">
        <div class="user-cell">
          <UserAvatar :name="record.nickname" :color="record.avatarColor" :size="38" />
          <div class="user-cell__meta">
            <div class="user-cell__name">
              <span class="user-cell__nickname">{{ record.nickname }}</span>
              <span v-if="isSelfRecord(record as UserItem)" class="self-badge">我</span>
            </div>
            <div class="user-cell__account">@{{ record.username }}</div>
          </div>
        </div>
      </template>

      <template #role="{ record }">
        <span class="role-pill">{{ record.roleName || '未分配角色' }}</span>
      </template>

      <template #department="{ record }">
        <span class="cell-text">{{ record.department || '—' }}</span>
      </template>

      <template #phone="{ record }">
        <span class="cell-text is-mono">{{ record.phone || '—' }}</span>
      </template>

      <template #status="{ record }">
        <div class="status-cell">
          <template v-if="canEdit">
            <a-tooltip v-if="isSelfRecord(record as UserItem)" title="不能停用当前登录账号">
              <span class="status-cell__wrap">
                <a-switch
                  :checked="record.status === 1"
                  disabled
                  checked-children="启用"
                  un-checked-children="停用"
                />
              </span>
            </a-tooltip>
            <a-switch
              v-else
              :checked="record.status === 1"
              :loading="statusLoadingId === record.id"
              checked-children="启用"
              un-checked-children="停用"
              @change="handleStatusChange(record as UserItem, $event)"
            />
          </template>
          <template v-else>
            <span
              class="status-pill"
              :class="record.status === 1 ? 'is-enabled' : 'is-disabled'"
            >
              <span class="status-pill__dot" aria-hidden="true" />
              {{ record.status === 1 ? '启用' : '停用' }}
            </span>
          </template>
        </div>
      </template>

      <template #createdAt="{ record }">
        <span class="cell-text is-muted">{{ formatDateTime(record.createdAt) }}</span>
      </template>

      <template #action="{ record }">
        <div class="row-actions">
          <template v-if="canView">
            <a-tooltip
              v-if="!canOpenDetail(record as UserItem)"
              title="未分配「用户详情」页面权限，请联系管理员配置"
            >
              <span>
                <a-button type="link" size="small" class="row-action" disabled>查看</a-button>
              </span>
            </a-tooltip>
            <a-button
              v-else
              type="link"
              size="small"
              class="row-action"
              @click="goDetail(record as UserItem)"
            >
              查看
            </a-button>
          </template>

          <a-button
            v-if="canEdit"
            type="link"
            size="small"
            class="row-action"
            @click="openEdit(record as UserItem)"
          >
            编辑
          </a-button>

          <template v-if="canReset">
            <a-tooltip
              v-if="isSelfRecord(record as UserItem)"
              title="当前登录账号请前往个人中心修改密码"
            >
              <span>
                <a-button type="link" size="small" class="row-action" disabled>重置密码</a-button>
              </span>
            </a-tooltip>
            <a-popconfirm
              v-else
              :title="`确定将「${record.nickname}」的密码重置为初始密码 123456 吗？`"
              ok-text="确定重置"
              cancel-text="取消操作"
              @confirm="handleResetPassword(record as UserItem)"
            >
              <a-button
                type="link"
                size="small"
                class="row-action"
                :loading="resetLoadingId === record.id"
              >
                重置密码
              </a-button>
            </a-popconfirm>
          </template>

          <template v-if="canDelete">
            <a-tooltip v-if="isSelfRecord(record as UserItem)" title="不能删除当前登录账号">
              <span>
                <a-button type="link" size="small" danger class="row-action" disabled>
                  删除
                </a-button>
              </span>
            </a-tooltip>
            <a-popconfirm
              v-else
              :title="`确定删除用户「${record.nickname}」吗？删除后不可恢复。`"
              ok-text="确定删除"
              cancel-text="取消操作"
              @confirm="handleDelete(record as UserItem)"
            >
              <a-button
                type="link"
                size="small"
                danger
                class="row-action"
                :loading="deleteLoadingId === record.id"
              >
                删除
              </a-button>
            </a-popconfirm>
          </template>

          <span v-if="!hasAnyRowAction" class="row-actions__empty">—</span>
        </div>
      </template>
    </ProTable>

    <UserFormModal
      v-model:open="formOpen"
      :user="editingUser"
      :role-options="roleOptions"
      :role-options-loading="roleOptionsLoading"
      @success="handleFormSuccess"
    />
  </div>
</template>

<style scoped lang="less">
.user-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
}

.page-summary {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 6px 12px;
  color: var(--app-text-secondary, #667085);
  font-size: 13px;
  line-height: 20px;
  background: #fff;
  border: 1px solid var(--app-border-light, #eef1f5);
  border-radius: 999px;
  box-shadow: var(--app-shadow-card, 0 1px 2px rgba(16, 24, 40, 0.03));
  white-space: nowrap;
}

.page-summary strong {
  color: var(--app-text, #1f2937);
  font-weight: 600;
}

.page-summary__dot {
  width: 7px;
  height: 7px;
  background: #22c55e;
  border-radius: 50%;
  box-shadow: 0 0 0 3px rgba(34, 197, 94, 0.14);
}

.page-alert {
  border-radius: var(--app-radius-card, 14px);
}

.toolbar-clear {
  padding-inline: 4px;
  font-size: 12.5px;
}

.user-cell {
  display: flex;
  align-items: center;
  gap: 11px;
  min-width: 0;
}

.user-cell__meta {
  min-width: 0;
  line-height: 1.35;
}

.user-cell__name {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.user-cell__nickname {
  overflow: hidden;
  color: var(--app-text, #1f2937);
  font-size: 13.5px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.user-cell__account {
  margin-top: 2px;
  overflow: hidden;
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.self-badge {
  flex: 0 0 auto;
  padding: 1px 6px;
  color: var(--color-primary, #1677ff);
  font-size: 11px;
  font-weight: 600;
  line-height: 16px;
  background: color-mix(in srgb, var(--color-primary, #1677ff) 10%, #fff);
  border: 1px solid color-mix(in srgb, var(--color-primary, #1677ff) 24%, #fff);
  border-radius: 999px;
}

.role-pill {
  display: inline-flex;
  align-items: center;
  max-width: 100%;
  padding: 2px 9px;
  overflow: hidden;
  color: var(--color-primary, #1677ff);
  font-size: 12px;
  font-weight: 500;
  line-height: 20px;
  text-overflow: ellipsis;
  white-space: nowrap;
  background: color-mix(in srgb, var(--color-primary, #1677ff) 8%, #fff);
  border: 1px solid color-mix(in srgb, var(--color-primary, #1677ff) 18%, #fff);
  border-radius: 999px;
}

.cell-text {
  display: inline-block;
  max-width: 100%;
  overflow: hidden;
  color: var(--app-text, #1f2937);
  font-size: 13px;
  text-overflow: ellipsis;
  white-space: nowrap;
  vertical-align: bottom;
}

.cell-text.is-mono {
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.01em;
}

.cell-text.is-muted {
  color: var(--app-text-secondary, #667085);
  font-variant-numeric: tabular-nums;
}

.status-cell {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 32px;
}

.status-cell__wrap {
  display: inline-flex;
}

.status-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 10px;
  font-size: 12px;
  font-weight: 500;
  line-height: 20px;
  border-radius: 999px;
  white-space: nowrap;
}

.status-pill__dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
}

.status-pill.is-enabled {
  color: #15803d;
  background: #ecfdf3;
}

.status-pill.is-enabled .status-pill__dot {
  background: #22c55e;
  box-shadow: 0 0 0 2px rgba(34, 197, 94, 0.16);
}

.status-pill.is-disabled {
  color: #b42318;
  background: #fef3f2;
}

.status-pill.is-disabled .status-pill__dot {
  background: #f04438;
  box-shadow: 0 0 0 2px rgba(240, 68, 56, 0.14);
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

@media (max-width: 767px) {
  .page-summary {
    display: none;
  }
}
</style>
