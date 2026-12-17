<script setup lang="ts">
import { computed, nextTick, reactive, ref, watch } from 'vue'
import type { FormInstance } from 'ant-design-vue'
import type { RuleObject } from 'ant-design-vue/es/form'
import {
  EditOutlined,
  InfoCircleOutlined,
  PlusOutlined,
} from '@ant-design/icons-vue'
import { createMenuApi, updateMenuApi } from '@/api/menu'
import { viewComponentOptions } from '@/router/componentMap'
import type { MenuItem, MenuPayload, MenuType } from '@/types'
import { findTreeNode, flattenTree } from '@/utils/tree'
import IconPicker from './IconPicker.vue'
import {
  MENU_TYPE_META,
  MENU_TYPE_OPTIONS,
  PERMISSION_PATTERN,
  ROUTE_PATH_PATTERN,
} from '../meta'

type FormMode = 'create' | 'edit'

interface MenuFormState {
  parentId?: number
  title: string
  type: MenuType
  icon: string
  path: string
  component: string
  permission: string
  sort: number
  status: 0 | 1
  hidden: boolean
  activeMenu: string
  remark: string
}

interface ParentTreeNode {
  value: number
  key: number
  title: string
  disabled?: boolean
  selectable?: boolean
  children?: ParentTreeNode[]
}

const props = withDefaults(
  defineProps<{
    open?: boolean
    mode?: FormMode
    record?: MenuItem | null
    tree: MenuItem[]
    defaultParentId?: number
    defaultType?: MenuType
  }>(),
  {
    open: false,
    mode: 'create',
    record: null,
    defaultParentId: 0,
    defaultType: 'menu',
  },
)

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void
  (e: 'saved', payload: { mode: FormMode; menu: MenuItem }): void
}>()

const formRef = ref<FormInstance>()
const submitting = ref(false)

const visible = computed({
  get: () => props.open,
  set: (value: boolean) => emit('update:open', value),
})

const isEdit = computed(() => props.mode === 'edit')
const modalTitle = computed(() => (isEdit.value ? '编辑菜单' : '新增菜单'))
const okText = computed(() => (isEdit.value ? '保存修改' : '确认新增'))

/** 编辑时以完整菜单树中的节点为准，避免筛选后的树缺失子节点信息 */
const editingNode = computed<MenuItem | null>(() => {
  if (!isEdit.value || !props.record) return null
  return findTreeNode(props.tree, (node) => node.id === props.record?.id) ?? props.record
})

const flatTree = computed(() => flattenTree(props.tree))

/** 编辑时排除自身及全部后代，避免把节点挂载到自己或自己的子级下 */
const excludedIds = computed<Set<number>>(() => {
  const set = new Set<number>()
  const node = editingNode.value
  if (!node) return set
  const walk = (item: MenuItem) => {
    set.add(item.id)
    item.children?.forEach(walk)
  }
  walk(node)
  return set
})

const childCount = computed(() => editingNode.value?.children?.length ?? 0)
const typeLocked = computed(() => childCount.value > 0)

function findMenuNode(id: number): MenuItem | undefined {
  return flatTree.value.find((item) => item.id === id)
}

function isValidParent(type: MenuType, parentId: number): boolean {
  if (parentId === 0) return type !== 'button'
  if (excludedIds.value.has(parentId)) return false
  const parent = findMenuNode(parentId)
  if (!parent) return false
  if (type === 'button') return parent.type === 'menu'
  return parent.type === 'directory'
}

function getNextSort(parentId: number): number {
  const siblings = flatTree.value.filter((item) => item.parentId === parentId)
  const max = siblings.reduce((acc, item) => Math.max(acc, Number(item.sort) || 0), 0)
  return Math.min(max + 1, 9999)
}

