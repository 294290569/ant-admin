<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { message, type FormInstance } from 'ant-design-vue'
import {
  BankOutlined,
  ClockCircleOutlined,
  IdcardOutlined,
  LockOutlined,
  MailOutlined,
  PhoneOutlined,
  SafetyCertificateOutlined,
  UserOutlined,
} from '@ant-design/icons-vue'
import PageHeader from '@/components/PageHeader/index.vue'
import { useAuthStore } from '@/stores/auth'
import type { Gender } from '@/types'
import { formatDateTime, getInitial } from '@/utils/format'

const authStore = useAuthStore()
const activeTab = ref('basic')
const basicFormRef = ref<FormInstance>()
const passwordFormRef = ref<FormInstance>()
const savingProfile = ref(false)
const savingPassword = ref(false)

const user = computed(() => authStore.user)

interface BasicForm {
  nickname: string
  gender: Gender
  phone: string
  email: string
  department: string
  remark: string
}

interface PasswordForm {
  oldPassword: string
  newPassword: string
  confirmPassword: string
}

const basicForm = reactive<BasicForm>({
  nickname: '',
  gender: 'unknown',
  phone: '',
  email: '',
  department: '',
  remark: '',
})

const passwordForm = reactive<PasswordForm>({
  oldPassword: '',
  newPassword: '',
  confirmPassword: '',
})

function syncBasicForm(): void {
  const current = authStore.user
  if (!current) return
  basicForm.nickname = current.nickname
  basicForm.gender = current.gender
  basicForm.phone = current.phone
  basicForm.email = current.email
  basicForm.department = current.department
  basicForm.remark = current.remark || ''
}

watch(
  () => authStore.user,
  () => syncBasicForm(),
  { immediate: true },
)

const basicRules: Record<string, any> = {
  nickname: [
    { required: true, message: '请输入姓名', trigger: 'blur' },
    { min: 2, max: 20, message: '姓名长度需为 2-20 个字符', trigger: 'blur' },
  ],
  phone: [
    { required: true, message: '请输入手机号', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的 11 位手机号', trigger: 'blur' },
  ],
  email: [
    { required: true, message: '请输入邮箱地址', trigger: 'blur' },
    { type: 'email', message: '请输入正确的邮箱地址', trigger: 'blur' },
  ],
  remark: [{ max: 200, message: '个人简介不能超过 200 个字符', trigger: 'blur' }],
}

const passwordRules: Record<string, any> = {
  oldPassword: [{ required: true, message: '请输入当前密码', trigger: 'blur' }],
  newPassword: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 6, max: 20, message: '新密码长度需为 6-20 位', trigger: 'blur' },
  ],
  confirmPassword: [
    { required: true, message: '请再次输入新密码', trigger: 'blur' },
    {
      validator: async (_rule: unknown, value: string) => {
        if (!value) return Promise.resolve()
        if (value !== passwordForm.newPassword) {
          return Promise.reject(new Error('两次输入的新密码不一致'))
        }
        return Promise.resolve()
      },
      trigger: 'blur',
    },
  ],
}

async function submitBasic(): Promise<void> {
  try {
    await basicFormRef.value?.validate()
  } catch {
    return
  }
  savingProfile.value = true
  try {
    await authStore.updateProfile({
      nickname: basicForm.nickname.trim(),
      gender: basicForm.gender,
      phone: basicForm.phone.trim(),
      email: basicForm.email.trim(),
      remark: basicForm.remark.trim(),
    })
    message.success('个人资料已更新')
  } catch (error) {
    console.warn('[profile] 更新资料失败：', error)
  } finally {
    savingProfile.value = false
  }
}

function resetBasic(): void {
  syncBasicForm()
  basicFormRef.value?.clearValidate()
}

async function submitPassword(): Promise<void> {
  try {
    await passwordFormRef.value?.validate()
  } catch {
    return
  }
  savingPassword.value = true
  try {
    await authStore.changePassword({
      oldPassword: passwordForm.oldPassword,
      newPassword: passwordForm.newPassword,
    })
    message.success('密码修改成功，请妥善保管新密码')
    passwordForm.oldPassword = ''
    passwordForm.newPassword = ''
    passwordForm.confirmPassword = ''
    passwordFormRef.value?.clearValidate()
  } catch (error) {
    console.warn('[profile] 修改密码失败：', error)
  } finally {
    savingPassword.value = false
  }
}

