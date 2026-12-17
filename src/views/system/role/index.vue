<script setup lang="ts">
import { computed, ref } from 'vue'
import { message } from 'ant-design-vue'
import {
  PlusOutlined,
  SafetyCertificateOutlined,
  TeamOutlined,
} from '@ant-design/icons-vue'
import PageHeader from '@/components/PageHeader/index.vue'
import SearchForm from '@/components/SearchForm/index.vue'
import ProTable from '@/components/ProTable/index.vue'
import type { ProTableColumn } from '@/components/ProTable/types'
import type { SearchField } from '@/components/SearchForm/types'
import { useTable } from '@/composables/useTable'
import { useAuthStore } from '@/stores/auth'
import { deleteRoleApi, getRoleListApi } from '@/api/role'
import { formatDateTime } from '@/utils/format'
import type { PageResult, RoleItem, RoleQuery } from '@/types'
import RoleFormModal from './components/RoleFormModal.vue'
import PermissionDrawer from './components/PermissionDrawer.vue'

type RoleFilters = Omit<RoleQuery, 'pageNum' | 'pageSize'>

const authStore = useAuthStore()

const canAdd = computed(() => authStore.hasPermission('system:role:add'))
const canEdit = computed(() => authStore.hasPermission('system:role:edit'))
const canDelete = computed(() => authStore.hasPermission('system:role:delete'))
const canAssign = computed(() => authStore.hasPermission('system:role:assign'))
const hasAnyRowAction = computed(() =>
  authStore.hasPermission(['system:role:edit', 'system:role:delete', 'system:role:assign']),
)

const loadFailed = ref(false)

function buildRoleFilters(values: Record<string, any>): RoleFilters {
  const filters: RoleFilters = {}
  const keyword = typeof values.keyword === 'string' ? values.keyword.trim() : ''
  if (keyword) filters.keyword = keyword
  if (values.status !== undefined && values.status !== null && values.status !== '') {
    filters.status = Number(values.status) === 0 ? 0 : 1
  }
  return filters
}

