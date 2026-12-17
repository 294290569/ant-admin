<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { message } from 'ant-design-vue'
import { InfoCircleOutlined } from '@ant-design/icons-vue'
import { getMenuTreeApi } from '@/api/menu'
import { updateRolePermissionsApi } from '@/api/role'
import { useAuthStore } from '@/stores/auth'
import { usePermissionStore } from '@/stores/permission'
import type { MenuItem, RoleItem } from '@/types'
import {
  createPermissionIndex,
  deriveExplicitSelection,
  resolvePermissionSelection,
  togglePermissionNode,
  type PermissionIndex,
} from '../permission-tree'

const props = withDefaults(
  defineProps<{
    open: boolean
    role?: RoleItem | null
  }>(),
  {
    role: null,
  },
)

const emit = defineEmits<{
  (e: 'update:open', open: boolean): void
  (e: 'saved'): void
}>()

const route = useRoute()
const authStore = useAuthStore()
const permissionStore = usePermissionStore()

const tree = ref<MenuItem[]>([])
const explicitIds = ref<Set<number>>(new Set())
const expandedKeys = ref<number[]>([])
const loading = ref(false)
const loadError = ref('')
const saving = ref(false)
const viewportWidth = ref(typeof window === 'undefined' ? 1280 : window.innerWidth)

const fieldNames = { key: 'id', title: 'title', children: 'children' }

const index = computed<PermissionIndex | null>(() =>
  tree.value.length ? createPermissionIndex(tree.value) : null,
)

const isSystem = computed(() => Boolean(props.role?.isSystem))
const isCurrentUserRole = computed(
  () => Boolean(props.role && authStore.user && props.role.id === authStore.user.roleId),
)

const selection = computed(() => {
  const currentIndex = index.value
  if (!currentIndex) {
    return {
      explicitIds: new Set<number>(),
      companionIds: new Set<number>(),
      effectiveIds: new Set<number>(),
      savedIds: [] as number[],
      checked: [] as number[],
      halfChecked: [] as number[],
      buttonCount: 0,
    }
  }
  return resolvePermissionSelection(currentIndex, explicitIds.value)
})

const checkedState = computed(() => ({
  checked: selection.value.checked,
  halfChecked: selection.value.halfChecked,
}))
const companionSet = computed(() => selection.value.companionIds)
const selectedCount = computed(() => selection.value.savedIds.length)
const selectedButtonCount = computed(() => selection.value.buttonCount)
const totalCount = computed(() => index.value?.allIds.length ?? 0)
const allSelected = computed(
  () => totalCount.value > 0 && selection.value.explicitIds.size === totalCount.value,
)

const readOnly = computed(() => isSystem.value || loading.value || saving.value)

const drawerWidth = computed(() => (viewportWidth.value < 640 ? '100%' : 600))
const drawerTitle = computed(() =>
  props.role ? `分配权限 · ${props.role.name}` : '分配权限',
)

const displayTree = computed<any[]>(() => {
  const currentIndex = index.value
  if (!currentIndex) return []
  const companions = companionSet.value
  const locked = isSystem.value || saving.value

  const mapNodes = (nodes: MenuItem[]): any[] =>
    nodes.map((node) => ({
      ...node,
      disableCheckbox: locked || companions.has(node.id),
      children: node.children?.length ? mapNodes(node.children) : undefined,
    }))
  return mapNodes(tree.value)
})

function nodeTypeLabel(type: MenuItem['type'] | string): string {
  if (type === 'directory') return '目录'
  if (type === 'menu') return '页面'
  return '按钮'
}

// ------------------------------ 初始化 ------------------------------
let loadSeq = 0

async function initialize(): Promise<void> {
  const role = props.role
  const seq = ++loadSeq
  tree.value = []
  explicitIds.value = new Set()
  expandedKeys.value = []
  loadError.value = ''
  if (!role) return
  loading.value = true
  try {
    const menuTree = await getMenuTreeApi()
    if (seq !== loadSeq) return
    tree.value = Array.isArray(menuTree) ? menuTree : []
    const currentIndex = createPermissionIndex(tree.value)
    explicitIds.value = role.isSystem
      ? new Set(currentIndex.allIds)
      : deriveExplicitSelection(currentIndex, role.menuIds || [])
    expandedKeys.value = [...currentIndex.folderIds]
  } catch (error) {
    if (seq !== loadSeq) return
    console.warn('[role] 加载菜单权限失败：', error)
    tree.value = []
    loadError.value = '菜单权限数据加载失败，请检查网络后重试。'
  } finally {
    if (seq === loadSeq) loading.value = false
  }
}

