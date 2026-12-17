<script setup lang="ts">
import { computed, nextTick, reactive, ref, watch } from 'vue'
import { message, type FormInstance } from 'ant-design-vue'
import type { Rule } from 'ant-design-vue/es/form'
import { createRoleApi, updateRoleApi } from '@/api/role'
import { useAuthStore } from '@/stores/auth'
import { usePermissionStore } from '@/stores/permission'
import type { RoleItem, RolePayload } from '@/types'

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
  (e: 'success', mode: 'create' | 'edit'): void
}>()

interface RoleFormState {
  name: string
  code: string
  description: string
  status: 0 | 1
}

function createInitialState(): RoleFormState {
  return { name: '', code: '', description: '', status: 1 }
}

const authStore = useAuthStore()
const permissionStore = usePermissionStore()
const formRef = ref<FormInstance>()
const form = reactive<RoleFormState>(createInitialState())
const submitting = ref(false)

const isEdit = computed(() => Boolean(props.role))
const isSystem = computed(() => Boolean(props.role?.isSystem))
const isSelfRole = computed(
  () =>
    Boolean(
      isEdit.value &&
        props.role &&
        authStore.user &&
        props.role.id === authStore.user.roleId,
    ),
)
const statusDisabled = computed(() => isSystem.value || isSelfRole.value)

const alertInfo = computed<{
  type: 'info' | 'warning'
  message: string
  description: string
} | null>(() => {
  if (isSystem.value) {
    return {
      type: 'info',
      message: '系统内置角色受保护',
      description:
        '系统内置角色的编码不可修改，也不可停用；名称与描述可按需调整，权限始终为全部权限。',
    }
  }
  if (isSelfRole.value) {
    return {
      type: 'warning',
      message: '当前登录账号所属角色',
      description:
        '不能停用当前登录账号所属的角色，以免影响当前登录状态；如需调整权限，请前往「分配权限」。',
    }
  }
  return null
})

const codeExtra = computed(() =>
  isSystem.value
    ? '系统内置角色的编码不可修改'
    : '以小写字母开头，可包含小写字母、数字与下划线，2-30 位',
)

const statusExtra = computed(() => {
  if (!statusDisabled.value) return undefined
  return isSystem.value ? '系统内置角色不可停用' : '当前登录账号所属角色不可停用'
})

const rules: Record<string, Rule[]> = {
  name: [
    {
      required: true,
      trigger: 'blur',
      validator: async (_rule, value) => {
        const text = String(value ?? '').trim()
        if (!text) throw new Error('请输入角色名称')
        if (text.length < 2 || text.length > 20) throw new Error('角色名称长度需为 2-20 个字符')
      },
    },
  ],
  code: [
    {
      required: true,
      trigger: 'blur',
      validator: async (_rule, value) => {
        if (isSystem.value) return
        const text = String(value ?? '').trim()
        if (!text) throw new Error('请输入角色编码')
        if (!/^[a-z][a-z0-9_]{1,29}$/.test(text)) {
          throw new Error('角色编码需以小写字母开头，由 2-30 位小写字母、数字或下划线组成')
        }
      },
    },
  ],
  description: [{ max: 100, message: '角色描述不能超过 100 个字符', trigger: 'blur' }],
}

function fillForm(): void {
  Object.assign(form, createInitialState())
  const role = props.role
  if (!role) return
  form.name = role.name
  form.code = role.code
  form.description = role.description || ''
  form.status = statusDisabled.value ? 1 : role.status
}

watch(
  () => props.open,
  (open) => {
    if (!open) return
    fillForm()
    void nextTick(() => formRef.value?.clearValidate())
  },
  { immediate: true },
)

function handleCancel(): void {
  if (submitting.value) return
  emit('update:open', false)
}

async function handleSubmit(): Promise<void> {
  if (submitting.value) return
  const formInstance = formRef.value
  if (!formInstance) return
  try {
    await formInstance.validate()
  } catch {
    return
  }

  const payload: RolePayload = {
    name: form.name.trim(),
    code: isSystem.value && props.role ? props.role.code : form.code.trim(),
    description: form.description.trim(),
    status: statusDisabled.value ? 1 : form.status,
  }

  submitting.value = true
  try {
    const saved = isEdit.value && props.role
      ? await updateRoleApi(props.role.id, payload)
      : await createRoleApi(payload)
    message.success(
      isEdit.value
        ? `角色「${saved.name}」已更新`
        : `角色「${saved.name}」已创建`,
    )
    if (isEdit.value && isSelfRole.value) {
      try {
        await permissionStore.refreshAccess()
      } catch (error) {
        console.warn('[role] 刷新当前登录信息失败：', error)
        message.warning('角色已保存，但当前登录信息刷新失败，请刷新页面后重试')
      }
    }
    emit('update:open', false)
    emit('success', isEdit.value ? 'edit' : 'create')
  } catch (error) {
    // 错误提示由 http 拦截器统一处理，保持弹窗打开以便用户修正
    console.warn('[role] 保存角色失败：', error)
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <a-modal
    :open="open"
    :title="isEdit ? '编辑角色' : '新增角色'"
    :width="580"
    :confirm-loading="submitting"
    :mask-closable="!submitting"
    :closable="!submitting"
    :keyboard="!submitting"
    :destroy-on-close="true"
    :ok-text="isEdit ? '保存修改' : '创建角色'"
    cancel-text="取消操作"
    @ok="handleSubmit"
    @cancel="handleCancel"
  >
    <a-alert
      v-if="alertInfo"
      class="role-form__alert"
      :type="alertInfo.type"
      show-icon
      :message="alertInfo.message"
      :description="alertInfo.description"
    />

    <a-form
      ref="formRef"
      class="role-form"
      :model="form"
      :rules="rules"
      layout="vertical"
      @submit.prevent
    >
      <a-form-item label="角色名称" name="name">
        <a-input
          v-model:value="form.name"
          placeholder="例如：运营管理员"
          :maxlength="20"
          allow-clear
        />
      </a-form-item>

      <a-form-item label="角色编码" name="code" :extra="codeExtra">
        <a-input
          v-model:value="form.code"
          :disabled="isSystem"
          placeholder="例如：operator"
          :maxlength="30"
          autocomplete="off"
          allow-clear
        />
      </a-form-item>

      <a-form-item label="角色描述" name="description">
        <a-textarea
          v-model:value="form.description"
          placeholder="简要说明该角色的职责与权限范围（选填）"
          :rows="3"
          :maxlength="100"
          show-count
        />
      </a-form-item>

      <a-form-item label="状态" name="status" :extra="statusExtra">
        <a-radio-group v-model:value="form.status" :disabled="statusDisabled">
          <a-radio :value="1">启用</a-radio>
          <a-radio :value="0">停用</a-radio>
        </a-radio-group>
      </a-form-item>
    </a-form>
  </a-modal>
</template>

<style scoped lang="less">
.role-form__alert {
  margin-bottom: 16px;
  border-radius: 10px;
}

.role-form :deep(.ant-form-item) {
  margin-bottom: 18px;
}

.role-form :deep(.ant-form-item-label > label) {
  color: var(--app-text, #1f2937);
  font-weight: 500;
}

.role-form :deep(.ant-form-item-extra) {
  margin-top: 4px;
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 12px;
  line-height: 1.5;
}
</style>