function createInitialForm(): MenuFormState {
  if (isEdit.value && editingNode.value) {
    const node = editingNode.value
    return {
      parentId: node.parentId ?? 0,
      title: node.title ?? '',
      type: node.type,
      icon: node.icon ?? '',
      path: node.path ?? '',
      component: node.component ?? '',
      permission: node.permission ?? '',
      sort: Number.isFinite(node.sort) ? node.sort : 0,
      status: node.status === 0 ? 0 : 1,
      hidden: Boolean(node.hidden),
      activeMenu: node.activeMenu ?? '',
      remark: node.remark ?? '',
    }
  }
  const type: MenuType = props.defaultType || 'menu'
  const wantedParentId = props.defaultParentId ?? 0
  const parentId = isValidParent(type, wantedParentId)
    ? wantedParentId
    : type === 'button'
      ? undefined
      : 0
  return {
    parentId,
    title: '',
    type,
    icon:
      type === 'directory'
        ? 'FolderOutlined'
        : type === 'menu'
          ? 'AppstoreOutlined'
          : '',
    path: '',
    component: '',
    permission: '',
    sort: getNextSort(parentId ?? 0),
    status: 1,
    hidden: false,
    activeMenu: '',
    remark: '',
  }
}

const form = reactive<MenuFormState>(createInitialForm())

const isButton = computed(() => form.type === 'button')
const isMenu = computed(() => form.type === 'menu')
const isDirectory = computed(() => form.type === 'directory')
const typeHint = computed(() => MENU_TYPE_META[form.type]?.hint ?? '')

/* ------------------------------ 上级菜单联动 ------------------------------ */

function buildDirectoryOptions(nodes: MenuItem[]): ParentTreeNode[] {
  const result: ParentTreeNode[] = []
  nodes.forEach((node) => {
    if (node.type !== 'directory' || excludedIds.value.has(node.id)) return
    const children = buildDirectoryOptions(node.children ?? [])
    result.push({
      value: node.id,
      key: node.id,
      title: node.title,
      children: children.length ? children : undefined,
    })
  })
  return result
}

/** 按钮只能挂载在菜单下：目录仅作为分组展示且不可选，菜单节点可选 */
function buildMenuOptions(nodes: MenuItem[]): ParentTreeNode[] {
  const result: ParentTreeNode[] = []
  nodes.forEach((node) => {
    if (excludedIds.value.has(node.id)) return
    if (node.type === 'directory') {
      const children = buildMenuOptions(node.children ?? [])
      if (children.length) {
        result.push({
          value: node.id,
          key: node.id,
          title: node.title,
          disabled: true,
          selectable: false,
          children,
        })
      }
    } else if (node.type === 'menu') {
      result.push({ value: node.id, key: node.id, title: node.title })
    }
  })
  return result
}

const parentTreeData = computed<ParentTreeNode[]>(() => {
  if (isButton.value) return buildMenuOptions(props.tree)
  const rootChildren = buildDirectoryOptions(props.tree)
  return [
    {
      value: 0,
      key: 0,
      title: '顶级菜单（根节点）',
      children: rootChildren.length ? rootChildren : undefined,
    },
  ]
})

const parentDisabled = computed(() => isButton.value && parentTreeData.value.length === 0)

const parentPlaceholder = computed(() =>
  isButton.value ? '请选择上级菜单节点' : '请选择上级菜单',
)

const parentHint = computed(() => {
  if (isButton.value) {
    return parentTreeData.value.length
      ? '按钮节点只能挂载在菜单下，不参与路由导航'
      : '暂无可选的菜单节点，请先创建菜单后再添加按钮节点'
  }
  if (isMenu.value) return '可挂载在根节点或目录下'
  return '可挂载在根节点或其他目录下'
})

/* ------------------------------ 类型切换联动 ------------------------------ */

function normalizeParentForType(): void {
  const current = typeof form.parentId === 'number' ? form.parentId : undefined
  if (current !== undefined && isValidParent(form.type, current)) return
  form.parentId = form.type === 'button' ? undefined : 0
}