watch(
  () => props.open,
  (open) => {
    if (open) {
      void initialize()
    } else {
      loadSeq += 1
    }
  },
  { immediate: true },
)

// ------------------------------ 勾选 / 展开 ------------------------------
function toggleNode(nodeId: number, checked: boolean): void {
  const currentIndex = index.value
  if (!currentIndex || readOnly.value || loadError.value) return
  explicitIds.value = togglePermissionNode(
    currentIndex,
    explicitIds.value,
    nodeId,
    checked,
  )
}

function handleTreeCheck(_keys: unknown, info: any): void {
  if (!info || typeof info !== 'object') return
  const nodeId = Number(info.node?.id)
  if (!Number.isFinite(nodeId)) return
  if (info.checked && companionSet.value.has(nodeId)) return
  toggleNode(nodeId, Boolean(info.checked))
}

function handleNodeTitleClick(node: any): void {
  if (readOnly.value || loadError.value) return
  const nodeId = Number(node?.id)
  if (!Number.isFinite(nodeId)) return
  if (companionSet.value.has(nodeId)) return
  // 与复选框行为保持一致：半选节点点击后视为“全选”，已勾选节点点击后取消
  const isChecked = selection.value.checked.includes(nodeId)
  toggleNode(nodeId, !isChecked)
}

function handleExpand(keys: Array<string | number>): void {
  expandedKeys.value = (keys || [])
    .map((key) => Number(key))
    .filter((key) => Number.isFinite(key))
}

function expandAll(): void {
  expandedKeys.value = index.value ? [...index.value.folderIds] : []
}

function collapseAll(): void {
  expandedKeys.value = []
}

function selectAll(): void {
  if (readOnly.value || !index.value) return
  explicitIds.value = new Set(index.value.allIds)
}

function clearAll(): void {
  if (readOnly.value) return
  explicitIds.value = new Set()
}

// ------------------------------ 当前账号自身角色的保护 ------------------------------
const OWN_ROLE_ASSIGN_PERMISSION = 'system:role:assign'

function getRequiredOwnRoleIds(): number[] {
  const currentIndex = index.value
  if (!currentIndex) return []
  const required = new Set<number>()

  const routeMenuId = Number(route.meta.menuId)
  if (Number.isFinite(routeMenuId) && routeMenuId > 0 && currentIndex.byId.has(routeMenuId)) {
    required.add(routeMenuId)
  } else {
    const currentPage = currentIndex.flat.find(
      (node) => node.type === 'menu' && node.path === route.path,
    )
    if (currentPage) required.add(currentPage.id)
  }

  const assignNode = currentIndex.flat.find(
    (node) => node.type === 'button' && node.permission === OWN_ROLE_ASSIGN_PERMISSION,
  )
  if (assignNode) required.add(assignNode.id)
  return Array.from(required)
}

// ------------------------------ 保存 / 关闭 ------------------------------
async function handleSave(): Promise<void> {
  const role = props.role
  if (!role || saving.value || loading.value || loadError.value) return
  if (role.isSystem) {
    message.warning('系统内置角色默认拥有全部权限，无需单独配置')
    return
  }
  if (!index.value) {
    message.warning('暂无可保存的权限数据，请稍后重试')
    return
  }

  const savedIds = selection.value.savedIds
  if (isCurrentUserRole.value) {
    const missing = getRequiredOwnRoleIds().filter((id) => !savedIds.includes(id))
    if (missing.length) {
      message.warning(
        '不能移除当前登录账号所属角色的角色管理访问权限或分配权限，否则将无法继续维护角色',
      )
      return
    }
  }

  saving.value = true
  try {
    await updateRolePermissionsApi(role.id, savedIds)
    message.success(`「${role.name}」的权限配置已保存`)
    if (isCurrentUserRole.value) {
      try {
        await permissionStore.refreshAccess()
      } catch (error) {
        console.warn('[role] 刷新当前登录权限失败：', error)
        message.warning('权限已保存，但当前登录权限刷新失败，请刷新页面后重试')
      }
    }
    emit('saved')
    emit('update:open', false)
  } catch (error) {
    // 错误提示由 http 拦截器统一处理
    console.warn('[role] 保存角色权限失败：', error)
  } finally {
    saving.value = false
  }
}