const roleLabel = computed(() => user.value?.roleName || '成员')
const permissionSummary = computed(() => {
  if (authStore.permissions.includes('*:*:*')) return '全部菜单与按钮权限'
  return `已授权 ${authStore.permissions.length} 项功能权限`
})

const genderLabels: Record<Gender, string> = {
  male: '男',
  female: '女',
  unknown: '保密',
}

const genderOptions = computed(() =>
  Object.entries(genderLabels).map(([value, label]) => ({ value, label })),
)

function resetPasswordForm(): void {
  passwordForm.oldPassword = ''
  passwordForm.newPassword = ''
  passwordForm.confirmPassword = ''
  passwordFormRef.value?.clearValidate()
}
</script>

<template>
  <div class="page profile-page">
    <PageHeader title="个人中心" description="管理个人资料、查看账号信息与维护登录安全" />

    <div v-if="user" class="profile-grid">
      <div class="profile-main">
        <section class="profile-hero panel">
          <div class="profile-hero__cover">
            <span class="profile-hero__orb profile-hero__orb--one" />
            <span class="profile-hero__orb profile-hero__orb--two" />
            <span class="profile-hero__grid" />
          </div>
          <div class="profile-hero__body">
            <div class="profile-hero__avatar-wrap">
              <a-avatar
                :size="88"
                :style="{ backgroundColor: user.avatarColor || '#1677ff' }"
                class="profile-hero__avatar"
              >
                {{ getInitial(user.nickname) }}
              </a-avatar>
              <span class="profile-hero__online" title="账号状态正常" />
            </div>
            <div class="profile-hero__info">
              <div class="profile-hero__name-row">
                <h2 class="profile-hero__name">{{ user.nickname }}</h2>
                <span class="profile-hero__role">
                  <SafetyCertificateOutlined /> {{ roleLabel }}
                </span>
                <span class="profile-hero__status">
                  <i /> 正常
                </span>
              </div>
              <p class="profile-hero__account">@{{ user.username }}</p>
              <p class="profile-hero__bio">{{ user.remark || '这个人很低调，还没有填写个人简介。' }}</p>
              <div class="profile-hero__tags">
                <span class="profile-chip"><BankOutlined /> {{ user.department }}</span>
                <span class="profile-chip"><MailOutlined /> {{ user.email }}</span>
                <span class="profile-chip"><PhoneOutlined /> {{ user.phone }}</span>
              </div>
            </div>
          </div>
        </section>

        <section class="profile-form-card panel">
          <a-tabs v-model:active-key="activeTab" class="profile-tabs">
            <a-tab-pane key="basic" tab="基本资料">
              <div class="profile-tab-intro">
                <h3>基本资料</h3>
                <p>这些信息会展示在团队成员与协作记录中，修改后将实时生效。</p>
              </div>
              <a-form
                ref="basicFormRef"
                :model="basicForm"
                :rules="basicRules"
                layout="vertical"
                class="profile-form"
                @submit.prevent="submitBasic"
              >
                <div class="form-grid">
                  <a-form-item label="登录账号" name="username">
                    <a-input :value="user.username" disabled>
                      <template #prefix><UserOutlined /></template>
                    </a-input>
                    <div class="field-hint">登录账号由管理员分配，不支持自行修改</div>
                  </a-form-item>
                  <a-form-item label="姓名" name="nickname">
                    <a-input v-model:value="basicForm.nickname" placeholder="请输入姓名" :maxlength="20" />
                  </a-form-item>
                  <a-form-item label="性别" name="gender">
                    <a-select v-model:value="basicForm.gender" :options="genderOptions" />
                  </a-form-item>
                  <a-form-item label="所属部门" name="department">
                    <a-input :value="user.department" disabled>
                      <template #prefix><BankOutlined /></template>
                    </a-input>
                    <div class="field-hint">如需调整部门，请联系系统管理员</div>
                  </a-form-item>
                  <a-form-item label="手机号" name="phone">
                    <a-input v-model:value="basicForm.phone" placeholder="请输入 11 位手机号" :maxlength="11">
                      <template #prefix><PhoneOutlined /></template>
                    </a-input>
                  </a-form-item>
                  <a-form-item label="邮箱" name="email">
                    <a-input v-model:value="basicForm.email" placeholder="请输入常用邮箱">
                      <template #prefix><MailOutlined /></template>
                    </a-input>
                  </a-form-item>
                </div>
                <a-form-item label="个人简介" name="remark">
                  <a-textarea
                    v-model:value="basicForm.remark"
                    :rows="3"
                    :maxlength="200"
                    show-count
                    placeholder="简单介绍一下自己，例如负责的业务方向与协作方式"
                  />
                </a-form-item>
                <div class="form-actions">
                  <a-button @click="resetBasic">重置</a-button>
                  <a-button type="primary" :loading="savingProfile" @click="submitBasic">
                    保存修改
                  </a-button>
                </div>
              </a-form>
            </a-tab-pane>

            <a-tab-pane key="security" tab="安全设置">
              <div class="profile-tab-intro">
                <h3>修改登录密码</h3>
                <p>建议定期更新密码，并避免与其他网站使用相同密码。修改后当前登录态仍然有效。</p>
              </div>
              <div class="security-tip">
                <span class="security-tip__icon"><LockOutlined /></span>
                <div>
                  <div class="security-tip__title">密码安全建议</div>
                  <div class="security-tip__desc">使用 6-20 位字符，建议混合大小写字母、数字与符号，不要向他人透露验证信息。</div>
                </div>
              </div>
              <a-form
                ref="passwordFormRef"
                :model="passwordForm"
                :rules="passwordRules"
                layout="vertical"
                class="profile-form password-form"
                @submit.prevent="submitPassword"
              >
                <a-form-item label="当前密码" name="oldPassword">
                  <a-input-password
                    v-model:value="passwordForm.oldPassword"
                    placeholder="请输入当前使用的密码"
                    autocomplete="current-password"
                  />
                </a-form-item>
                <a-form-item label="新密码" name="newPassword">
                  <a-input-password
                    v-model:value="passwordForm.newPassword"
                    placeholder="请输入 6-20 位新密码"
                    autocomplete="new-password"
                  />
                </a-form-item>
                <a-form-item label="确认新密码" name="confirmPassword">
                  <a-input-password
                    v-model:value="passwordForm.confirmPassword"
                    placeholder="请再次输入新密码"
                    autocomplete="new-password"
                  />
                </a-form-item>
                <div class="form-actions">
                  <a-button @click="resetPasswordForm">清空</a-button>
                  <a-button type="primary" :loading="savingPassword" @click="submitPassword">
                    确认修改密码
                  </a-button>
                </div>
              </a-form>
            </a-tab-pane>
          </a-tabs>
        </section>
      </div>

      <aside class="profile-side">
        <section class="profile-side-card panel">
          <div class="side-card__head">
            <span class="side-card__icon"><IdcardOutlined /></span>
            <div>
              <h3>账号信息</h3>
              <p>当前登录账号的基础档案</p>
            </div>
          </div>
          <div class="account-list">
            <div class="account-row">
              <span class="account-row__label">登录账号</span>
              <span class="account-row__value mono">{{ user.username }}</span>
            </div>
            <div class="account-row">
              <span class="account-row__label">所属角色</span>
              <span class="account-row__value">
                <a-tag color="blue">{{ roleLabel }}</a-tag>
              </span>
            </div>
            <div class="account-row">
              <span class="account-row__label">所属部门</span>
              <span class="account-row__value">{{ user.department }}</span>
            </div>
            <div class="account-row">
              <span class="account-row__label">账号状态</span>
              <span class="account-row__value">
                <span class="status-ok"><i /> 正常使用</span>
              </span>
            </div>
            <div class="account-row">
              <span class="account-row__label">创建时间</span>
              <span class="account-row__value">{{ formatDateTime(user.createdAt) }}</span>
            </div>
            <div class="account-row">
              <span class="account-row__label">最近登录</span>
              <span class="account-row__value">{{ formatDateTime(user.lastLoginAt) }}</span>
            </div>
          </div>
        </section>

        <section class="profile-side-card panel">
          <div class="side-card__head">
            <span class="side-card__icon"><SafetyCertificateOutlined /></span>
            <div>
              <h3>角色与权限</h3>
              <p>当前账号可访问的功能范围</p>
            </div>
          </div>
          <div class="permission-box">
            <div class="permission-box__main">
              <span class="permission-box__icon"><SafetyCertificateOutlined /></span>
              <div>
                <div class="permission-box__name">{{ roleLabel }}</div>
                <div class="permission-box__desc">{{ permissionSummary }}</div>
              </div>
            </div>
            <div class="permission-box__tags">
              <a-tag v-for="role in authStore.roles" :key="role" color="blue">{{ role }}</a-tag>
              <a-tag v-if="authStore.isSuperAdmin" color="gold">super-admin</a-tag>
            </div>
          </div>
          <p class="permission-tip">
            <ClockCircleOutlined /> 权限由管理员在「角色管理」中统一配置，变更后重新登录即可生效。
          </p>
        </section>
      </aside>
    </div>

    <div v-else class="profile-loading panel">
      <a-skeleton active :paragraph="{ rows: 6 }" />
    </div>
  </div>
