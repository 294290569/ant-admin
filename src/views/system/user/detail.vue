<script setup lang="ts">
import { computed, onMounted, ref, watch, type Component } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { message, Modal } from 'ant-design-vue'
import {
  ApartmentOutlined,
  ArrowLeftOutlined,
  ClockCircleOutlined,
  CopyOutlined,
  EditOutlined,
  IdcardOutlined,
  KeyOutlined,
  LoginOutlined,
  SafetyCertificateOutlined,
  ThunderboltOutlined,
  UserOutlined,
} from '@ant-design/icons-vue'
import PageHeader from '@/components/PageHeader/index.vue'
import UserAvatar from './components/UserAvatar.vue'
import UserFormModal from './components/UserFormModal.vue'
import { getGenderLabel } from './constants'
import { getRoleOptionsApi } from '@/api/role'
import { getUserDetailApi, resetUserPasswordApi } from '@/api/user'
import { useAuthStore } from '@/stores/auth'
import { copyText } from '@/utils/download'
import { formatDateTime, relativeTime } from '@/utils/format'
import type { RoleOption, UserActivity, UserDetail } from '@/types'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const detail = ref<UserDetail | null>(null)
const loading = ref(false)
const loadError = ref('')
const errorKind = ref<'invalid' | 'notFound' | 'error'>('error')
const resetting = ref(false)
const editOpen = ref(false)
const roleOptions = ref<RoleOption[]>([])
const roleOptionsLoading = ref(false)

const rawId = computed(() => {
  const value = route.params.id
  return Array.isArray(value) ? value[0] ?? '' : String(value ?? '')
})
const isValidId = computed(() =>
  /^[1-9]\d*$/.test(rawId.value) && Number.isSafeInteger(Number(rawId.value)),
)

const canEdit = computed(() => authStore.hasPermission('system:user:edit'))
const canReset = computed(() => authStore.hasPermission('system:user:reset'))
const isSelf = computed(
  () => Boolean(detail.value && authStore.user && detail.value.id === authStore.user.id),
)

const errorTitle = computed(() => {
  if (errorKind.value === 'invalid') return '无效的用户编号'
  if (errorKind.value === 'notFound') return '用户不存在或已被删除'
  return '用户信息加载失败'
})

const resultStatus = computed(() => {
  if (errorKind.value === 'invalid') return 'warning'
  if (errorKind.value === 'notFound') return '404'
  return 'error'
})

const headerDescription = computed(() =>
  detail.value
    ? `用户「${detail.value.nickname}」的账号资料与近期动态`
    : '查看用户资料、账号信息与登录操作动态',
)

const activities = computed<UserActivity[]>(() => {
  const list = detail.value?.activities ?? []
  return [...list].sort((a, b) => {
    const left = new Date(a.time).getTime()
    const right = new Date(b.time).getTime()
    return (Number.isNaN(right) ? 0 : right) - (Number.isNaN(left) ? 0 : left)
  })
})

interface ActivityMeta {
  label: string
  color: string
  icon: Component
}

const ACTIVITY_META: Record<UserActivity['type'], ActivityMeta> = {
  login: { label: '登录', color: '#1677ff', icon: LoginOutlined },
  operation: { label: '操作', color: '#8b5cf6', icon: ThunderboltOutlined },
  security: { label: '安全', color: '#0ea5a4', icon: SafetyCertificateOutlined },
}

function getActivityMeta(type: UserActivity['type']): ActivityMeta {
  return ACTIVITY_META[type] || ACTIVITY_META.operation
}

function activityTime(time: string): string {
  const full = formatDateTime(time)
  const relative = relativeTime(time)
  return !relative || relative === full ? full : `${full} · ${relative}`
}

let requestSeq = 0