function applyTypeChange(nextType: MenuType): void {
  form.type = nextType
  if (nextType === 'button') {
    form.path = ''
    form.component = ''
    form.icon = ''
    form.hidden = false
    form.activeMenu = ''
  } else if (nextType === 'directory') {
    form.component = ''
    form.hidden = false
    form.activeMenu = ''
    if (!form.icon || form.icon === 'AppstoreOutlined') form.icon = 'FolderOutlined'
  } else if (nextType === 'menu') {
    if (!form.icon || form.icon === 'FolderOutlined') form.icon = 'AppstoreOutlined'
  }
  normalizeParentForType()
  void nextTick(() => formRef.value?.clearValidate())
}

function handleTypeChange(event: { target?: { value?: unknown } }): void {
  const nextType = (event?.target?.value ?? form.type) as MenuType
  if (!MENU_TYPE_META[nextType]) return
  applyTypeChange(nextType)
}

watch(
  () => form.hidden,
  (hidden) => {
    if (!hidden) form.activeMenu = ''
  },
)

/* ------------------------------ 页面组件 / 高亮菜单选项 ------------------------------ */

const componentOptions = computed(() => {
  const options = [...viewComponentOptions]
  const current = form.component
  if (current && !options.some((item) => item.value === current)) {
    options.unshift({ label: current, value: current })
  }
  return options
})

const activeMenuOptions = computed(() =>
  flatTree.value
    .filter(
      (item) =>
        item.type === 'menu' &&
        Boolean(item.path) &&
        !item.hidden &&
        item.id !== editingNode.value?.id,
    )
    .map((item) => ({
      value: item.path as string,
      title: item.title,
      label: `${item.title} · ${item.path}`,
    })),
)

function filterActiveMenu(input: string, option?: Record<string, any>): boolean {
  const kw = input.trim().toLowerCase()
  if (!kw) return true
  return `${option?.value ?? ''} ${option?.title ?? ''}`.toLowerCase().includes(kw)
}

/* ------------------------------ 表单校验 ------------------------------ */

function normalizePathValue(value: string): string {
  let path = value.trim()
  if (!path) return ''
  path = path.replace(/\/{2,}/g, '/')
  if (path.length > 1 && path.endsWith('/')) path = path.slice(0, -1)
  return path
}

function validateTitle(_rule: RuleObject, value: unknown): Promise<void> {
  const title = String(value ?? '').trim()
  if (!title) return Promise.resolve()
  const duplicate = flatTree.value.some(
    (item) =>
      item.parentId === form.parentId &&
      item.id !== editingNode.value?.id &&
      item.title === title,
  )
  if (duplicate) {
    return Promise.reject(new Error('同级下已存在同名菜单，请更换名称'))
  }
  return Promise.resolve()
}

function validateParent(_rule: RuleObject, value: unknown): Promise<void> {
  const parentId =
    value === undefined || value === null || value === '' ? undefined : Number(value)
  if (form.type === 'button') {
    if (parentId === undefined || !Number.isFinite(parentId)) {
      return Promise.reject(new Error('按钮节点必须挂载在菜单下'))
    }
    if (excludedIds.value.has(parentId)) {
      return Promise.reject(new Error('不能将菜单移动到自己的子级下'))
    }
    const parent = findMenuNode(parentId)
    if (!parent || parent.type !== 'menu') {
      return Promise.reject(new Error('按钮节点必须挂载在菜单下'))
    }
    return Promise.resolve()
  }
  if (parentId === undefined || parentId === 0) return Promise.resolve()
  if (excludedIds.value.has(parentId)) {
    return Promise.reject(new Error('不能将菜单移动到自己的子级下'))
  }
  const parent = findMenuNode(parentId)
  if (!parent || parent.type !== 'directory') {
    return Promise.reject(
      new Error(
        form.type === 'menu'
          ? '菜单只能挂载在根节点或目录下'
          : '目录只能挂载在根节点或其他目录下',
      ),
    )
  }
  return Promise.resolve()
}