</template>

<style scoped lang="less">
.profile-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 318px;
  gap: 18px;
  align-items: start;
}

.profile-main,
.profile-side {
  display: flex;
  flex-direction: column;
  gap: 18px;
  min-width: 0;
}

.profile-hero {
  position: relative;
  overflow: hidden;
}

.profile-hero__cover {
  position: relative;
  height: 122px;
  overflow: hidden;
  background:
    radial-gradient(320px 180px at 82% 24%, rgba(126, 179, 255, 0.58), transparent 70%),
    linear-gradient(118deg, #0e2c61 0%, #154ba3 45%, #1e6ce8 100%);
}

.profile-hero__grid {
  position: absolute;
  inset: 0;
  opacity: 0.38;
  background-image:
    linear-gradient(rgba(255, 255, 255, 0.09) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.09) 1px, transparent 1px);
  background-size: 26px 26px;
  mask-image: linear-gradient(110deg, transparent 18%, #000 82%);
}

.profile-hero__orb {
  position: absolute;
  border-radius: 50%;
  filter: blur(2px);
  pointer-events: none;
}

.profile-hero__orb--one {
  top: -68px;
  right: 16%;
  width: 182px;
  height: 182px;
  background: rgba(255, 255, 255, 0.13);
  border: 1px solid rgba(255, 255, 255, 0.2);
}

.profile-hero__orb--two {
  right: 4%;
  bottom: -82px;
  width: 140px;
  height: 140px;
  background: rgba(122, 196, 255, 0.24);
}

.profile-hero__body {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: 18px;
  padding: 0 24px 22px;
}

.profile-hero__avatar-wrap {
  position: relative;
  flex: 0 0 auto;
  margin-top: -42px;
}

.profile-hero__avatar {
  font-size: 32px;
  font-weight: 700;
  border: 4px solid #fff;
  box-shadow: 0 10px 24px rgba(15, 23, 42, 0.18);
}

.profile-hero__online {
  position: absolute;
  right: 6px;
  bottom: 8px;
  width: 15px;
  height: 15px;
  background: #22c55e;
  border: 3px solid #fff;
  border-radius: 50%;
}

.profile-hero__info {
  flex: 1;
  min-width: 0;
  padding-top: 14px;
}

.profile-hero__name-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.profile-hero__name {
  margin: 0;
  color: var(--app-text-strong, #101828);
  font-size: 21px;
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.35;
}

.profile-hero__role,
.profile-hero__status {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  font-size: 11px;
  font-weight: 600;
  line-height: 19px;
  border-radius: 999px;
}

.profile-hero__role {
  color: var(--color-primary, #1677ff);
  background: rgba(var(--primary-rgb), 0.08);
}

.profile-hero__status {
  color: #15803d;
  background: #ecfdf3;
}

.profile-hero__status i,
.status-ok i {
  display: inline-block;
  width: 5px;
  height: 5px;
  background: #22c55e;
  border-radius: 50%;
}

.profile-hero__account {
  margin: 3px 0 0;
  color: #98a2b3;
  font-size: 12px;
}

.profile-hero__bio {
  max-width: 620px;
  margin: 7px 0 10px;
  color: #667085;
  font-size: 12.5px;
  line-height: 1.65;
}

.profile-hero__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 7px 14px;
}

.profile-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: #667085;
  font-size: 12px;
}

.profile-chip :deep(.anticon) {
  color: #98a2b3;
  font-size: 12px;
}

.profile-form-card {
  padding: 8px 22px 22px;
}

.profile-tabs :deep(.ant-tabs-nav) {
  margin-bottom: 20px;
}

.profile-tabs :deep(.ant-tabs-tab) {
  padding: 12px 2px;
  font-size: 14px;
  font-weight: 500;
}

.profile-tab-intro {
  margin-bottom: 18px;
}

.profile-tab-intro h3 {
  margin: 0;
  color: #101828;
  font-size: 15px;
  font-weight: 700;
}

.profile-tab-intro p {
  margin: 4px 0 0;
  color: #98a2b3;
  font-size: 12px;
  line-height: 1.65;
}

.profile-form {
  max-width: 760px;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 18px;
}

.field-hint {
  margin-top: 4px;
  color: #98a2b3;
  font-size: 11px;
  line-height: 1.4;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding-top: 4px;
}

.security-tip {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  max-width: 760px;
  margin-bottom: 18px;
  padding: 12px 14px;
  background: color-mix(in srgb, var(--color-primary, #1677ff) 4%, #fff);
  border: 1px solid color-mix(in srgb, var(--color-primary, #1677ff) 14%, #fff);
  border-radius: 10px;
}

.security-tip__icon {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  color: var(--color-primary, #1677ff);
  font-size: 13px;
  background: rgba(var(--primary-rgb), 0.09);
  border-radius: 8px;
}

.security-tip__title {
  color: #344054;
  font-size: 12.5px;
  font-weight: 600;
}

.security-tip__desc {
  margin-top: 2px;
  color: #667085;
  font-size: 11.5px;
  line-height: 1.65;
}

.password-form {
  max-width: 420px;
}

.profile-side-card {
  padding: 20px;
}

.side-card__head {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
}

.side-card__icon {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  color: var(--color-primary, #1677ff);
  font-size: 16px;
  background: rgba(var(--primary-rgb), 0.08);
  border-radius: 10px;
}

.side-card__head h3 {
  margin: 0;
  color: #101828;
  font-size: 14px;
  font-weight: 700;
  line-height: 1.4;
}

.side-card__head p {
  margin: 2px 0 0;
  color: #98a2b3;
  font-size: 11px;
}

.account-list {
  display: flex;
  flex-direction: column;
}

.account-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 40px;
  border-bottom: 1px dashed #f0f2f5;
}

.account-row:last-child {
  border-bottom: 0;
}

.account-row__label {
  flex: 0 0 auto;
  color: #98a2b3;
  font-size: 12px;
}

.account-row__value {
  overflow: hidden;
  color: #344054;
  font-size: 12.5px;
  font-weight: 500;
  text-align: right;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.account-row__value :deep(.ant-tag) {
  margin-inline-end: 0;
  border-radius: 6px;
  font-size: 11px;
}

.status-ok {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: #15803d;
  font-size: 12px;
}

.permission-box {
  padding: 12px;
  background: #f8fafc;
  border: 1px solid var(--app-border-light, #eef1f5);
  border-radius: 11px;
}

.permission-box__main {
  display: flex;
  align-items: center;
  gap: 9px;
}

.permission-box__icon {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  color: var(--color-primary, #1677ff);
  font-size: 15px;
  background: #fff;
  border: 1px solid var(--app-border-light, #eef1f5);
  border-radius: 9px;
}

.permission-box__name {
  color: #344054;
  font-size: 12.5px;
  font-weight: 600;
}

.permission-box__desc {
  margin-top: 1px;
  color: #98a2b3;
  font-size: 11px;
}

.permission-box__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px dashed #e8edf3;
}

.permission-box__tags :deep(.ant-tag) {
  margin-inline-end: 0;
  border-radius: 6px;
  font-size: 10.5px;
}

.permission-tip {
  display: flex;
  align-items: flex-start;
  gap: 5px;
  margin: 12px 0 0;
  color: #98a2b3;
  font-size: 11px;
  line-height: 1.65;
}

.permission-tip :deep(.anticon) {
  margin-top: 2px;
}

.profile-loading {
  padding: 28px;
}

@media (max-width: 1180px) {
  .profile-grid {
    grid-template-columns: minmax(0, 1fr) 286px;
  }
}

@media (max-width: 1020px) {
  .profile-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .profile-side {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 767px) {
  .profile-hero__body {
    flex-direction: column;
    gap: 8px;
    padding: 0 16px 18px;
  }

  .profile-hero__info {
    padding-top: 0;
  }

  .profile-form-card {
    padding: 6px 16px 18px;
  }

  .form-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .profile-side {
    display: flex;
  }
}
</style>