async function loadDetail(): Promise<void> {
  const seq = ++requestSeq
  if (!isValidId.value) {
    detail.value = null
    loading.value = false
    errorKind.value = 'invalid'
    loadError.value = '用户编号格式不正确，请从用户列表进入详情页。'
    return
  }
  loading.value = true
  loadError.value = ''
  detail.value = null
  try {
    const result = await getUserDetailApi(Number(rawId.value))
    if (seq !== requestSeq) return
    detail.value = result
  } catch (error) {
    if (seq !== requestSeq) return
    const code = (error as { code?: number } | null)?.code
    errorKind.value = code === 404 ? 'notFound' : 'error'
    loadError.value =
      code === 404
        ? '该用户可能已被删除，或编号不存在，请返回用户列表查看。'
        : '请检查网络连接后重试，或稍后再试。'
    console.warn('[user-detail] 加载用户详情失败：', error)
  } finally {
    if (seq === requestSeq) loading.value = false
  }
}

watch(rawId, () => void loadDetail(), { immediate: true })

async function loadRoleOptions(force = false): Promise<void> {
  if (roleOptionsLoading.value) return
  if (!force && roleOptions.value.length) return
  roleOptionsLoading.value = true
  try {
    roleOptions.value = await getRoleOptionsApi()
  } catch (error) {
    console.warn('[user-detail] 角色选项加载失败：', error)
  } finally {
    roleOptionsLoading.value = false
  }
}

function goBack(): void {
  void router.push('/system/user')
}

function openEdit(): void {
  if (!detail.value || !canEdit.value) return
  editOpen.value = true
  void loadRoleOptions(true)
}

async function handleEditSuccess(): Promise<void> {
  await loadDetail()
}

async function copyField(value: string | undefined, label: string): Promise<void> {
  if (!value) return
  try {
    await copyText(value)
    message.success(`${label}已复制`)
  } catch (error) {
    console.warn('[user-detail] 复制失败：', error)
    message.warning('复制失败，请手动选择并复制')
  }
}

function confirmResetPassword(): void {
  const target = detail.value
  if (!target || resetting.value) return
  if (isSelf.value) {
    message.warning('请前往个人中心修改当前登录账号的密码')
    return
  }
  Modal.confirm({
    title: '确认重置密码？',
    content: `将把用户「${target.nickname}（${target.username}）」的登录密码重置为初始密码 123456，用户需使用新密码重新登录。`,
    okText: '确认重置',
    cancelText: '取消操作',
    okType: 'danger',
    async onOk() {
      resetting.value = true
      try {
        const result = await resetUserPasswordApi(target.id)
        message.success(`密码已重置为 ${result?.password || '123456'}`, 5)
      } catch (error) {
        console.warn('[user-detail] 重置密码失败：', error)
        throw error
      } finally {
        resetting.value = false
      }
    },
  })
}

onMounted(() => {
  void loadRoleOptions(false)
})
</script>