async function fetchRoles(params: Record<string, any>): Promise<PageResult<RoleItem>> {
  try {
    const result = await getRoleListApi(params as RoleQuery)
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
  fetchData,
  refresh,
  handleSearch,
  handleReset,
  handlePageChange,
  handleSortChange,
} = useTable<RoleItem>({
  fetcher: fetchRoles,
  defaultQuery: {},
  defaultPageSize: 10,
  transform: (values) => buildRoleFilters(values),
})

const tableData = computed<RoleItem[]>(() => rawList.value)

const searchFields: SearchField[] = [
  {
    prop: 'keyword',
    label: '关键词',
    placeholder: '角色名称 / 编码 / 描述',
  },
  {
    prop: 'status',
    label: '状态',
    type: 'select',
    placeholder: '全部状态',
    options: [
      { label: '启用', value: 1 },
      { label: '停用', value: 0 },
    ],
  },
]

const columns: ProTableColumn<RoleItem>[] = [
  { title: '角色名称', key: 'name', dataIndex: 'name', width: 210, fixed: 'left', slot: 'name' },
  { title: '角色编码', key: 'code', dataIndex: 'code', width: 132, slot: 'code' },
  { title: '角色描述', key: 'description', dataIndex: 'description', width: 220, slot: 'description' },
  { title: '用户数', key: 'userCount', dataIndex: 'userCount', width: 92, align: 'center', slot: 'userCount' },
  { title: '状态', key: 'status', dataIndex: 'status', width: 92, align: 'center', slot: 'status' },
  { title: '创建时间', key: 'createdAt', dataIndex: 'createdAt', width: 150, slot: 'createdAt' },
]

const actionColumn = computed(() => (hasAnyRowAction.value ? { width: 200 } : (false as const)))

// ------------------------------ 行操作 ------------------------------
function isSelfRole(record: RoleItem): boolean {
  return Boolean(authStore.user && authStore.user.roleId === record.id)
}

function assignDisabledReason(record: RoleItem): string {
  return record.isSystem ? '系统内置角色默认拥有全部权限，无需配置权限' : ''
}

function deleteDisabledReason(record: RoleItem): string {
  if (record.isSystem) return '系统内置角色不可删除'
  if (record.userCount > 0) {
    return `该角色下仍有 ${record.userCount} 位用户，请先调整用户角色后再删除`
  }
  if (isSelfRole(record)) return '不能删除当前登录账号所属角色'
  return ''
}

const formOpen = ref(false)
const editingRole = ref<RoleItem | null>(null)

function openCreate(): void {
  if (!canAdd.value) return
  editingRole.value = null
  formOpen.value = true
}

function openEdit(record: RoleItem): void {
  if (!canEdit.value) return
  editingRole.value = record
  formOpen.value = true
}

async function handleFormSuccess(mode: 'create' | 'edit'): Promise<void> {
  if (mode === 'create') {
    // 角色列表按 id 升序，新建的角色位于最后一页
    const nextTotal = pagination.total + 1
    pagination.current = Math.max(1, Math.ceil(nextTotal / pagination.pageSize))
    await fetchData()
  } else {
    await refresh()
  }
}

const deleteLoadingId = ref<number | null>(null)

async function handleDelete(record: RoleItem): Promise<void> {
  if (deleteDisabledReason(record) || deleteLoadingId.value !== null) return
  deleteLoadingId.value = record.id
  try {
    await deleteRoleApi(record.id)
    message.success(`角色「${record.name}」已删除`)
    await refresh()
  } catch (error) {
    // 错误提示由 http 拦截器统一处理
    console.warn('[role] 删除角色失败：', error)
  } finally {
    deleteLoadingId.value = null
  }
}

// ------------------------------ 分配权限 ------------------------------
const permissionOpen = ref(false)
const permissionRole = ref<RoleItem | null>(null)

function openPermissions(record: RoleItem): void {
  if (!canAssign.value) return
  if (record.isSystem) {
    message.info('系统内置角色默认拥有全部权限，无需配置')
    return
  }
  permissionRole.value = record
  permissionOpen.value = true
}

function handlePermissionSaved(): void {
  void refresh()
}

async function retryLoad(): Promise<void> {
  loadFailed.value = false
  await refresh()
}
</script>

<template>
  <div class="role-page">
    <PageHeader
      eyebrow="系统管理"
      title="角色管理"
      description="维护后台角色及其菜单、页面与按钮权限；系统内置角色默认拥有全部权限，不可删除、停用或修改权限配置。"
    >
      <template #extra>
        <div class="page-summary">
          <span class="page-summary__dot" aria-hidden="true"></span>
          共 <strong>{{ pagination.total }}</strong> 个角色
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
      message="角色列表加载失败，请检查网络后重试"
    >
      <template #action>
        <a-button size="small" type="link" @click="retryLoad">重新加载</a-button>
      </template>
    </a-alert>

    <ProTable
      :columns="columns"
      :data-source="tableData"
      :loading="loading"
      :pagination="pagination"
      :action-column="actionColumn"
      column-setting-key="system-role"
      row-key="id"
      @page-change="handlePageChange"
      @refresh="refresh"
      @sort-change="handleSortChange"
    >
      <template #toolbar>
        <a-button v-if="canAdd" type="primary" @click="openCreate">
          <template #icon><PlusOutlined /></template>
          新增角色
        </a-button>
        <span class="toolbar-note">
          <SafetyCertificateOutlined />
          系统内置角色不可删除或配置权限
        </span>
      </template>

      <template #name="{ record }">
        <div class="role-name">
          <span class="role-name__text">{{ record.name }}</span>
          <a-tag v-if="record.isSystem" class="role-tag role-tag--system" :bordered="false">
            <SafetyCertificateOutlined />
            系统内置
          </a-tag>
          <a-tag
            v-if="isSelfRole(record as RoleItem)"
            class="role-tag role-tag--self"
            :bordered="false"
          >
            当前角色
          </a-tag>
        </div>
      </template>

      <template #code="{ record }">
        <code class="role-code">{{ record.code }}</code>
      </template>

      <template #description="{ record }">
        <span class="role-desc" :title="record.description || undefined">
          {{ record.description || '—' }}
        </span>
      </template>

      <template #userCount="{ record }">
        <span class="user-count" :class="{ 'is-zero': record.userCount === 0 }">
          <TeamOutlined />
          {{ record.userCount }}
        </span>
      </template>

      <template #status="{ record }">
        <span
          class="status-pill"
          :class="record.status === 1 ? 'is-enabled' : 'is-disabled'"
        >
          <span class="status-pill__dot" aria-hidden="true" />
          {{ record.status === 1 ? '启用' : '停用' }}
        </span>
      </template>

      <template #createdAt="{ record }">
        <span class="cell-text is-muted">{{ formatDateTime(record.createdAt) }}</span>
      </template>

      <template #action="{ record }">
        <div class="row-actions">
          <a-button
            v-if="canEdit"
            type="link"
            size="small"
            class="row-action"
            @click="openEdit(record as RoleItem)"
          >
            编辑
          </a-button>

          <template v-if="canAssign">
            <a-tooltip
              v-if="record.isSystem"
              :title="assignDisabledReason(record as RoleItem)"
            >
              <span>
                <a-button type="link" size="small" class="row-action" disabled>
                  分配权限
                </a-button>
              </span>
            </a-tooltip>
            <a-button
              v-else
              type="link"
              size="small"
              class="row-action"
              @click="openPermissions(record as RoleItem)"
            >
              分配权限
            </a-button>
          </template>

          <template v-if="canDelete">
            <a-tooltip
              v-if="deleteDisabledReason(record as RoleItem)"
              :title="deleteDisabledReason(record as RoleItem)"
            >
              <span>
                <a-button type="link" size="small" danger class="row-action" disabled>
                  删除
                </a-button>
              </span>
            </a-tooltip>
            <a-popconfirm
              v-else
              :title="`确定删除角色「${record.name}」吗？删除后不可恢复。`"
              ok-text="确定删除"
              cancel-text="取消操作"
              @confirm="handleDelete(record as RoleItem)"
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

    <RoleFormModal
      v-model:open="formOpen"
      :role="editingRole"
      @success="handleFormSuccess"
    />

    <PermissionDrawer
      v-model:open="permissionOpen"
      :role="permissionRole"
      @saved="handlePermissionSaved"
    />
  </div>
</template>

<style scoped lang="less">
.role-page {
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

.toolbar-note {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding-left: 4px;
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 12.5px;
  line-height: 1.5;
}

.toolbar-note :deep(.anticon) {
  font-size: 12px;
}

.role-name {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 6px;
  min-width: 0;
}

.role-name__text {
  color: var(--app-text, #1f2937);
  font-size: 13.5px;
  font-weight: 600;
  line-height: 1.5;
}

.role-tag {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  margin-inline-end: 0;
  padding: 0 6px;
  font-size: 11px;
  font-weight: 500;
  line-height: 18px;
  border-radius: 5px;
}

.role-tag :deep(.anticon) {
  font-size: 10px;
}

.role-tag--system {
  color: #b54708;
  background: #fffaeb;
}

.role-tag--self {
  color: var(--color-primary, #1677ff);
  background: color-mix(in srgb, var(--color-primary, #1677ff) 9%, #fff);
}

.role-code {
  display: inline-block;
  max-width: 100%;
  padding: 1px 7px;
  overflow: hidden;
  color: var(--app-text-secondary, #667085);
  font-family: 'SFMono-Regular', Menlo, Consolas, monospace;
  font-size: 12px;
  line-height: 20px;
  text-overflow: ellipsis;
  white-space: nowrap;
  background: #f8fafc;
  border: 1px solid var(--app-border-light, #eef1f5);
  border-radius: 6px;
  vertical-align: bottom;
}

.role-desc {
  display: block;
  max-width: 100%;
  overflow: hidden;
  color: var(--app-text-secondary, #667085);
  font-size: 13px;
  line-height: 1.6;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.user-count {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--app-text, #1f2937);
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  line-height: 1.6;
}

.user-count :deep(.anticon) {
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 12px;
}

.user-count.is-zero {
  color: var(--app-text-tertiary, #98a2b3);
}

.cell-text {
  display: inline-block;
  max-width: 100%;
  overflow: hidden;
  font-size: 13px;
  text-overflow: ellipsis;
  white-space: nowrap;
  vertical-align: bottom;
}

.cell-text.is-muted {
  color: var(--app-text-secondary, #667085);
  font-variant-numeric: tabular-nums;
}

.status-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 10px;
  font-size: 12px;
  font-weight: 500;
  line-height: 20px;
  white-space: nowrap;
  border-radius: 999px;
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

  .toolbar-note {
    flex-basis: 100%;
    padding-left: 2px;
  }
}
</style>