function handleClose(): void {
  if (saving.value) return
  emit('update:open', false)
}

function onResize(): void {
  viewportWidth.value = window.innerWidth
}

onMounted(() => {
  window.addEventListener('resize', onResize, { passive: true })
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize)
  loadSeq += 1
})
</script>

<template>
  <a-drawer
    :open="open"
    :width="drawerWidth"
    :title="drawerTitle"
    :closable="!saving"
    :mask-closable="!saving"
    :keyboard="!saving"
    :destroy-on-close="true"
    @close="handleClose"
  >
    <div class="permission-drawer">
      <div v-if="role" class="role-summary">
        <div class="role-summary__main">
          <div class="role-summary__title">
            <span class="role-summary__name">{{ role.name }}</span>
            <code class="role-summary__code">{{ role.code }}</code>
            <a-tag v-if="role.isSystem" color="gold" :bordered="false">系统内置</a-tag>
            <a-tag v-if="isCurrentUserRole" color="blue" :bordered="false">当前登录角色</a-tag>
          </div>
          <p class="role-summary__desc">{{ role.description || '暂无角色描述' }}</p>
        </div>
        <div class="role-summary__stats">
          <div class="role-stat">
            <span class="role-stat__label">已选节点</span>
            <span class="role-stat__value">
              {{ selectedCount }}<small> / {{ totalCount }}</small>
            </span>
          </div>
          <div class="role-stat">
            <span class="role-stat__label">按钮权限</span>
            <span class="role-stat__value">{{ selectedButtonCount }}</span>
          </div>
        </div>
      </div>

      <a-alert
        v-if="isSystem"
        type="info"
        show-icon
        message="系统内置角色默认拥有全部权限，不可配置"
        description="系统内置角色不可删除、停用或修改权限配置；如需自定义权限组合，请新建角色后再分配。"
      />
      <a-alert
        v-else-if="isCurrentUserRole"
        type="warning"
        show-icon
        message="正在配置当前登录账号所属角色的权限"
        description="保存后将立即刷新当前账号的菜单与按钮权限；请勿移除角色管理访问权限与分配权限，以免无法继续维护角色。"
      />
      <div v-else class="permission-tip">
        <InfoCircleOutlined />
        <span>
          勾选子节点会自动补齐上级目录与页面；勾选「查看」类按钮时会一并关联隐藏的详情页，取消后自动清理空祖先。
        </span>
      </div>

      <div v-if="loading" class="permission-state" aria-busy="true">
        <a-spin size="large" />
        <p>正在加载菜单权限...</p>
      </div>

      <div v-else-if="loadError" class="permission-state permission-state--error">
        <a-result
          status="warning"
          title="菜单权限加载失败"
          :sub-title="loadError"
        >
          <template #extra>
            <a-button type="primary" @click="initialize">重新加载</a-button>
          </template>
        </a-result>
      </div>

      <template v-else>
        <div class="permission-toolbar">
          <div class="permission-toolbar__summary">
            共 <strong>{{ totalCount }}</strong> 个可配置权限节点
          </div>
          <a-space :size="6" wrap>
            <a-button
              type="link"
              size="small"
              :disabled="isSystem || allSelected"
              @click="selectAll"
            >
              全选
            </a-button>
            <a-button
              type="link"
              size="small"
              :disabled="isSystem || selection.explicitIds.size === 0"
              @click="clearAll"
            >
              清空
            </a-button>
            <span class="permission-toolbar__sep" aria-hidden="true" />
            <a-button size="small" @click="expandAll">展开全部</a-button>
            <a-button size="small" @click="collapseAll">收起全部</a-button>
          </a-space>
        </div>

        <div class="permission-tree" role="group" aria-label="菜单权限树">
          <a-empty v-if="displayTree.length === 0" description="暂无可配置的菜单权限" />
          <a-tree
            v-else
            :tree-data="displayTree"
            :field-names="fieldNames"
            :checkable="true"
            :check-strictly="true"
            :checked-keys="checkedState"
            :expanded-keys="expandedKeys"
            :selectable="false"
            block-node
            show-line
            @check="handleTreeCheck"
            @expand="handleExpand"
          >
            <template #title="node">
              <span
                class="perm-node"
                :class="{
                  'is-readonly': isSystem,
                  'is-linked': !isSystem && companionSet.has(Number(node.id)),
                  'is-off': node.status === 0,
                }"
                @click.stop="handleNodeTitleClick(node)"
              >
                <span class="perm-node__title">{{ node.title }}</span>
                <span class="perm-node__tag" :class="`is-${node.type}`">
                  {{ nodeTypeLabel(node.type) }}
                </span>
                <span v-if="node.hidden" class="perm-node__tag is-hidden">隐藏</span>
                <span
                  v-if="!isSystem && companionSet.has(Number(node.id))"
                  class="perm-node__tag is-linked"
                >
                  随权限关联
                </span>
                <span v-if="node.status === 0" class="perm-node__tag is-off">已停用</span>
                <code v-if="node.permission" class="perm-node__code">{{ node.permission }}</code>
              </span>
            </template>
          </a-tree>
        </div>
      </template>
    </div>

    <template #footer>
      <div class="permission-footer">
        <span class="permission-footer__hint">
          <template v-if="isSystem">系统内置角色默认拥有全部权限，无需配置</template>
          <template v-else-if="isCurrentUserRole">
            保存后将立即刷新当前账号的菜单与按钮权限
          </template>
          <template v-else>保存后立即生效，拥有该角色的用户刷新页面后应用新权限</template>
        </span>
        <a-space>
          <a-button @click="handleClose">{{ isSystem ? '关闭面板' : '取消操作' }}</a-button>
          <a-button
            v-if="!isSystem"
            type="primary"
            :loading="saving"
            :disabled="loading || Boolean(loadError)"
            @click="handleSave"
          >
            保存权限
          </a-button>
        </a-space>
      </div>
    </template>
  </a-drawer>
