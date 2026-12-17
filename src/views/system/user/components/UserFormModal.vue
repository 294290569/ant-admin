<script setup lang="ts">
import { computed, nextTick, reactive, ref, watch } from 'vue'
import { message, type FormInstance } from 'ant-design-vue'
import type { Rule } from 'ant-design-vue/es/form'
import { LockOutlined, UserOutlined } from '@ant-design/icons-vue'
import { createUserApi, updateUserApi } from '@/api/user'
import { useAuthStore } from '@/stores/auth'
import { DEPARTMENT_OPTIONS } from '@/config/app'
import { GENDER_OPTIONS } from '../constants'
import type { Gender, RoleOption, UserItem, UserPayload } from '@/types'

const props = withDefaults(
  defineProps<{
    open: boolean
    user?: UserItem | null
    roleOptions?: RoleOption[]
    roleOptionsLoading?: boolean
  }>(),
  {
    user: null,
    roleOptions: () => [],
    roleOptionsLoading: false,
  },
)

const emit = defineEmits<{
  (e: 'update:open', open: boolean): void
  (e: 'success', mode: 'create' | 'edit'): void
}>()

interface UserFormState {
  username: string
  nickname: string
  gender: Gender
  phone: string
  email: string
  department?: string
  roleId?: number
  status: 0 | 1
  password: string
  remark: string
}

function createInitialState(): UserFormState {
  return {
    username: '',
    nickname: '',
    gender: 'unknown',
    phone: '',
    email: '',
    department: undefined,
    roleId: undefined,
    status: 1,
    password: '',
    remark: '',
  }
}

const authStore = useAuthStore()
const formRef = ref<FormInstance>()
const form = reactive<UserFormState>(createInitialState())
const submitting = ref(false)

const isEdit = computed(() => Boolean(props.user))
const isSelfUser = computed(
  () => Boolean(isEdit.value && props.user && authStore.user && props.user.id === authStore.user.id),
)

const roleSelectOptions = computed(() => {
  const options = props.roleOptions.map((role) => ({
    label: role.label,
    value: role.value,
    disabled: role.disabled,
  }))
  const current = props.user
  if (current && !options.some((option) => option.value === current.roleId)) {
    options.unshift({
      label: current.roleName || `角色 #${current.roleId}`,
      value: current.roleId,
      disabled: false,
    })
  }
  return options
})

const departmentSelectOptions = computed(() => {
  const options = DEPARTMENT_OPTIONS.map((department) => ({
    label: department,
    value: department,
  }))
  const current = props.user?.department
  if (current && !options.some((option) => option.value === current)) {
    options.unshift({ label: current, value: current })
  }
  return options
})

const rules: Record<string, Rule[]> = {
  username: [
    {
      required: true,
      trigger: 'blur',
      validator: async (_rule, value) => {
        const text = String(value ?? '').trim()
        if (!text) throw new Error('请输入登录账号')
        if (!/^[a-zA-Z][a-zA-Z0-9_]{2,19}$/.test(text)) {
          throw new Error('账号需以字母开头，由 3-20 位字母、数字或下划线组成')
        }
      },
    },
  ],
  nickname: [
    {
      required: true,
      trigger: 'blur',
      validator: async (_rule, value) => {
        const text = String(value ?? '').trim()
        if (!text) throw new Error('请输入姓名')
        if (text.length < 2 || text.length > 20) throw new Error('姓名长度需为 2-20 个字符')
      },
    },
  ],
  gender: [{ required: true, message: '请选择性别', trigger: 'change' }],
  phone: [
    {
      required: true,
      trigger: 'blur',
      validator: async (_rule, value) => {
        const text = String(value ?? '').trim()
        if (!text) throw new Error('请输入手机号')
        if (!/^1[3-9]\d{9}$/.test(text)) throw new Error('请输入正确的 11 位手机号')
      },
    },
  ],
  email: [
    {
      required: true,
      trigger: 'blur',
      validator: async (_rule, value) => {
        const text = String(value ?? '').trim()
        if (!text) throw new Error('请输入邮箱')
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) throw new Error('请输入正确的邮箱地址')
      },
    },
  ],
  department: [{ required: true, message: '请选择所属部门', trigger: 'change' }],
  roleId: [{ required: true, message: '请选择角色', trigger: 'change' }],
  password: [
    {
      required: true,
      trigger: 'blur',
      validator: async (_rule, value) => {
        if (isEdit.value) return
        const text = String(value ?? '')
        if (!text) throw new Error('请设置初始密码')
        if (text.trim().length < 6 || text.trim().length > 20) {
          throw new Error('密码长度需为 6-20 位')
        }
      },
    },
  ],
  remark: [{ max: 200, message: '备注不能超过 200 个字符', trigger: 'blur' }],
}