function validatePathUnique(_rule: RuleObject, value: unknown): Promise<void> {
  const path = normalizePathValue(String(value ?? ''))
  if (!path) return Promise.resolve()
  const duplicate = flatTree.value.some(
    (item) =>
      item.type !== 'button' &&
      item.id !== editingNode.value?.id &&
      normalizePathValue(item.path ?? '') === path,
  )
  if (duplicate) {
    return Promise.reject(new Error('路由地址已存在，请更换'))
  }
  return Promise.resolve()
}

function validatePermissionUnique(_rule: RuleObject, value: unknown): Promise<void> {
  const permission = String(value ?? '').trim()
  if (!permission) return Promise.resolve()
  const duplicate = flatTree.value.some(
    (item) =>
      item.type === form.type &&
      item.id !== editingNode.value?.id &&
      (item.permission ?? '').trim() === permission,
  )
  if (duplicate) {
    return Promise.reject(new Error('同类型节点下该权限标识已存在，请更换'))
  }
  return Promise.resolve()
}

const rules = computed<Record<string, RuleObject[]>>(() => {
  const type = form.type
  const result: Record<string, RuleObject[]> = {
    title: [
      { required: true, whitespace: true, message: '请输入菜单名称', trigger: 'blur' },
      { max: 20, message: '菜单名称不能超过 20 个字符', trigger: 'blur' },
      { validator: validateTitle, trigger: 'blur' },
    ],
    parentId: [
      {
        required: true,
        message: type === 'button' ? '请选择上级菜单（按钮必须挂载在菜单下）' : '请选择上级菜单',
        trigger: 'change',
      },
      { validator: validateParent, trigger: 'change' },
    ],
    sort: [
      { required: true, type: 'number', message: '请输入排序值', trigger: 'change' },
      { type: 'number', min: 0, max: 9999, message: '排序值需在 0 - 9999 之间', trigger: 'change' },
    ],
    permission: [
      ...(type === 'button'
        ? [
            {
              required: true,
              whitespace: true,
              message: '按钮节点必须填写权限标识',
              trigger: 'blur' as const,
            },
          ]
        : []),
      {
        pattern: PERMISSION_PATTERN,
        message: '权限标识格式不正确，例如 system:user:add',
        trigger: 'blur',
      },
      { validator: validatePermissionUnique, trigger: 'blur' },
    ],
    remark: [{ max: 200, message: '备注不能超过 200 个字符', trigger: 'blur' }],
  }

  if (type !== 'button') {
    result.icon = [{ required: true, message: '请选择菜单图标', trigger: 'change' }]
    result.path = [
      { required: true, whitespace: true, message: '请输入路由地址', trigger: 'blur' },
      {
        pattern: ROUTE_PATH_PATTERN,
        message: '路由地址需以 / 开头，仅支持字母、数字、短横线、下划线与 : 参数',
        trigger: 'blur',
      },
      { validator: validatePathUnique, trigger: 'blur' },
    ]
  }

  if (type === 'menu') {
    result.component = [
      { required: true, whitespace: true, message: '请选择页面组件', trigger: 'change' },
    ]
  }

  if (type === 'menu' && form.hidden) {
    result.activeMenu = [
      {
        pattern: ROUTE_PATH_PATTERN,
        message: '高亮菜单需以 / 开头，例如 /system/user',
        trigger: 'blur',
      },
    ]
  }

  return result
})

/* ------------------------------ 弹窗生命周期与提交 ------------------------------ */

watch(
  () => props.open,
  (open) => {
    if (!open) return
    Object.assign(form, createInitialForm())
    submitting.value = false
    void nextTick(() => formRef.value?.clearValidate())
  },
  { immediate: true },
)

function buildPayload(): MenuPayload {
  const type = form.type
  const icon =
    type === 'button'
      ? ''
      : form.icon || (type === 'directory' ? 'FolderOutlined' : 'AppstoreOutlined')
  const activeMenu =
    type === 'menu' && form.hidden
      ? normalizePathValue(String(form.activeMenu ?? ''))
      : ''
  return {
    parentId: Number(form.parentId) || 0,
    title: String(form.title ?? '').trim(),
    type,
    icon,
    path: type === 'button' ? '' : normalizePathValue(String(form.path ?? '')),
    component: type === 'menu' ? String(form.component ?? '').trim() : '',
    permission: String(form.permission ?? '').trim(),
    sort: Number(form.sort) || 0,
    status: form.status === 0 ? 0 : 1,
    hidden: type === 'menu' ? Boolean(form.hidden) : false,
    activeMenu,
    remark: String(form.remark ?? '').trim(),
  }
}