<template>
  <div class="user-detail-page">
    <PageHeader
      eyebrow="系统管理 · 用户管理"
      title="用户详情"
      :description="headerDescription"
    >
      <template #extra>
        <a-button @click="goBack">
          <template #icon><ArrowLeftOutlined /></template>
          返回用户列表
        </a-button>
        <template v-if="detail">
          <template v-if="canReset">
            <a-tooltip v-if="isSelf" title="当前登录账号请前往个人中心修改密码">
              <span>
                <a-button disabled>
                  <template #icon><KeyOutlined /></template>
                  重置密码
                </a-button>
              </span>
            </a-tooltip>
            <a-button v-else :loading="resetting" @click="confirmResetPassword">
              <template #icon><KeyOutlined /></template>
              重置密码
            </a-button>
          </template>
          <a-button v-if="canEdit" type="primary" @click="openEdit">
            <template #icon><EditOutlined /></template>
            编辑
          </a-button>
        </template>
      </template>
    </PageHeader>

    <!-- 加载态 -->
    <div v-if="loading" class="detail-skeleton" aria-busy="true" aria-label="正在加载用户详情">
      <div class="detail-card">
        <a-skeleton avatar :active="true" :paragraph="{ rows: 2 }" />
      </div>
      <div class="detail-grid">
        <div class="detail-main">
          <div class="detail-card">
            <a-skeleton :active="true" :paragraph="{ rows: 5 }" />
          </div>
          <div class="detail-card">
            <a-skeleton :active="true" :paragraph="{ rows: 4 }" />
          </div>
        </div>
        <div class="detail-side">
          <div class="detail-card">
            <a-skeleton :active="true" :paragraph="{ rows: 6 }" />
          </div>
        </div>
      </div>
    </div>

    <!-- 错误 / 无效 id -->
    <div v-else-if="loadError" class="detail-card detail-state">
      <a-result :status="resultStatus" :title="errorTitle" :sub-title="loadError">
        <template #extra>
          <a-button type="primary" @click="goBack">
            <template #icon><ArrowLeftOutlined /></template>
            返回用户列表
          </a-button>
          <a-button v-if="errorKind !== 'invalid'" @click="loadDetail">重新加载</a-button>
        </template>
      </a-result>
    </div>

    <!-- 详情内容 -->
    <template v-else-if="detail">
      <section class="profile-card">
        <div class="profile-card__glow" aria-hidden="true"></div>
        <div class="profile-card__main">
          <UserAvatar :name="detail.nickname" :color="detail.avatarColor" :size="76" />
          <div class="profile-card__info">
            <div class="profile-card__title">
              <h2>{{ detail.nickname }}</h2>
              <span class="profile-card__username">@{{ detail.username }}</span>
              <span class="role-pill">{{ detail.roleName || '未分配角色' }}</span>
              <span
                class="status-pill"
                :class="detail.status === 1 ? 'is-enabled' : 'is-disabled'"
              >
                <span class="status-pill__dot" aria-hidden="true" />
                {{ detail.status === 1 ? '启用' : '停用' }}
              </span>
              <span v-if="isSelf" class="current-badge">当前账号</span>
            </div>
            <div class="profile-card__meta">
              <span>
                <ApartmentOutlined />
                {{ detail.department || '未设置部门' }}
              </span>
              <span>
                <IdcardOutlined />
                用户编号 #{{ detail.id }}
              </span>
              <span>
                <ClockCircleOutlined />
                {{ formatDateTime(detail.createdAt) }} 创建
              </span>
            </div>
            <p class="profile-card__remark">
              {{ detail.remark || '该用户暂未填写备注信息。' }}
            </p>
          </div>
        </div>
      </section>

      <div class="detail-grid">
        <div class="detail-main">
          <section class="detail-card">
            <header class="detail-card__header">
              <div class="detail-card__heading">
                <span class="detail-card__icon"><UserOutlined /></span>
                <div>
                  <h3>基本资料</h3>
                  <p>用户的身份信息与联系方式</p>
                </div>
              </div>
            </header>
            <dl class="info-grid">
              <div class="info-item">
                <dt>姓名</dt>
                <dd>{{ detail.nickname }}</dd>
              </div>
              <div class="info-item">
                <dt>性别</dt>
                <dd>{{ getGenderLabel(detail.gender) }}</dd>
              </div>
              <div class="info-item">
                <dt>手机号</dt>
                <dd>
                  <span class="is-mono">{{ detail.phone || '—' }}</span>
                  <a-button
                    v-if="detail.phone"
                    type="text"
                    size="small"
                    class="copy-btn"
                    aria-label="复制手机号"
                    @click="copyField(detail.phone, '手机号')"
                  >
                    <template #icon><CopyOutlined /></template>
                  </a-button>
                </dd>
              </div>
              <div class="info-item">
                <dt>邮箱</dt>
                <dd>
                  <span class="is-mono">{{ detail.email || '—' }}</span>
                  <a-button
                    v-if="detail.email"
                    type="text"
                    size="small"
                    class="copy-btn"
                    aria-label="复制邮箱"
                    @click="copyField(detail.email, '邮箱')"
                  >
                    <template #icon><CopyOutlined /></template>
                  </a-button>
                </dd>
              </div>
              <div class="info-item">
                <dt>所属部门</dt>
                <dd>{{ detail.department || '—' }}</dd>
              </div>
              <div class="info-item">
                <dt>角色</dt>
                <dd>
                  <span class="role-pill">{{ detail.roleName || '未分配角色' }}</span>
                </dd>
              </div>
              <div class="info-item info-item--full">
                <dt>备注</dt>
                <dd>{{ detail.remark || '暂无备注' }}</dd>
              </div>
            </dl>
          </section>

          <section class="detail-card">
            <header class="detail-card__header">
              <div class="detail-card__heading">
                <span class="detail-card__icon"><ClockCircleOutlined /></span>
                <div>
                  <h3>登录与操作动态</h3>
                  <p>最近的登录、操作与安全记录，共 {{ activities.length }} 条</p>
                </div>
              </div>
            </header>
            <a-empty
              v-if="activities.length === 0"
              class="activity-empty"
              description="暂无登录或操作动态"
            />
            <a-timeline v-else class="activity-timeline">
              <a-timeline-item
                v-for="item in activities"
                :key="item.id"
                :color="getActivityMeta(item.type).color"
              >
                <div class="activity-item">
                  <div class="activity-item__head">
                    <span class="activity-item__icon" :class="`is-${item.type}`">
                      <component :is="getActivityMeta(item.type).icon" />
                    </span>
                    <span class="activity-item__title">{{ item.title }}</span>
                    <span class="activity-item__type" :class="`is-${item.type}`">
                      {{ getActivityMeta(item.type).label }}
                    </span>
                    <span class="activity-item__time">{{ activityTime(item.time) }}</span>
                  </div>
                  <p class="activity-item__desc">{{ item.description }}</p>
                </div>
              </a-timeline-item>
            </a-timeline>
          </section>
        </div>

        <div class="detail-side">
          <section class="detail-card">
            <header class="detail-card__header">
              <div class="detail-card__heading">
                <span class="detail-card__icon"><IdcardOutlined /></span>
                <div>
                  <h3>账号信息</h3>
                  <p>登录凭证与关键时间节点</p>
                </div>
              </div>
            </header>
            <div class="account-list">
              <div class="account-row">
                <span class="account-row__label">用户编号</span>
                <span class="account-row__value is-mono">#{{ detail.id }}</span>
              </div>
              <div class="account-row">
                <span class="account-row__label">登录账号</span>
                <span class="account-row__value is-mono">{{ detail.username }}</span>
              </div>
              <div class="account-row">
                <span class="account-row__label">角色</span>
                <span class="account-row__value">
                  <span class="role-pill">{{ detail.roleName || '未分配角色' }}</span>
                </span>
              </div>
              <div class="account-row">
                <span class="account-row__label">账号状态</span>
                <span class="account-row__value">
                  <span
                    class="status-pill"
                    :class="detail.status === 1 ? 'is-enabled' : 'is-disabled'"
                  >
                    <span class="status-pill__dot" aria-hidden="true" />
                    {{ detail.status === 1 ? '启用' : '停用' }}
                  </span>
                </span>
              </div>
              <div class="account-row">
                <span class="account-row__label">创建时间</span>
                <span class="account-row__value">{{ formatDateTime(detail.createdAt) }}</span>
              </div>
              <div class="account-row">
                <span class="account-row__label">最后登录</span>
                <span class="account-row__value">
                  {{ detail.lastLoginAt ? formatDateTime(detail.lastLoginAt) : '尚未登录' }}
                  <span v-if="detail.lastLoginAt" class="account-row__hint">
                    {{ relativeTime(detail.lastLoginAt) }}
                  </span>
                </span>
              </div>
            </div>
          </section>

          <section class="detail-card detail-tip">
            <div class="detail-tip__icon"><SafetyCertificateOutlined /></div>
            <div>
              <h4>账号安全提示</h4>
              <p>
                重置密码后，该用户的登录密码将变为初始密码
                <strong>123456</strong>，请提醒用户首次登录后及时修改。
              </p>
            </div>
          </section>
        </div>
      </div>
    </template>

    <UserFormModal
      v-model:open="editOpen"
      :user="detail"
      :role-options="roleOptions"
      :role-options-loading="roleOptionsLoading"
      @success="handleEditSuccess"
    />
  </div>
