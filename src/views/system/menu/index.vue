<script setup lang="ts">
import { computed, nextTick, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import {
  EyeInvisibleOutlined,
  FilterOutlined,
  NodeCollapseOutlined,
  NodeExpandOutlined,
  PlusOutlined,
  ReloadOutlined,
} from '@ant-design/icons-vue'
import PageHeader from '@/components/PageHeader/index.vue'
import SearchForm from '@/components/SearchForm/index.vue'
import ProTable from '@/components/ProTable/index.vue'
import type { ProTableColumn } from '@/components/ProTable/types'
import type { SearchField } from '@/components/SearchForm/types'
import { deleteMenuApi, getMenuTreeApi } from '@/api/menu'
import { usePermission } from '@/composables/usePermission'
import { usePermissionStore } from '@/stores/permission'
import type { MenuItem, MenuType } from '@/types'
import {
  collectTreeKeys,
  filterTree,
  findAncestorIds,
  findTreeNode,
  flattenTree,
} from '@/utils/tree'
import MenuFormModal from './components/MenuFormModal.vue'
import {
  MENU_STATUS_OPTIONS,
  MENU_TYPE_META,
  MENU_TYPE_OPTIONS,
  getTypeLabel,
  resolveMenuIcon,
} from './meta'

type ModalMode = 'create' | 'edit'

/** ProTable 自定义列插槽的 record 在类型上为 Record<string, any>，统一收窄后再走强类型逻辑 */
type MenuRecordLike = MenuItem | Record<string, any>

const router = useRouter()
const permissionStore = usePermissionStore()
const { hasPermission } = usePermission()

const canAdd = computed(() => hasPermission('system:menu:add'))
const canEdit = computed(() => hasPermission('system:menu:edit'))
const canDelete = computed(() => hasPermission('system:menu:delete'))

/* ------------------------------ 数据加载 ------------------------------ */

const rawTree = ref<MenuItem[]>([])
const loading = ref(false)
const hasLoaded = ref(false)
let loadSerial = 0

/* ------------------------------ 查询与筛选 ------------------------------ */

interface MenuSearchModel {
  keyword?: string
  status?: 0 | 1
}

const searchModel = ref<MenuSearchModel>({ keyword: '', status: undefined })
const searchFormRef = ref<{ reset: () => void } | null>(null)
const appliedQuery = reactive<{ keyword: string; status: 0 | 1 | undefined }>({
  keyword: '',
  status: undefined,
})

const searchFields: SearchField[] = [
  {
    prop: 'keyword',
    label: '菜单名称',
    placeholder: '请输入菜单名称关键词',
    allowClear: true,
  },
  {
    prop: 'status',
    label: '状态',
    type: 'select',
    options: MENU_STATUS_OPTIONS,
    placeholder: '全部状态',
    allowClear: true,
  },
]

function normalizeStatus(value: unknown): 0 | 1 | undefined {
  if (value === 0 || value === '0') return 0
  if (value === 1 || value === '1') return 1
  return undefined
}

const isFiltering = computed(
  () => Boolean(appliedQuery.keyword.trim()) || appliedQuery.status !== undefined,
)

/** 按状态裁剪：保留命中节点及其祖先路径；命中祖先时也只保留符合状态的后代 */
function pruneByStatus(nodes: MenuItem[], status: 0 | 1): MenuItem[] {
  const result: MenuItem[] = []
  nodes.forEach((node) => {
    const children = node.children?.length ? pruneByStatus(node.children, status) : []
    if (node.status === status || children.length) {
      const { children: _originalChildren, ...rest } = node
      result.push(children.length ? { ...rest, children } : rest)
    }
  })
  return result
}

const statusScopedTree = computed<MenuItem[]>(() => {
  if (appliedQuery.status === undefined) return rawTree.value
  return pruneByStatus(rawTree.value, appliedQuery.status)
})

const filteredTree = computed<MenuItem[]>(() => {
  const keyword = appliedQuery.keyword.trim().toLowerCase()
  if (!keyword) return statusScopedTree.value
  return filterTree(statusScopedTree.value, (node) =>
    node.title.toLowerCase().includes(keyword),
  )
})

const totalNodeCount = computed(() => flattenTree(rawTree.value).length)
const shownNodeCount = computed(() => flattenTree(filteredTree.value).length)

const filterDescription = computed(() => {
  const parts: string[] = []
  const keyword = appliedQuery.keyword.trim()
  if (keyword) parts.push(`名称包含「${keyword}」`)
  if (appliedQuery.status !== undefined) {
    parts.push(`状态为「${appliedQuery.status === 1 ? '启用' : '停用'}」`)
  }
  return parts.join('，')
})

const summaryItems = computed(() => {
  const flat = flattenTree(rawTree.value)
  return MENU_TYPE_OPTIONS.map((item) => ({
    type: item.value,
    label: item.label,
    count: flat.filter((node) => node.type === item.value).length,
  }))
})

/* ------------------------------ 展开 / 收起 ------------------------------ */

const expandedKeys = ref<Array<string | number>>([])
let expansionSnapshot: Array<string | number> | null = null

const allDisplayedKeys = computed(() => collectTreeKeys(filteredTree.value, (node) => node.id))

const allExpanded = computed(
  () =>
    allDisplayedKeys.value.length > 0 &&
    allDisplayedKeys.value.every((key) => expandedKeys.value.includes(key)),
)

function syncExpansionForFilter(): void {
  if (isFiltering.value) {
    if (!expansionSnapshot) expansionSnapshot = [...expandedKeys.value]
    expandedKeys.value = [...allDisplayedKeys.value]
  } else if (expansionSnapshot) {
    const snapshot = new Set(expansionSnapshot)
    expansionSnapshot = null
    expandedKeys.value = collectTreeKeys(rawTree.value, (node) => node.id).filter((key) =>
      snapshot.has(key),
    )
  }
}

function expandAncestors(focusId: number): void {
  const next = new Set(expandedKeys.value)
  findAncestorIds(rawTree.value, focusId).forEach((id) => next.add(id))
  next.add(focusId)
  expandedKeys.value = Array.from(next)
}

function syncExpandedAfterLoad(focusId?: number): void {
  if (!hasLoaded.value) {
    hasLoaded.value = true
    expandedKeys.value = collectTreeKeys(filteredTree.value, (node) => node.id)
    return
  }
  if (isFiltering.value) {
    expandedKeys.value = [...allDisplayedKeys.value]
    return
  }
  const previous = new Set(expandedKeys.value)
  const next: Array<string | number> = collectTreeKeys(rawTree.value, (node) => node.id).filter(
    (key) => previous.has(key),
  )
  expandedKeys.value = next
  if (focusId !== undefined) expandAncestors(focusId)
}

function toggleExpandAll(): void {
  if (!allDisplayedKeys.value.length) return
  expandedKeys.value = allExpanded.value ? [] : [...allDisplayedKeys.value]
}

/* ------------------------------ 加载 / 刷新 ------------------------------ */

async function loadTree(focusId?: number): Promise<void> {
  const serial = ++loadSerial
  loading.value = true
  try {
    const tree = await getMenuTreeApi()
    if (serial !== loadSerial) return
    rawTree.value = tree
    syncExpandedAfterLoad(focusId)
  } catch (error) {
    if (serial === loadSerial) console.warn('[menu] 加载菜单树失败：', error)
  } finally {
    if (serial === loadSerial) loading.value = false
  }
}

async function handleRefresh(): Promise<void> {
  if (loading.value) return
  await loadTree()
}

function matchesAppliedQuery(node: MenuItem): boolean {
  const keyword = appliedQuery.keyword.trim().toLowerCase()
  if (keyword && !node.title.toLowerCase().includes(keyword)) return false
  if (appliedQuery.status !== undefined && node.status !== appliedQuery.status) return false
  return true
}

function handleSearch(values: Record<string, any>): void {
  appliedQuery.keyword = String(values.keyword ?? '').trim()
  appliedQuery.status = normalizeStatus(values.status)
  syncExpansionForFilter()
}

function handleReset(): void {
  appliedQuery.keyword = ''
  appliedQuery.status = undefined
  syncExpansionForFilter()
}

function clearFilters(): void {
  if (searchFormRef.value && typeof searchFormRef.value.reset === 'function') {
    searchFormRef.value.reset()
    return
  }
  searchModel.value = { keyword: '', status: undefined }
  appliedQuery.keyword = ''
  appliedQuery.status = undefined
  syncExpansionForFilter()
}

/* ------------------------------ 路由与权限同步 ------------------------------ */

async function ensureCurrentRouteAlive(): Promise<void> {
  await nextTick()
  const current = router.currentRoute.value
  if (!current || current.path === '/login' || current.path === '/404') return
  const resolved = router.resolve(current.fullPath)
  if (resolved.name !== 'NotFound') return
  const fallback = permissionStore.firstAccessiblePath || '/404'
  await router.replace(fallback)
}

async function refreshAccessAndRoute(): Promise<void> {
  try {
    await permissionStore.refreshAccess()
  } catch (error) {
    console.warn('[menu] 刷新菜单权限与动态路由失败：', error)
    return
  }
  await ensureCurrentRouteAlive()
}

/* ------------------------------ 新增 / 编辑弹窗 ------------------------------ */

const modal = reactive<{
  open: boolean
  mode: ModalMode
  record: MenuItem | null
  parentId: number
  type: MenuType
}>({
  open: false,
  mode: 'create',
  record: null,
  parentId: 0,
  type: 'menu',
})

function openCreateRoot(): void {
  modal.mode = 'create'
  modal.record = null
  modal.parentId = 0
  modal.type = 'menu'
  modal.open = true
}

function openCreateChild(record: MenuRecordLike): void {
  const node = record as MenuItem
  if (node.type === 'button') return
  modal.mode = 'create'
  modal.record = null
  modal.parentId = node.id
  // 目录下默认新增页面，菜单下默认新增按钮（也可在弹窗中切换为其他类型）
  modal.type = node.type === 'menu' ? 'button' : 'menu'
  modal.open = true
}

function openEdit(record: MenuRecordLike): void {
  const node = record as MenuItem
  modal.mode = 'edit'
  modal.record = node
  modal.parentId = node.parentId ?? 0
  modal.type = node.type
  modal.open = true
}

async function handleSaved(result: { mode: ModalMode; menu: MenuItem }): Promise<void> {
  modal.open = false
  message.success(
    result.mode === 'create'
      ? `菜单「${result.menu.title}」创建成功`
      : `菜单「${result.menu.title}」保存成功`,
  )
  // 当前筛选条件下看不到新节点时，自动清除筛选，避免“保存成功却找不到”
  if (isFiltering.value && !matchesAppliedQuery(result.menu)) clearFilters()
  await loadTree(result.menu.id)
  await refreshAccessAndRoute()
}

/* ------------------------------ 删除 ------------------------------ */

const deletingId = ref<number | null>(null)

function hasChildren(record: MenuRecordLike): boolean {
  const node = record as MenuItem
  const raw = findTreeNode(rawTree.value, (item) => item.id === node.id)
  return Boolean(raw?.children?.length ?? node.children?.length)
}

async function handleDelete(record: MenuRecordLike): Promise<void> {
  const node = record as MenuItem
  if (deletingId.value !== null) return
  if (hasChildren(node)) {
    message.warning('存在子节点，请先删除子节点')
    return
  }
  deletingId.value = node.id
  try {
    await deleteMenuApi(node.id)
    message.success(`菜单「${node.title}」已删除`)
    expandedKeys.value = expandedKeys.value.filter((key) => key !== node.id)
    await loadTree()
    await refreshAccessAndRoute()
  } catch (error) {
    // 错误提示由 http 拦截器统一处理；重新加载一次，避免树结构与服务端不一致
    console.warn('[menu] 删除菜单失败：', error)
    await loadTree()
  } finally {
    deletingId.value = null
  }
}

/* ------------------------------ 表格列与展示 ------------------------------ */

const columns: ProTableColumn<MenuItem>[] = [
  { title: '菜单名称', dataIndex: 'title', key: 'title', slot: 'title', width: 240 },
  { title: '类型', dataIndex: 'type', key: 'type', slot: 'type', width: 84, align: 'center' },
  { title: '路由地址 / 组件', key: 'route', slot: 'route', width: 240 },
  {
    title: '权限标识',
    dataIndex: 'permission',
    key: 'permission',
    slot: 'permission',
    width: 186,
  },
  { title: '排序', dataIndex: 'sort', key: 'sort', slot: 'sort', width: 68, align: 'center' },
  { title: '状态', dataIndex: 'status', key: 'status', slot: 'status', width: 84, align: 'center' },
]

const appliedKeyword = computed(() => appliedQuery.keyword.trim().toLowerCase())

interface TitlePart {
  text: string
  match: boolean
}

/** 搜索命中时高亮菜单名称中的关键词片段 */
function titleParts(title: string): TitlePart[] {
  const text = title ?? ''
  const keyword = appliedKeyword.value
  if (!keyword) return [{ text, match: false }]
  const parts: TitlePart[] = []
  const lower = text.toLowerCase()
  let cursor = 0
  while (cursor < text.length) {
    const hit = lower.indexOf(keyword, cursor)
    if (hit < 0) {
      parts.push({ text: text.slice(cursor), match: false })
      break
    }
    if (hit > cursor) parts.push({ text: text.slice(cursor, hit), match: false })
    parts.push({ text: text.slice(hit, hit + keyword.length), match: true })
    cursor = hit + keyword.length
  }
  return parts.length ? parts : [{ text, match: false }]
}

function hiddenTooltip(record: MenuRecordLike): string {
  const node = record as MenuItem
  return node.activeMenu
    ? `已在侧边栏隐藏，访问时高亮菜单：${node.activeMenu}`
    : '已在侧边栏隐藏，仍可通过路由访问'
}

function rowHasActions(record: MenuRecordLike): boolean {
  const node = record as MenuItem
  return canEdit.value || canDelete.value || (canAdd.value && node.type !== 'button')
}

onMounted(() => {
  void loadTree()
})
</script>

<template>
  <div class="page menu-page">
    <PageHeader
      eyebrow="系统管理"
      title="菜单管理"
      description="维护后台的目录、页面与按钮权限节点，保存后侧边栏导航与动态路由即时生效。"
    >
      <template #extra>
        <div class="menu-overview" aria-label="菜单节点概览">
          <div v-for="item in summaryItems" :key="item.type" class="menu-overview__item">
            <span class="menu-overview__icon" :class="`menu-overview__icon--${item.type}`">
              <component :is="MENU_TYPE_META[item.type].icon" />
            </span>
            <span class="menu-overview__meta">
              <span class="menu-overview__value">{{ item.count }}</span>
              <span class="menu-overview__label">{{ item.label }}</span>
            </span>
          </div>
        </div>
      </template>
    </PageHeader>

    <SearchForm
      ref="searchFormRef"
      v-model="searchModel"
      :fields="searchFields"
      :loading="loading"
      :collapsed="true"
      :visible-count="1"
      @search="handleSearch"
      @reset="handleReset"
    />

    <div v-if="isFiltering" class="menu-filter-tip" role="status">
      <span class="menu-filter-tip__text">
        <FilterOutlined />
        筛选条件：{{ filterDescription }} · 展示 {{ shownNodeCount }} 个节点
        <span class="menu-filter-tip__sub">（已保留命中节点的祖先路径）</span>
      </span>
      <a-button type="link" size="small" class="menu-filter-tip__clear" @click="clearFilters">
        清除筛选
      </a-button>
    </div>

    <ProTable
      class="menu-table"
      :columns="columns"
      :data-source="filteredTree"
      :loading="loading"
      row-key="id"
      :pagination="false"
      :action-column="{ width: 236, fixed: 'right' }"
      :show-refresh="false"
      :expanded-row-keys="expandedKeys"
      column-setting-key="system:menu:tree"
      @update:expanded-row-keys="expandedKeys = $event"
      @refresh="handleRefresh"
    >
      <template #toolbar>
        <a-button v-permission="'system:menu:add'" type="primary" @click="openCreateRoot">
          <template #icon><PlusOutlined /></template>
          新增菜单
        </a-button>
        <a-button :disabled="!allDisplayedKeys.length" @click="toggleExpandAll">
          <template #icon>
            <component :is="allExpanded ? NodeCollapseOutlined : NodeExpandOutlined" />
          </template>
          {{ allExpanded ? '全部收起' : '全部展开' }}
        </a-button>
        <a-button :loading="loading" @click="handleRefresh">
          <template #icon><ReloadOutlined /></template>
          刷新
        </a-button>
        <span class="menu-toolbar__count">
          {{ isFiltering ? `${shownNodeCount} / ${totalNodeCount}` : totalNodeCount }} 个节点
        </span>
      </template>

      <template #title="{ record }">
        <div class="menu-name" :class="`menu-name--${record.type}`">
          <span class="menu-name__icon" :class="`menu-name__icon--${record.type}`">
            <component :is="resolveMenuIcon(record.icon, record.type)" />
          </span>
          <span class="menu-name__text" :title="record.title">
            <template v-for="(part, index) in titleParts(record.title)" :key="index">
              <span v-if="part.match" class="menu-name__hit">{{ part.text }}</span>
              <template v-else>{{ part.text }}</template>
            </template>
          </span>
          <a-tooltip v-if="record.hidden" :title="hiddenTooltip(record)" placement="top">
            <span class="menu-hidden-flag"><EyeInvisibleOutlined /> 隐藏</span>
          </a-tooltip>
        </div>
      </template>

      <template #type="{ record }">
        <a-tag
          :bordered="false"
          class="menu-type-tag"
          :class="`menu-type-tag--${record.type}`"
        >
          <span class="menu-type-tag__dot"></span>{{ getTypeLabel(record.type) }}
        </a-tag>
      </template>

      <template #route="{ record }">
        <div v-if="record.type === 'button'" class="menu-route__empty">—</div>
        <div v-else class="menu-route">
          <span class="menu-route__path mono" :title="record.path">{{ record.path || '—' }}</span>
          <span v-if="record.type === 'menu'" class="menu-route__component">
            <span class="menu-route__tag">组件</span>
            <span class="menu-route__component-name mono" :title="record.component">
              {{ record.component || '未配置组件' }}
            </span>
          </span>
        </div>
      </template>

      <template #permission="{ record }">
        <code
          v-if="record.permission"
          class="menu-permission mono"
          :class="{ 'menu-permission--button': record.type === 'button' }"
          :title="record.permission"
        >
          {{ record.permission }}
        </code>
        <span v-else class="menu-empty">—</span>
      </template>

      <template #sort="{ record }">
        <span class="menu-sort mono">{{ record.sort }}</span>
      </template>

      <template #status="{ record }">
        <a-tag
          :bordered="false"
          class="menu-status-tag"
          :class="record.status === 1 ? 'is-enabled' : 'is-disabled'"
        >
          <span class="menu-status-tag__dot"></span>{{ record.status === 1 ? '启用' : '停用' }}
        </a-tag>
      </template>

      <template #action="{ record }">
        <a-button
          v-if="canAdd && record.type !== 'button'"
          type="link"
          size="small"
          class="menu-action"
          @click="openCreateChild(record)"
        >
          <template #icon><PlusOutlined /></template>
          新增子项
        </a-button>
        <a-button v-if="canEdit" type="link" size="small" class="menu-action" @click="openEdit(record)">
          编辑
        </a-button>
        <template v-if="canDelete">
          <a-tooltip v-if="hasChildren(record)" title="存在子节点，请先删除子节点" placement="top">
            <span class="menu-action-disabled">
              <a-button type="link" size="small" danger disabled class="menu-action">
                删除
              </a-button>
            </span>
          </a-tooltip>
          <a-popconfirm
            v-else
            :title="`确定删除「${record.title}」吗？`"
            description="删除后不可恢复，关联的角色权限将同步移除"
            ok-text="删除"
            cancel-text="取消"
            :ok-button-props="{ danger: true }"
            placement="topRight"
            @confirm="handleDelete(record)"
          >
            <a-button
              type="link"
              size="small"
              danger
              class="menu-action"
              :loading="deletingId === record.id"
            >
              删除
            </a-button>
          </a-popconfirm>
        </template>
        <span v-if="!rowHasActions(record)" class="menu-action-empty">—</span>
      </template>
    </ProTable>

    <MenuFormModal
      v-model:open="modal.open"
      :mode="modal.mode"
      :record="modal.record"
      :tree="rawTree"
      :default-parent-id="modal.parentId"
      :default-type="modal.type"
      @saved="handleSaved"
    />
  </div>
</template>

<style scoped lang="less">
.menu-page {
  position: relative;
}

/* ------------------------------ 顶部节点概览 ------------------------------ */

.menu-overview {
  display: flex;
  align-items: center;
  padding: 5px;
  background: var(--app-surface, #fff);
  border: 1px solid var(--app-border-light, #eef1f5);
  border-radius: 12px;
  box-shadow: var(
    --app-shadow-card,
    0 1px 2px rgba(16, 24, 40, 0.03),
    0 6px 20px rgba(15, 23, 42, 0.035)
  );
}

.menu-overview__item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 12px;
}

.menu-overview__item + .menu-overview__item::before {
  position: absolute;
  top: 50%;
  left: 0;
  width: 1px;
  height: 20px;
  background: var(--app-border-light, #eef1f5);
  content: '';
  transform: translateY(-50%);
}

.menu-overview__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  font-size: 14px;
  border-radius: 8px;
}

.menu-overview__icon--directory {
  color: #2563eb;
  background: #eff6ff;
}

.menu-overview__icon--menu {
  color: #0f9d76;
  background: #ecfdf5;
}

.menu-overview__icon--button {
  color: #d97706;
  background: #fffbeb;
}

.menu-overview__meta {
  display: flex;
  flex-direction: column;
  line-height: 1.15;
}

.menu-overview__value {
  color: var(--app-text-strong, #101828);
  font-size: 15px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.01em;
}

.menu-overview__label {
  margin-top: 2px;
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 11px;
}

/* ------------------------------ 筛选提示条 ------------------------------ */

.menu-filter-tip {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px 14px;
  padding: 9px 14px;
  color: var(--app-text-secondary, #667085);
  font-size: 12.5px;
  line-height: 1.5;
  background: rgba(var(--primary-rgb, 22, 119, 255), 0.05);
  border: 1px solid rgba(var(--primary-rgb, 22, 119, 255), 0.14);
  border-radius: 12px;
}

.menu-filter-tip__text {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 2px 6px;
  min-width: 0;
}

.menu-filter-tip__text > :deep(.anticon) {
  flex: 0 0 auto;
  color: var(--color-primary, #1677ff);
  font-size: 13px;
}

.menu-filter-tip__sub {
  color: var(--app-text-tertiary, #98a2b3);
}

.menu-filter-tip__clear {
  height: 24px;
  padding: 0 4px;
  font-size: 12.5px;
  font-weight: 500;
  border-radius: 6px;
}

/* ------------------------------ 工具栏 ------------------------------ */

.menu-toolbar__count {
  margin-left: 2px;
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 12.5px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

/* ------------------------------ 树表单元格 ------------------------------ */

.menu-name {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.menu-name__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  width: 28px;
  height: 28px;
  font-size: 14px;
  border-radius: 8px;
}

.menu-name__icon--directory {
  color: #2563eb;
  background: #eff6ff;
}

.menu-name__icon--menu {
  color: #0f9d76;
  background: #ecfdf5;
}

.menu-name__icon--button {
  width: 24px;
  height: 24px;
  margin: 0 2px;
  color: #b45309;
  font-size: 12px;
  background: #fff7ed;
  border-radius: 7px;
}

.menu-name__text {
  flex: 0 1 auto;
  min-width: 0;
  overflow: hidden;
  color: var(--app-text-strong, #101828);
  font-size: 13.5px;
  font-weight: 600;
  letter-spacing: -0.005em;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.menu-name--button .menu-name__text {
  color: var(--app-text, #1f2937);
  font-size: 13px;
  font-weight: 500;
}

.menu-name__hit {
  padding: 0 1px;
  color: var(--color-primary, #1677ff);
  font-weight: 700;
  background: rgba(var(--primary-rgb, 22, 119, 255), 0.1);
  border-radius: 3px;
}

.menu-hidden-flag {
  display: inline-flex;
  align-items: center;
  flex: 0 0 auto;
  gap: 3px;
  height: 19px;
  margin-left: 1px;
  padding: 0 6px;
  color: #b45309;
  font-size: 11px;
  line-height: 19px;
  background: #fffbeb;
  border: 1px solid #fde68a;
  border-radius: 5px;
}

.menu-hidden-flag :deep(.anticon) {
  font-size: 10px;
}

.menu-type-tag.menu-type-tag {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 22px;
  margin-inline-end: 0;
  padding: 0 8px;
  font-size: 12px;
  font-weight: 500;
  line-height: 22px;
  border: 0;
  border-radius: 6px;
}

.menu-type-tag__dot,
.menu-status-tag__dot {
  display: inline-block;
  width: 5px;
  height: 5px;
  background: currentColor;
  border-radius: 50%;
}

.menu-type-tag.menu-type-tag--directory {
  color: #2563eb;
  background: #eff6ff;
}

.menu-type-tag.menu-type-tag--menu {
  color: #0f9d76;
  background: #ecfdf5;
}

.menu-type-tag.menu-type-tag--button {
  color: #d97706;
  background: #fffbeb;
}

.menu-route {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 2px;
  min-width: 0;
  min-height: 36px;
  line-height: 1.4;
}

.menu-route__path {
  overflow: hidden;
  color: var(--app-text, #1f2937);
  font-size: 12.5px;
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.menu-route__component {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 11.5px;
}

.menu-route__tag {
  display: inline-flex;
  align-items: center;
  flex: 0 0 auto;
  height: 16px;
  padding: 0 4px;
  color: var(--app-text-secondary, #667085);
  font-size: 10px;
  line-height: 16px;
  background: var(--app-bg, #f4f6fa);
  border-radius: 4px;
}

.menu-route__component-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.menu-route__empty,
.menu-empty {
  color: var(--app-text-tertiary, #98a2b3);
}

.menu-permission {
  display: inline-block;
  max-width: 100%;
  padding: 1px 7px;
  overflow: hidden;
  color: var(--app-text-secondary, #667085);
  font-size: 12px;
  line-height: 20px;
  text-overflow: ellipsis;
  white-space: nowrap;
  vertical-align: middle;
  background: var(--app-bg, #f4f6fa);
  border-radius: 6px;
}

.menu-permission--button {
  color: #b45309;
  background: #fffbeb;
}

.menu-sort {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 24px;
  color: var(--app-text-secondary, #667085);
  font-size: 12.5px;
  font-variant-numeric: tabular-nums;
}

.menu-status-tag.menu-status-tag {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 22px;
  margin-inline-end: 0;
  padding: 0 8px;
  font-size: 12px;
  font-weight: 500;
  line-height: 22px;
  border: 0;
  border-radius: 6px;
}

.menu-status-tag.menu-status-tag.is-enabled {
  color: #0f9d76;
  background: #ecfdf5;
}

.menu-status-tag.menu-status-tag.is-disabled {
  color: #667085;
  background: #f2f4f7;
}

/* ------------------------------ 行操作 ------------------------------ */

.menu-action.ant-btn {
  height: 26px;
  padding: 0 6px;
  font-size: 13px;
  border-radius: 6px;
}

.menu-action.ant-btn-link:not(:disabled):hover {
  background: rgba(var(--primary-rgb, 22, 119, 255), 0.07);
}

.menu-action.ant-btn-link.ant-btn-dangerous:not(:disabled):hover {
  background: rgba(239, 68, 68, 0.07);
}

.menu-action-disabled {
  display: inline-flex;
  cursor: not-allowed;
}

.menu-action-empty {
  padding-left: 6px;
  color: var(--app-text-tertiary, #98a2b3);
}

/* ------------------------------ 表格细节 ------------------------------ */

.menu-table :deep(.ant-table-thead > tr > th) {
  font-size: 12.5px;
  letter-spacing: 0.01em;
  white-space: nowrap;
}

.menu-table :deep(.ant-table-row-expand-icon) {
  border-radius: 5px;
}

.menu-table :deep(.ant-table-row-expand-icon:not(.ant-table-row-expand-icon-spaced):hover) {
  color: var(--color-primary, #1677ff);
  border-color: var(--color-primary, #1677ff);
}

.menu-table :deep(.ant-table-tbody > tr.ant-table-row:hover > td) {
  background: color-mix(in srgb, var(--color-primary, #1677ff) 4%, #fff);
}

.menu-table :deep(.ant-table-cell-fix-right-first::after) {
  box-shadow: -8px 0 12px -8px rgba(15, 23, 42, 0.09);
}

@media (max-width: 767px) {
  .menu-overview {
    width: 100%;
    justify-content: space-between;
  }

  .menu-overview__item {
    flex: 1;
    justify-content: center;
    padding: 4px 6px;
  }

  .menu-overview__label {
    font-size: 10.5px;
  }

  .menu-filter-tip {
    padding: 8px 12px;
  }

  .menu-toolbar__count {
    display: none;
  }
}
</style>