async function performSubmit(): Promise<void> {
  if (submitting.value) return
  submitting.value = true
  try {
    const payload = buildPayload()
    let menu: MenuItem
    if (isEdit.value && editingNode.value) {
      menu = await updateMenuApi(editingNode.value.id, payload)
    } else {
      menu = await createMenuApi(payload)
    }
    emit('saved', { mode: props.mode, menu })
  } catch (error) {
    // 错误提示由 http 拦截器统一处理
    console.warn('[menu] 提交菜单失败：', error)
  } finally {
    submitting.value = false
  }
}

async function handleSubmit(): Promise<void> {
  if (submitting.value) return
  try {
    await formRef.value?.validate()
  } catch {
    // 校验未通过：错误文案由 a-form 展示，并自动滚动到第一个错误字段
    return
  }
  await performSubmit()
}

function handleCancel(): void {
  if (submitting.value) return
  emit('update:open', false)
}

function handleAfterClose(): void {
  formRef.value?.clearValidate()
}

function handlePathBlur(): void {
  form.path = String(form.path ?? '').trim()
}

function handlePermissionBlur(): void {
  form.permission = String(form.permission ?? '').trim()
}
</script>

<template>
  <a-modal
    v-model:open="visible"
    :title="modalTitle"
    :width="780"
    :confirm-loading="submitting"
    :mask-closable="false"
    :keyboard="!submitting"
    :closable="!submitting"
    :cancel-button-props="{ disabled: submitting }"
    :ok-text="okText"
    cancel-text="取消"
    centered
    wrap-class-name="menu-form-modal-wrap"
    @ok="handleSubmit"
    @cancel="handleCancel"
    @after-close="handleAfterClose"
  >
    <div class="menu-form-modal">
      <div class="form-banner">
        <span class="form-banner__icon">
          <component :is="isEdit ? EditOutlined : PlusOutlined" />
        </span>
        <p class="form-banner__text">
          <template v-if="isEdit">
            正在编辑 <span class="form-banner__strong">{{ editingNode?.title }}</span>，保存后会重新拉取当前账号的菜单与权限并刷新动态路由。
          </template>
          <template v-else>
            保存后会自动刷新左侧导航与动态路由；目录和菜单参与导航，按钮仅用于按钮级权限控制。
          </template>
        </p>
      </div>

      <a-form
        ref="formRef"
        :model="form"
        :rules="rules"
        :validate-on-rule-change="false"
        :scroll-to-first-error="true"
        layout="vertical"
        :colon="false"
        class="menu-form"
        @finish="performSubmit"
      >
        <div class="menu-form-grid">
          <a-form-item label="菜单类型" name="type" class="menu-form__full">
            <a-radio-group
              v-model:value="form.type"
              button-style="solid"
              :disabled="typeLocked"
              class="type-radio"
              @change="handleTypeChange"
            >
              <a-radio-button
                v-for="item in MENU_TYPE_OPTIONS"
                :key="item.value"
                :value="item.value"
              >
                <span class="type-radio__item">
                  <component :is="MENU_TYPE_META[item.value].icon" />
                  <span>{{ item.label }}</span>
                </span>
              </a-radio-button>
            </a-radio-group>
            <template #extra>
              <span class="type-hint">{{ typeHint }}</span>
              <span v-if="typeLocked" class="type-lock-note">
                <InfoCircleOutlined />
                当前节点包含 {{ childCount }} 个子节点，不可修改菜单类型；如需调整，请先移除子节点。
              </span>
            </template>
          </a-form-item>

          <a-form-item label="上级菜单" name="parentId">
            <a-tree-select
              v-model:value="form.parentId"
              :tree-data="parentTreeData"
              :disabled="parentDisabled"
              :tree-line="{ showLeafIcon: false }"
              :dropdown-style="{ maxHeight: '300px', overflow: 'auto' }"
              :placeholder="parentPlaceholder"
              tree-default-expand-all
              show-search
              tree-node-filter-prop="title"
              class="menu-form__control"
            />
            <template #extra>{{ parentHint }}</template>
          </a-form-item>

          <a-form-item label="菜单名称" name="title">
            <a-input
              v-model:value="form.title"
              :maxlength="20"
              show-count
              allow-clear
              placeholder="请输入菜单名称，20 个字符以内"
            />
          </a-form-item>

          <a-form-item v-if="!isButton" label="菜单图标" name="icon">
            <IconPicker v-model="form.icon" :type="form.type" :disabled="submitting" />
          </a-form-item>

          <a-form-item label="排序" name="sort">
            <a-input-number
              v-model:value="form.sort"
              :min="0"
              :max="9999"
              :precision="0"
              :controls="false"
              placeholder="数值越小越靠前"
              class="menu-form__number"
            />
            <template #extra>同级节点按数值升序排列，数值越小越靠前</template>
          </a-form-item>

          <template v-if="!isButton">
            <a-form-item
              label="路由地址"
              name="path"
              :class="{ 'menu-form__full': isDirectory }"
            >
              <a-input
                v-model:value="form.path"
                placeholder="以 / 开头，例如 /system/user"
                allow-clear
                @blur="handlePathBlur"
              />
              <template #extra>
                {{
                  isDirectory
                    ? '目录的路由地址仅作为导航分组标识，例如 /system'
                    : '页面访问地址，支持 :id 等动态参数，例如 /system/user/:id'
                }}
              </template>
            </a-form-item>

            <a-form-item v-if="isMenu" label="页面组件" name="component">
              <a-select
                v-model:value="form.component"
                :options="componentOptions"
                show-search
                allow-clear
                option-filter-prop="label"
                :dropdown-style="{ maxHeight: '300px', overflow: 'auto' }"
                placeholder="请选择页面组件"
                class="menu-form__control"
              />
              <template #extra>组件路径相对于 src/views，例如 system/user/index</template>
            </a-form-item>
          </template>

          <a-form-item label="权限标识" name="permission">
            <a-input
              v-model:value="form.permission"
              placeholder="例如 system:user:add"
              allow-clear
              @blur="handlePermissionBlur"
            />
            <template #extra>
              {{
                isButton
                  ? '按钮节点必填，用于控制按钮显隐并参与角色授权'
                  : '选填，页面权限标识会参与角色授权与路由访问校验'
              }}
            </template>
          </a-form-item>

          <a-form-item label="状态" name="status">
            <div class="status-field">
              <a-radio-group v-model:value="form.status" button-style="solid" class="status-radio">
                <a-radio-button :value="1">启用</a-radio-button>
                <a-radio-button :value="0">停用</a-radio-button>
              </a-radio-group>
              <span class="status-field__hint">
                {{ form.status === 1 ? '启用后对授权用户可见' : '停用后不参与导航与权限校验' }}
              </span>
            </div>
          </a-form-item>

          <a-form-item v-if="isMenu" label="是否隐藏" name="hidden" class="menu-form__full">
            <div class="switch-field">
              <a-switch
                v-model:checked="form.hidden"
                checked-children="隐藏"
                un-checked-children="显示"
              />
              <span class="switch-field__hint">
                开启后不在侧边导航展示，但仍可通过路由访问，适用于详情页等场景
              </span>
            </div>
          </a-form-item>

          <a-form-item
            v-if="isMenu && form.hidden"
            label="高亮菜单"
            name="activeMenu"
            class="menu-form__full"
          >
            <a-auto-complete
              v-model:value="form.activeMenu"
              :options="activeMenuOptions"
              :filter-option="filterActiveMenu"
              allow-clear
              placeholder="选择或输入访问该页面时需要高亮的菜单路由，例如 /system/user"
              class="menu-form__control"
            >
              <template #option="option">
                <div class="active-menu-option">
                  <span class="active-menu-option__title">{{ option.title }}</span>
                  <span class="active-menu-option__path mono">{{ option.value }}</span>
                </div>
              </template>
            </a-auto-complete>
            <template #extra>
              留空则不高亮任何菜单；通常填写列表页路由，访问隐藏页面时侧边栏保持该菜单高亮
            </template>
          </a-form-item>

          <a-form-item label="备注" name="remark" class="menu-form__full">
            <a-textarea
              v-model:value="form.remark"
              :rows="2"
              :maxlength="200"
              show-count
              placeholder="补充说明该节点的用途（选填，200 个字符以内）"
            />
          </a-form-item>
        </div>
      </a-form>
    </div>
  </a-modal>