</template>

<style scoped lang="less">
.user-detail-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
}

.user-detail-page :deep(.page-header__extra) {
  flex-wrap: wrap;
}

.detail-skeleton {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.detail-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.65fr) minmax(0, 1fr);
  gap: 16px;
  align-items: start;
}

.detail-main,
.detail-side {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
}

.detail-card {
  min-width: 0;
  padding: 20px 22px;
  background: #fff;
  border: 1px solid var(--app-border-light, #eef1f5);
  border-radius: var(--app-radius-card, 14px);
  box-shadow: var(
    --app-shadow-card,
    0 1px 2px rgba(16, 24, 40, 0.03),
    0 6px 20px rgba(15, 23, 42, 0.035)
  );
}

.detail-state {
  padding: 12px 16px;
}

.detail-card__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 18px;
}

.detail-card__heading {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.detail-card__icon {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  color: var(--color-primary, #1677ff);
  font-size: 16px;
  background: color-mix(in srgb, var(--color-primary, #1677ff) 8%, #fff);
  border-radius: 10px;
}

.detail-card__heading h3 {
  margin: 0;
  color: var(--app-text, #1f2937);
  font-size: 15px;
  font-weight: 600;
  line-height: 1.4;
}

.detail-card__heading p {
  margin: 2px 0 0;
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 12px;
  line-height: 1.5;
}

/* ------------------------------ 资料卡 ------------------------------ */
.profile-card {
  position: relative;
  min-width: 0;
  padding: 24px;
  overflow: hidden;
  background: #fff;
  border: 1px solid var(--app-border-light, #eef1f5);
  border-radius: var(--app-radius-card, 14px);
  box-shadow: var(
    --app-shadow-card,
    0 1px 2px rgba(16, 24, 40, 0.03),
    0 6px 20px rgba(15, 23, 42, 0.035)
  );
}

.profile-card::before {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: linear-gradient(
    120deg,
    color-mix(in srgb, var(--color-primary, #1677ff) 9%, #fff) 0%,
    #fff 56%
  );
  content: '';
}

.profile-card__glow {
  position: absolute;
  top: -120px;
  right: -70px;
  width: 280px;
  height: 280px;
  pointer-events: none;
  background: radial-gradient(
    circle,
    color-mix(in srgb, var(--color-primary, #1677ff) 20%, transparent) 0%,
    transparent 70%
  );
}

.profile-card__main {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 20px;
}

.profile-card__info {
  flex: 1;
  min-width: 0;
}

.profile-card__title {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 7px 10px;
}

.profile-card__title h2 {
  margin: 0;
  color: var(--app-text, #101828);
  font-size: 22px;
  font-weight: 700;
  letter-spacing: -0.01em;
  line-height: 1.35;
}

.profile-card__username {
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 13px;
}

.profile-card__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 18px;
  margin-top: 10px;
  color: var(--app-text-secondary, #667085);
  font-size: 13px;
}

.profile-card__meta > span {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.profile-card__meta :deep(.anticon) {
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 13px;
}

.profile-card__remark {
  max-width: 760px;
  margin: 10px 0 0;
  color: var(--app-text-secondary, #667085);
  font-size: 13px;
  line-height: 1.6;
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

.current-badge {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  color: #b54708;
  font-size: 11px;
  font-weight: 600;
  line-height: 18px;
  background: #fffaeb;
  border: 1px solid #fedf89;
  border-radius: 999px;
}

/* ------------------------------ 基本资料 ------------------------------ */
.info-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px 24px;
  margin: 0;
}

.info-item {
  min-width: 0;
}

.info-item dt {
  margin-bottom: 6px;
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 12px;
  font-weight: 500;
  line-height: 1.4;
}

.info-item dd {
  display: flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  margin: 0;
  color: var(--app-text, #1f2937);
  font-size: 13.5px;
  line-height: 1.6;
  word-break: break-word;
}

.info-item dd .is-mono {
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.01em;
}

.info-item--full {
  grid-column: 1 / -1;
}

.copy-btn {
  width: 24px !important;
  height: 24px !important;
  padding: 0 !important;
  color: var(--app-text-tertiary, #98a2b3) !important;
  border-radius: 6px !important;
}

.copy-btn:hover {
  color: var(--color-primary, #1677ff) !important;
  background: color-mix(in srgb, var(--color-primary, #1677ff) 8%, #fff) !important;
}

/* ------------------------------ 账号信息 ------------------------------ */
.account-list {
  display: flex;
  flex-direction: column;
}

.account-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px 16px;
  padding: 11px 0;
  border-bottom: 1px dashed var(--app-border-light, #eef1f5);
}

.account-row:first-child {
  padding-top: 0;
}

.account-row:last-child {
  padding-bottom: 0;
  border-bottom: none;
}

.account-row__label {
  flex: 0 0 auto;
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 13px;
  line-height: 1.6;
}

.account-row__value {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
  min-width: 0;
  color: var(--app-text, #1f2937);
  font-size: 13px;
  line-height: 1.6;
  text-align: right;
  word-break: break-word;
}

.account-row__value.is-mono {
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.01em;
}

.account-row__hint {
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 12px;
}

/* ------------------------------ 活动时间线 ------------------------------ */
.activity-timeline {
  margin: 6px 0 0;
  padding-top: 2px;
}

.activity-timeline :deep(.ant-timeline-item) {
  padding-bottom: 22px;
}

.activity-timeline :deep(.ant-timeline-item:last-child) {
  padding-bottom: 0;
}

.activity-timeline :deep(.ant-timeline-item-tail) {
  border-inline-start-color: var(--app-border-light, #eef1f5);
}

.activity-timeline :deep(.ant-timeline-item-content) {
  margin-inline-start: 22px;
}

.activity-item {
  min-width: 0;
}

.activity-item__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px 8px;
}

.activity-item__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  font-size: 11px;
  border-radius: 7px;
}

.activity-item__icon.is-login {
  color: #1677ff;
  background: #eff6ff;
}

.activity-item__icon.is-operation {
  color: #7c3aed;
  background: #f5f3ff;
}

.activity-item__icon.is-security {
  color: #0f766e;
  background: #f0fdfa;
}

.activity-item__title {
  color: var(--app-text, #1f2937);
  font-size: 13.5px;
  font-weight: 600;
  line-height: 1.5;
}

.activity-item__type {
  padding: 1px 7px;
  font-size: 11px;
  font-weight: 500;
  line-height: 17px;
  border-radius: 999px;
}

.activity-item__type.is-login {
  color: #1677ff;
  background: #eff6ff;
}

.activity-item__type.is-operation {
  color: #7c3aed;
  background: #f5f3ff;
}

.activity-item__type.is-security {
  color: #0f766e;
  background: #f0fdfa;
}

.activity-item__time {
  margin-left: auto;
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  line-height: 1.6;
}

.activity-item__desc {
  margin: 6px 0 0;
  color: var(--app-text-secondary, #667085);
  font-size: 13px;
  line-height: 1.65;
}

.activity-empty {
  margin: 8px 0 12px;
}

/* ------------------------------ 安全提示 ------------------------------ */
.detail-tip {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  background: color-mix(in srgb, var(--color-primary, #1677ff) 4%, #fff);
}

.detail-tip__icon {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  color: #0f766e;
  font-size: 15px;
  background: #f0fdfa;
  border-radius: 9px;
}

.detail-tip h4 {
  margin: 1px 0 4px;
  color: var(--app-text, #1f2937);
  font-size: 13.5px;
  font-weight: 600;
}

.detail-tip p {
  margin: 0;
  color: var(--app-text-secondary, #667085);
  font-size: 12.5px;
  line-height: 1.7;
}

.detail-tip p strong {
  color: var(--app-text, #1f2937);
  font-variant-numeric: tabular-nums;
}

@media (max-width: 991px) {
  .detail-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 640px) {
  .profile-card {
    padding: 18px;
  }

  .detail-card {
    padding: 16px;
  }

  .profile-card__main {
    align-items: flex-start;
    gap: 14px;
  }

  .profile-card__title h2 {
    font-size: 20px;
  }

  .info-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 14px;
  }

  .account-row {
    flex-direction: column;
    gap: 2px;
  }

  .account-row__value {
    justify-content: flex-start;
    text-align: left;
  }

  .activity-item__time {
    flex-basis: 100%;
    margin-left: 0;
  }
}
</style>