function fillForm(): void {
  Object.assign(form, createInitialState())
  const user = props.user
  if (!user) return
  form.username = user.username
  form.nickname = user.nickname
  form.gender = user.gender
  form.phone = user.phone
  form.email = user.email
  form.department = user.department || undefined
  form.roleId = user.roleId
  form.status = user.id === authStore.user?.id ? 1 : user.status
  form.remark = user.remark || ''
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

  const self = isSelfUser.value
  const payload: UserPayload = {
    username: form.username.trim(),
    nickname: form.nickname.trim(),
    gender: form.gender,
    phone: form.phone.trim(),
    email: form.email.trim(),
    department: form.department || '',
    roleId: self && props.user ? props.user.roleId : (form.roleId as number),
    status: self ? 1 : form.status,
    remark: form.remark.trim() || undefined,
  }
  if (!isEdit.value) payload.password = form.password

  submitting.value = true
  try {
    const saved = isEdit.value && props.user
      ? await updateUserApi(props.user.id, payload)
      : await createUserApi(payload)
    if (self) {
      try {
        await authStore.fetchUserInfo()
      } catch (error) {
        console.warn('[user] 刷新当前登录用户信息失败：', error)
      }
    }
    message.success(
      isEdit.value
        ? `用户「${saved.nickname}」已更新`
        : `用户「${saved.nickname}」已创建`,
    )
    emit('update:open', false)
    emit('success', isEdit.value ? 'edit' : 'create')
  } catch (error) {
    // 错误提示由 http 拦截器统一处理，保持弹窗打开以便用户修正
    console.warn('[user] 保存用户失败：', error)
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <a-modal
    :open="open"
    :title="isEdit ? '编辑用户' : '新增用户'"
    :width="680"
    :confirm-loading="submitting"
    :mask-closable="!submitting"
    :closable="!submitting"
    :keyboard="!submitting"
    :destroy-on-close="true"
    :ok-text="isEdit ? '保存修改' : '创建用户'"
    cancel-text="取消操作"
    @ok="handleSubmit"
    @cancel="handleCancel"
  >
    <a-alert
      v-if="isSelfUser"
      class="user-form__alert"
      type="info"
      show-icon
      message="正在编辑当前登录账号"
      description="根据安全限制，不能修改当前登录账号的角色，也不能停用该账号。"
    />

    <a-form
      ref="formRef"
      class="user-form"
      :model="form"
      :rules="rules"
      layout="vertical"
      @submit.prevent
    >
      <a-row :gutter="16">
        <a-col :xs="24" :sm="12">
          <a-form-item label="登录账号" name="username">
            <a-input
              v-model:value="form.username"
              placeholder="字母开头，3-20 位字母、数字或下划线"
              :maxlength="20"
              autocomplete="off"
              allow-clear
            >
              <template #prefix><UserOutlined /></template>
            </a-input>
          </a-form-item>
        </a-col>
        <a-col :xs="24" :sm="12">
          <a-form-item label="姓名" name="nickname">
            <a-input
              v-model:value="form.nickname"
              placeholder="请输入姓名"
              :maxlength="20"
              allow-clear
            />
          </a-form-item>
        </a-col>
      </a-row>

      <a-row :gutter="16">
        <a-col :xs="24" :sm="12">
          <a-form-item label="性别" name="gender">
            <a-select
              v-model:value="form.gender"
              :options="GENDER_OPTIONS"
              placeholder="请选择性别"
            />
          </a-form-item>
        </a-col>
        <a-col :xs="24" :sm="12">
          <a-form-item label="手机号" name="phone">
            <a-input
              v-model:value="form.phone"
              placeholder="请输入 11 位手机号"
              :maxlength="11"
              autocomplete="off"
              allow-clear
            />
          </a-form-item>
        </a-col>
      </a-row>

      <a-row :gutter="16">
        <a-col :xs="24" :sm="12">
          <a-form-item label="邮箱" name="email">
            <a-input
              v-model:value="form.email"
              placeholder="请输入邮箱地址"
              :maxlength="80"
              autocomplete="off"
              allow-clear
            />
          </a-form-item>
        </a-col>
        <a-col :xs="24" :sm="12">
          <a-form-item label="所属部门" name="department">
            <a-select
              v-model:value="form.department"
              :options="departmentSelectOptions"
              placeholder="请选择所属部门"
              show-search
              option-filter-prop="label"
            />
          </a-form-item>
        </a-col>
      </a-row>

      <a-row :gutter="16">
        <a-col :xs="24" :sm="12">
          <a-form-item
            label="角色"
            name="roleId"
            :extra="isSelfUser ? '不能修改当前登录账号的角色' : undefined"
          >
            <a-select
              v-model:value="form.roleId"
              :options="roleSelectOptions"
              :loading="roleOptionsLoading"
              :disabled="isSelfUser"
              placeholder="请选择角色"
              show-search
              option-filter-prop="label"
              :not-found-content="roleOptionsLoading ? '正在加载角色...' : '暂无可选角色，请稍后重试'"
            />
          </a-form-item>
        </a-col>
        <a-col :xs="24" :sm="12">
          <a-form-item
            label="状态"
            name="status"
            :extra="isSelfUser ? '不能停用当前登录账号' : undefined"
          >
            <a-radio-group v-model:value="form.status" :disabled="isSelfUser">
              <a-radio :value="1">启用</a-radio>
              <a-radio :value="0">停用</a-radio>
            </a-radio-group>
          </a-form-item>
        </a-col>
      </a-row>

      <a-form-item v-if="!isEdit" label="初始密码" name="password">
        <a-input-password
          v-model:value="form.password"
          placeholder="请设置 6-20 位初始密码"
          :maxlength="20"
          autocomplete="new-password"
        >
          <template #prefix><LockOutlined /></template>
        </a-input-password>
      </a-form-item>

      <a-form-item label="备注" name="remark">
        <a-textarea
          v-model:value="form.remark"
          placeholder="选填，可填写岗位职责或其他补充说明"
          :rows="3"
          :maxlength="200"
          show-count
        />
      </a-form-item>
    </a-form>
  </a-modal>
</template>

<style scoped lang="less">
.user-form__alert {
  margin-bottom: 16px;
  border-radius: 10px;
}

.user-form :deep(.ant-form-item) {
  margin-bottom: 16px;
}

.user-form :deep(.ant-form-item-label > label) {
  color: var(--app-text, #1f2937);
  font-weight: 500;
}

.user-form :deep(.ant-form-item-extra) {
  margin-top: 4px;
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 12px;
  line-height: 1.5;
}

.user-form :deep(.ant-input-prefix) {
  color: var(--app-text-tertiary, #98a2b3);
}
</style>