</template>

<style scoped lang="less">
.menu-form-modal {
  max-height: min(70vh, 660px);
  margin-right: -6px;
  padding: 2px 8px 2px 2px;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.form-banner {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  margin-bottom: 16px;
  padding: 9px 12px;
  color: var(--app-text-secondary, #667085);
  font-size: 12.5px;
  line-height: 1.65;
  background: rgba(var(--primary-rgb, 22, 119, 255), 0.06);
  border: 1px solid rgba(var(--primary-rgb, 22, 119, 255), 0.14);
  border-radius: 10px;
}

.form-banner__icon {
  flex: 0 0 auto;
  margin-top: 2px;
  color: var(--color-primary, #1677ff);
  font-size: 14px;
}

.form-banner__text {
  min-width: 0;
  margin: 0;
}

.form-banner__strong {
  color: var(--app-text-strong, #101828);
  font-weight: 600;
}

.menu-form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  column-gap: 20px;
  align-items: start;
}

.menu-form-grid :deep(.ant-form-item) {
  margin-bottom: 16px;
}

.menu-form__full {
  grid-column: 1 / -1;
}

.menu-form__control {
  width: 100%;
}

.menu-form__number {
  width: 100%;
}

.type-radio {
  display: flex;
  width: 100%;
}

.type-radio :deep(.ant-radio-button-wrapper) {
  flex: 1;
  height: 38px;
  line-height: 36px;
  text-align: center;
}

.type-radio__item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-weight: 500;
}

.type-radio :deep(.ant-radio-button-wrapper .anticon) {
  font-size: 14px;
}

.type-hint {
  display: block;
  font-size: 12px;
  line-height: 1.6;
  color: var(--app-text-tertiary, #98a2b3);
}

.type-lock-note {
  display: flex;
  align-items: flex-start;
  gap: 5px;
  margin-top: 4px;
  color: #b45309;
  font-size: 12px;
  line-height: 1.6;
}

.type-lock-note :deep(.anticon) {
  margin-top: 3px;
  font-size: 12px;
}

.status-field {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 10px;
  min-height: 36px;
}

.status-radio :deep(.ant-radio-button-wrapper) {
  height: 36px;
  line-height: 34px;
}

.status-field__hint {
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 12px;
  line-height: 1.5;
}

.switch-field {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 10px;
  min-height: 36px;
}

.switch-field__hint {
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 12px;
  line-height: 1.5;
}

.menu-form-grid :deep(.ant-form-item-extra) {
  margin-top: 3px;
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 12px;
  line-height: 1.6;
}

.active-menu-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-width: 0;
}

.active-menu-option__title {
  flex: 0 0 auto;
  color: var(--app-text, #1f2937);
  font-size: 13px;
}

.active-menu-option__path {
  overflow: hidden;
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (max-width: 640px) {
  .menu-form-modal {
    max-height: min(70vh, 640px);
    padding-right: 2px;
    margin-right: 0;
  }

  .menu-form-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .menu-form__full {
    grid-column: auto;
  }
}
</style>