</template>

<style scoped lang="less">
.permission-drawer {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}

.role-summary {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px 18px;
  padding: 14px 16px;
  background: #f8fafc;
  border: 1px solid var(--app-border-light, #eef1f5);
  border-radius: 12px;
}

.role-summary__main {
  flex: 1;
  min-width: 180px;
}

.role-summary__title {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 8px;
}

.role-summary__name {
  color: var(--app-text, #1f2937);
  font-size: 15px;
  font-weight: 600;
}

.role-summary__code {
  padding: 1px 7px;
  color: var(--app-text-secondary, #667085);
  font-family: 'SFMono-Regular', Menlo, Consolas, monospace;
  font-size: 12px;
  background: #fff;
  border: 1px solid var(--app-border-light, #eef1f5);
  border-radius: 6px;
}

.role-summary__desc {
  margin: 6px 0 0;
  color: var(--app-text-secondary, #667085);
  font-size: 12.5px;
  line-height: 1.6;
}

.role-summary__stats {
  display: flex;
  align-items: center;
  gap: 18px;
  flex: 0 0 auto;
}

.role-stat {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 54px;
}

.role-stat__label {
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 11.5px;
  line-height: 1.5;
}

.role-stat__value {
  color: var(--color-primary, #1677ff);
  font-size: 18px;
  font-weight: 600;
  line-height: 1.3;
  font-variant-numeric: tabular-nums;
}

.role-stat__value small {
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 12px;
  font-weight: 400;
}

.permission-tip {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  padding: 8px 11px;
  color: var(--app-text-secondary, #667085);
  font-size: 12.5px;
  line-height: 1.65;
  background: #f8fafc;
  border-radius: 9px;
}

.permission-tip :deep(.anticon) {
  margin-top: 2px;
  color: var(--color-primary, #1677ff);
  font-size: 13px;
}

.permission-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  min-height: 300px;
  color: var(--app-text-secondary, #667085);
  font-size: 13px;
}

.permission-state p {
  margin: 0;
}

.permission-state--error {
  padding: 8px 0;
}

.permission-state--error :deep(.ant-result-title) {
  font-size: 17px;
}

.permission-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px 12px;
}

.permission-toolbar__summary {
  color: var(--app-text-secondary, #667085);
  font-size: 12.5px;
  line-height: 24px;
  white-space: nowrap;
}

.permission-toolbar__summary strong {
  color: var(--app-text, #1f2937);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.permission-toolbar__sep {
  display: inline-block;
  width: 1px;
  height: 14px;
  margin: 0 2px;
  vertical-align: middle;
  background: var(--app-border-light, #eef1f5);
}

.permission-tree {
  min-height: 220px;
  max-height: calc(100vh - 390px);
  padding: 8px 6px;
  overflow: auto;
  overscroll-behavior: contain;
  background: #fff;
  border: 1px solid var(--app-border-light, #eef1f5);
  border-radius: 12px;
}

.permission-tree :deep(.ant-tree) {
  color: var(--app-text, #1f2937);
  font-size: 13.5px;
  background: transparent;
}

.permission-tree :deep(.ant-tree-treenode) {
  width: 100%;
  padding-bottom: 2px;
}

.permission-tree :deep(.ant-tree-node-content-wrapper) {
  min-height: 30px;
  border-radius: 8px;
}

.permission-tree :deep(.ant-tree-node-content-wrapper:hover) {
  background: color-mix(in srgb, var(--color-primary, #1677ff) 5%, #fff);
}

.permission-tree :deep(.ant-tree-switcher) {
  color: var(--app-text-tertiary, #98a2b3);
}

.permission-tree :deep(.ant-tree-checkbox) {
  margin-top: 5px;
}

.perm-node {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 7px;
  max-width: 100%;
  padding: 4px 0;
  cursor: pointer;
  user-select: none;
}

.perm-node.is-readonly {
  cursor: default;
}

.perm-node.is-off .perm-node__title {
  color: var(--app-text-tertiary, #98a2b3);
  text-decoration: line-through;
}

.perm-node__title {
  color: var(--app-text, #1f2937);
  font-size: 13.5px;
  font-weight: 500;
  line-height: 1.5;
}

.perm-node__tag {
  display: inline-flex;
  align-items: center;
  padding: 0 6px;
  font-size: 10.5px;
  font-weight: 500;
  line-height: 17px;
  border-radius: 5px;
  white-space: nowrap;
}

.perm-node__tag.is-directory {
  color: #175cd3;
  background: #eff8ff;
}

.perm-node__tag.is-menu {
  color: #027a48;
  background: #ecfdf3;
}

.perm-node__tag.is-button {
  color: #b54708;
  background: #fffaeb;
}

.perm-node__tag.is-hidden {
  color: #475467;
  background: #f2f4f7;
}

.perm-node__tag.is-linked {
  color: var(--color-primary, #1677ff);
  background: color-mix(in srgb, var(--color-primary, #1677ff) 9%, #fff);
}

.perm-node__tag.is-off {
  color: #b42318;
  background: #fef3f2;
}

.perm-node__code {
  padding: 0 5px;
  color: var(--app-text-tertiary, #98a2b3);
  font-family: 'SFMono-Regular', Menlo, Consolas, monospace;
  font-size: 11px;
  line-height: 18px;
  background: #f8fafc;
  border-radius: 4px;
  overflow-wrap: anywhere;
}

.permission-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 16px;
}

.permission-footer__hint {
  flex: 1;
  min-width: 180px;
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 12px;
  line-height: 1.6;
}

@media (max-width: 640px) {
  .permission-tree {
    max-height: calc(100vh - 440px);
  }

  .role-summary__stats {
    width: 100%;
    justify-content: flex-start;
  }

  .permission-toolbar__summary {
    white-space: normal;
  }
}
</style>
