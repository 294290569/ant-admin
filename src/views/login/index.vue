<script setup lang="ts">
import type { Component } from 'vue'
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import type { FormInstance } from 'ant-design-vue'
import type { Rule } from 'ant-design-vue/es/form'
import {
  ArrowRightOutlined,
  CheckOutlined,
  CrownOutlined,
  EyeOutlined,
  LockOutlined,
  SafetyCertificateOutlined,
  ThunderboltOutlined,
  UserOutlined,
} from '@ant-design/icons-vue'
import BrandLogo from '@/components/BrandLogo/index.vue'
import {
  APP_NAME,
  APP_SUBTITLE,
  APP_VERSION,
  DEMO_ACCOUNTS,
  type DemoAccount,
} from '@/config/app'
import { useAuthStore } from '@/stores/auth'
import { useTabsStore } from '@/stores/tabs'
import { getRememberedUsername } from '@/utils/auth'
import BrandStage from './components/BrandStage.vue'

defineOptions({ name: 'LoginPage' })

interface LoginFormState {
  username: string
  password: string
  remember: boolean
}

interface DemoAccountView extends DemoAccount {
  icon: Component
  soft: string
  border: string
}

const DEMO_ICON_MAP: Record<string, Component> = {
  admin: CrownOutlined,
  operator: ThunderboltOutlined,
  viewer: EyeOutlined,
}

function hexToRgba(hex: string, alpha: number): string {
  const normalized = hex.replace('#', '')
  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) return `rgba(22, 119, 255, ${alpha})`
  const value = Number.parseInt(normalized, 16)
  return `rgba(${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}, ${alpha})`
}

const demoAccounts: DemoAccountView[] = DEMO_ACCOUNTS.map((account) => ({
  ...account,
  icon: DEMO_ICON_MAP[account.username] ?? UserOutlined,
  soft: hexToRgba(account.color, 0.11),
  border: hexToRgba(account.color, 0.34),
}))

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const tabsStore = useTabsStore()

const formRef = ref<FormInstance>()
const loading = ref(false)
const autofilled = ref(false)
const currentYear = new Date().getFullYear()

const formState = reactive<LoginFormState>({
  username: '',
  password: '',
  remember: true,
})

const rules: Record<string, Rule[]> = {
  username: [{ required: true, whitespace: true, message: '请输入账号' }],
  password: [
    { required: true, message: '请输入密码' },
    { min: 6, message: '密码长度不能少于 6 位' },
  ],
}

const matchedDemo = computed(() => {
  const username = formState.username.trim()
  return (
    demoAccounts.find(
      (account) => account.username === username && account.password === formState.password,
    ) ?? null
  )
})

let autofillTimer: number | undefined

async function flashAutofill(): Promise<void> {
  autofilled.value = false
  await nextTick()
  autofilled.value = true
  if (autofillTimer !== undefined) window.clearTimeout(autofillTimer)
  autofillTimer = window.setTimeout(() => {
    autofilled.value = false
    autofillTimer = undefined
  }, 900)
}

function handleFillDemo(account: DemoAccountView): void {
  if (loading.value) return
  formState.username = account.username
  formState.password = account.password
  void nextTick(() => formRef.value?.clearValidate())
  void flashAutofill()
  message.success({
    key: 'login-demo',
    content: `已填入「${account.role}」演示账号，点击登录即可体验`,
    duration: 2,
  })
}

function handleForgotPassword(): void {
  message.info({
    key: 'login-forgot',
    content:
      '演示环境无需找回密码：admin / admin123、operator / 123456、viewer / 123456，点击下方演示账号即可一键填入。',
    duration: 5,
  })
}

/** 仅允许站内路径回跳：必须以单个 / 开头，且不能指向登录页或外站 */
function resolveSafeRedirect(raw: unknown): string {
  const candidate = Array.isArray(raw) ? raw[0] : raw
  if (typeof candidate !== 'string') return '/'
  const target = candidate.trim()
  if (!target.startsWith('/') || target.startsWith('//') || target.includes('\\')) return '/'
  if (/[\u0000-\u001f]/.test(target)) return '/'
  try {
    const url = new URL(target, window.location.origin)
    if (url.origin !== window.location.origin) return '/'
    if (url.pathname.startsWith('//')) return '/'
    if (url.pathname === '/login' || url.pathname.startsWith('/login/')) return '/'
  } catch {
    return '/'
  }
  return target
}

async function handleSubmit(): Promise<void> {
  if (loading.value) return
  loading.value = true
  try {
    await authStore.login({
      username: formState.username.trim(),
      password: formState.password,
      remember: formState.remember,
    })
    tabsStore.reset()
    message.success({ key: 'login-success', content: '登录成功，欢迎回来', duration: 2 })
    await router.replace(resolveSafeRedirect(route.query.redirect))
  } catch {
    // 错误提示由 http 拦截器统一处理，这里只负责恢复按钮状态
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  const remembered = getRememberedUsername()
  if (remembered) {
    formState.username = remembered
    formState.remember = true
  }
})

onBeforeUnmount(() => {
  if (autofillTimer !== undefined) window.clearTimeout(autofillTimer)
})
</script>

<template>
  <div class="login-page">
    <BrandStage />

    <section class="auth-panel" aria-label="登录 Ant Admin">
      <header class="auth-top">
        <div class="auth-top__brand">
          <BrandLogo :size="32" :subtitle="APP_SUBTITLE" />
        </div>
        <a-tooltip title="当前为演示环境，数据仅保存在本地浏览器" placement="bottomRight">
          <span class="env-pill">
            <i class="env-pill__dot" aria-hidden="true"></i>
            演示环境
          </span>
        </a-tooltip>
      </header>

      <div class="auth-content">
        <div class="auth-heading">
          <p class="auth-eyebrow">
            <span class="auth-eyebrow__rule" aria-hidden="true"></span>
            Welcome back
          </p>
          <h1 class="auth-title">欢迎回来</h1>
          <p class="auth-subtitle">登录你的 Ant Admin 工作台，开启高效的一天。</p>
        </div>

        <a-form
          ref="formRef"
          name="login-form"
          class="auth-form"
          :class="{ 'is-autofilled': autofilled }"
          :model="formState"
          :rules="rules"
          @finish="handleSubmit"
        >
          <div class="field">
            <div class="field__head">
              <label class="field__label" for="login-username">账号</label>
              <span class="field__micro" aria-hidden="true">Username</span>
            </div>
            <a-form-item name="username" class="field__item">
              <a-input
                id="login-username"
                v-model:value="formState.username"
                :disabled="loading"
                placeholder="请输入账号"
                autocomplete="username"
                allow-clear
              >
                <template #prefix>
                  <UserOutlined />
                </template>
              </a-input>
            </a-form-item>
          </div>

          <div class="field">
            <div class="field__head">
              <label class="field__label" for="login-password">密码</label>
              <button type="button" class="field__link" @click="handleForgotPassword">
                忘记密码？
              </button>
            </div>
            <a-form-item name="password" class="field__item">
              <a-input-password
                id="login-password"
                v-model:value="formState.password"
                :disabled="loading"
                placeholder="请输入密码"
                autocomplete="current-password"
              >
                <template #prefix>
                  <LockOutlined />
                </template>
              </a-input-password>
            </a-form-item>
          </div>

          <div class="form-options">
            <a-checkbox v-model:checked="formState.remember" :disabled="loading" class="remember">
              记住我
            </a-checkbox>
            <span class="enter-tip" aria-hidden="true">
              <kbd>Enter</kbd>
              <span>快捷登录</span>
            </span>
          </div>

          <a-button
            class="login-submit"
            type="primary"
            html-type="submit"
            :loading="loading"
            block
          >
            <span class="login-submit__text">{{ loading ? '登录中…' : '登录' }}</span>
            <ArrowRightOutlined v-if="!loading" class="login-submit__arrow" aria-hidden="true" />
          </a-button>
        </a-form>

        <section class="demo" aria-labelledby="login-demo-title">
          <div class="demo__head">
            <div class="demo__heading">
              <span class="demo__heading-icon" aria-hidden="true">
                <svg viewBox="0 0 16 16" fill="none">
                  <circle cx="5.6" cy="5.6" r="2.6" stroke="currentColor" stroke-width="1.25" />
                  <path
                    d="m7.5 7.5 5.3 5.3m-2.4-2.4 1.4-1.4m0 2.8 1.3-1.3"
                    stroke="currentColor"
                    stroke-width="1.25"
                    stroke-linecap="round"
                  />
                </svg>
              </span>
              <h2 id="login-demo-title" class="demo__title">演示账号</h2>
              <span class="demo__count">{{ demoAccounts.length }} 个角色</span>
            </div>
            <span class="demo__hint">点击一键填入</span>
          </div>

          <div class="demo__list">
            <button
              v-for="account in demoAccounts"
              :key="account.username"
              type="button"
              class="demo-account"
              :class="{ 'is-active': matchedDemo?.username === account.username }"
              :style="{
                '--accent': account.color,
                '--accent-soft': account.soft,
                '--accent-border': account.border,
              }"
              :disabled="loading"
              :data-demo="account.username"
              :title="`使用${account.role}演示账号（${account.username} / ${account.password}）`"
              @click="handleFillDemo(account)"
            >
              <span class="demo-account__icon" aria-hidden="true">
                <component :is="account.icon" />
              </span>
              <span class="demo-account__info">
                <span class="demo-account__name">{{ account.role }}</span>
                <span class="demo-account__desc">{{ account.description }}</span>
              </span>
              <span class="demo-account__cred">
                <span class="demo-account__user">{{ account.username }}</span>
                <span class="demo-account__pass">{{ account.password }}</span>
              </span>
              <span class="demo-account__arrow" aria-hidden="true">
                <CheckOutlined v-if="matchedDemo?.username === account.username" />
                <ArrowRightOutlined v-else />
              </span>
            </button>
          </div>
        </section>

        <p class="trust-note">
          <SafetyCertificateOutlined aria-hidden="true" />
          <span>演示数据仅保存在本地浏览器，不会上传至服务器</span>
        </p>
      </div>

      <footer class="auth-footer">
        <span class="auth-footer__copy">© {{ currentYear }} {{ APP_NAME }} · 保留所有权利</span>
        <span class="auth-footer__meta">{{ APP_SUBTITLE }} · {{ APP_VERSION }}</span>
      </footer>
    </section>
  </div>
</template>

<style scoped lang="less">
.login-page {
  --login-font: -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI', 'PingFang SC',
    'Hiragino Sans GB', 'Microsoft YaHei', 'Noto Sans SC', sans-serif;
  --login-mono: 'SFMono-Regular', 'SF Mono', 'JetBrains Mono', Menlo, Consolas, 'Liberation Mono',
    monospace;
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1.08fr) minmax(430px, 0.92fr);
  gap: 16px;
  min-height: 100vh;
  min-height: 100svh;
  padding: 16px;
  overflow-x: hidden;
  background:
    radial-gradient(60% 70% at 8% 6%, rgba(var(--primary-rgb, 22, 119, 255), 0.12), transparent 62%),
    linear-gradient(145deg, #eef2f8 0%, #e9eef6 52%, #eef2f8 100%);
  font-family: var(--login-font);
  -webkit-font-smoothing: antialiased;
  box-sizing: border-box;
}

/* ---------- 右侧登录面板 ---------- */
.auth-panel {
  position: relative;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: calc(100vh - 32px);
  min-height: calc(100svh - 32px);
  padding: 26px clamp(22px, 3.1vw, 46px) 20px;
  overflow: hidden;
  border: 1px solid rgba(15, 23, 42, 0.06);
  border-radius: 28px;
  background: #fff;
  box-shadow:
    0 30px 70px -42px rgba(15, 23, 42, 0.3),
    0 2px 6px rgba(15, 23, 42, 0.02);
  font-family: var(--login-font);
  box-sizing: border-box;
}

.auth-panel::before {
  position: absolute;
  z-index: 0;
  inset: 0;
  background:
    radial-gradient(
      420px 300px at 100% 0%,
      rgba(var(--primary-rgb, 22, 119, 255), 0.09),
      transparent 70%
    ),
    radial-gradient(360px 280px at 0% 100%, rgba(14, 165, 233, 0.05), transparent 72%);
  pointer-events: none;
  content: '';
}

.auth-panel::after {
  position: absolute;
  z-index: 0;
  top: 0;
  right: 0;
  width: 230px;
  height: 190px;
  background-image: radial-gradient(rgba(15, 23, 42, 0.18) 1px, transparent 1px);
  background-size: 16px 16px;
  opacity: 0.55;
  pointer-events: none;
  content: '';
  -webkit-mask-image: radial-gradient(circle at 100% 0%, #000 0%, transparent 72%);
  mask-image: radial-gradient(circle at 100% 0%, #000 0%, transparent 72%);
}

.auth-top {
  position: relative;
  z-index: 2;
  display: flex;
  gap: 12px;
  align-items: center;
  justify-content: flex-end;
  min-height: 34px;
}

.auth-top__brand {
  display: none;
  align-items: center;
}

.env-pill {
  display: inline-flex;
  flex: 0 0 auto;
  gap: 7px;
  align-items: center;
  height: 28px;
  padding: 0 11px;
  border: 1px solid #e9edf3;
  border-radius: 999px;
  background: #f8fafc;
  color: #5d6b82;
  font-size: 11.5px;
  font-weight: 500;
  letter-spacing: 0.02em;
  line-height: 1;
  white-space: nowrap;
  cursor: default;
  user-select: none;
}

.env-pill__dot {
  position: relative;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #22c55e;
  box-shadow: 0 0 0 3px rgba(34, 197, 94, 0.14);
}

.env-pill__dot::after {
  position: absolute;
  inset: -3px;
  border: 1px solid rgba(34, 197, 94, 0.5);
  border-radius: 50%;
  content: '';
  animation: envPulse 2.8s ease-out infinite;
}

.auth-content {
  position: relative;
  z-index: 2;
  display: flex;
  flex: 1;
  flex-direction: column;
  justify-content: center;
  width: 100%;
  max-width: 408px;
  margin: 0 auto;
  padding: 20px 0 16px;
}

.auth-eyebrow {
  display: flex;
  gap: 8px;
  align-items: center;
  margin: 0 0 14px;
  color: var(--color-primary, #1677ff);
  font-family: var(--login-mono);
  font-size: 9.5px;
  font-weight: 600;
  letter-spacing: 0.17em;
  line-height: 1.5;
  text-transform: uppercase;
}

.auth-eyebrow__rule {
  display: inline-block;
  width: 20px;
  height: 1px;
  background: linear-gradient(
    90deg,
    var(--color-primary, #1677ff),
    rgba(var(--primary-rgb, 22, 119, 255), 0.1)
  );
}

.auth-title {
  margin: 0;
  color: #0b1526;
  font-size: clamp(30px, 2.5vw, 36px);
  font-weight: 600;
  letter-spacing: -0.02em;
  line-height: 1.2;
}

.auth-subtitle {
  margin: 10px 0 0;
  color: #667085;
  font-size: 13.5px;
  letter-spacing: 0.005em;
  line-height: 1.65;
}

/* ---------- 表单 ---------- */
.auth-form {
  margin-top: 26px;
}

.field + .field {
  margin-top: 16px;
}

.field__head {
  display: flex;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 7px;
}

.field__label {
  color: #344054;
  font-size: 13px;
  font-weight: 500;
  letter-spacing: 0.01em;
  line-height: 1.4;
}

.field__micro {
  color: #98a2b3;
  font-family: var(--login-mono);
  font-size: 8.5px;
  font-weight: 500;
  letter-spacing: 0.15em;
  line-height: 1;
  text-transform: uppercase;
}

.field__link {
  padding: 1px 0;
  border: 0;
  border-radius: 3px;
  background: transparent;
  color: #667085;
  font-family: inherit;
  font-size: 12px;
  line-height: 1.4;
  cursor: pointer;
  transition: color 0.2s ease;
}

.field__link:hover {
  color: var(--color-primary, #1677ff);
}

.field__link:focus-visible {
  outline: 2px solid rgba(var(--primary-rgb, 22, 119, 255), 0.5);
  outline-offset: 3px;
}

.field__item {
  margin-bottom: 0;
}

.auth-form :deep(.ant-input-affix-wrapper) {
  height: 48px;
  padding: 0 13px;
  border-color: #e3e8ef;
  border-radius: 12px;
  background: #fbfcfe;
  box-shadow: 0 1px 2px rgba(16, 24, 40, 0.03);
  transition:
    border-color 0.2s ease,
    background 0.2s ease,
    box-shadow 0.2s ease;
}

.auth-form :deep(.ant-input-affix-wrapper:hover) {
  border-color: #c8d3e1;
  background: #fff;
}

.auth-form :deep(.ant-input-affix-wrapper-focused),
.auth-form :deep(.ant-input-affix-wrapper:focus-within) {
  border-color: var(--color-primary, #1677ff);
  background: #fff;
  box-shadow: 0 0 0 4px rgba(var(--primary-rgb, 22, 119, 255), 0.11);
}

.auth-form :deep(.ant-form-item-has-error .ant-input-affix-wrapper),
.auth-form :deep(.ant-input-affix-wrapper-status-error),
.auth-form :deep(.ant-form-item-has-error .ant-input-affix-wrapper:hover),
.auth-form :deep(.ant-input-affix-wrapper-status-error:hover) {
  border-color: #f04438;
  background: #fff;
  box-shadow: 0 0 0 4px rgba(240, 68, 56, 0.09);
}

.auth-form :deep(.ant-input-affix-wrapper-disabled),
.auth-form :deep(.ant-input-affix-wrapper-disabled:hover) {
  border-color: #e9edf3;
  background: #f8fafc;
  box-shadow: none;
}

.auth-form :deep(.ant-input) {
  height: 100%;
  background: transparent;
  color: #101828;
  font-size: 14px;
}

.auth-form :deep(.ant-input::placeholder) {
  color: #a2adbd;
}

.auth-form :deep(.ant-input-prefix) {
  margin-inline-end: 10px;
  color: #98a4b5;
  font-size: 15px;
  transition: color 0.2s ease;
}

.auth-form :deep(.ant-input-affix-wrapper-focused .ant-input-prefix),
.auth-form :deep(.ant-input-affix-wrapper:focus-within .ant-input-prefix) {
  color: var(--color-primary, #1677ff);
}

.auth-form :deep(.ant-input-affix-wrapper-status-error .ant-input-prefix),
.auth-form :deep(.ant-form-item-has-error .ant-input-prefix) {
  color: #f04438;
}

.auth-form :deep(.ant-input-password-icon) {
  color: #98a4b5;
  transition: color 0.2s ease;
}

.auth-form :deep(.ant-input-password-icon:hover) {
  color: var(--color-primary, #1677ff);
}

.auth-form :deep(.ant-input-clear-icon) {
  color: #b3bdcc;
}

.auth-form :deep(input:-webkit-autofill) {
  -webkit-text-fill-color: #101828;
  box-shadow: 0 0 0 1000px #fff inset;
  transition: background-color 9999s ease-out 0s;
}

.auth-form :deep(.ant-form-item-explain-error) {
  padding: 4px 2px 0;
  font-size: 12px;
  line-height: 1.4;
}

.auth-form.is-autofilled :deep(.ant-input-affix-wrapper) {
  animation: autofillGlow 0.85s ease-out;
}

.auth-form.is-autofilled :deep(.ant-input-affix-wrapper:focus-within),
.auth-form.is-autofilled :deep(.ant-input-affix-wrapper-focused) {
  animation: none;
}

/* ---------- 记住我 / Enter 提示 ---------- */
.form-options {
  display: flex;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
  margin: 12px 2px 16px;
  min-height: 22px;
}

.auth-form :deep(.ant-checkbox-wrapper) {
  display: inline-flex;
  align-items: center;
  color: #475467;
  font-size: 13px;
  line-height: 1.4;
}

.auth-form :deep(.ant-checkbox) {
  top: 0;
}

.auth-form :deep(.ant-checkbox-inner) {
  width: 16px;
  height: 16px;
  border-color: #cbd5e1;
  border-radius: 5px;
}

.auth-form :deep(.ant-checkbox + span) {
  padding-inline-start: 8px;
  padding-inline-end: 0;
}

.auth-form :deep(.ant-checkbox-wrapper:hover .ant-checkbox-inner) {
  border-color: var(--color-primary, #1677ff);
}

.auth-form :deep(.ant-checkbox-checked .ant-checkbox-inner) {
  border-color: var(--color-primary, #1677ff);
  background: var(--color-primary, #1677ff);
}

.auth-form :deep(.ant-checkbox-wrapper-disabled) {
  color: #98a2b3;
}

.enter-tip {
  display: inline-flex;
  gap: 6px;
  align-items: center;
  color: #98a2b3;
  font-size: 11px;
  line-height: 1;
  white-space: nowrap;
}

.enter-tip kbd {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 19px;
  padding: 0 6px 1px;
  border: 1px solid #e4e8ef;
  border-bottom-color: #d6dce6;
  border-radius: 5px;
  background: #f8fafc;
  box-shadow: 0 1px 0 rgba(16, 24, 40, 0.04);
  color: #667085;
  font-family: var(--login-mono);
  font-size: 8.5px;
  line-height: 1;
}

/* ---------- 登录按钮 ---------- */
.login-submit {
  height: 48px;
  margin: 0;
  padding: 0 18px;
  border: none;
  border-radius: 12px;
  background-color: var(--color-primary, #1677ff);
  background-image: linear-gradient(
    110deg,
    rgba(255, 255, 255, 0.16) 0%,
    rgba(255, 255, 255, 0) 44%,
    rgba(0, 0, 0, 0.1) 100%
  );
  box-shadow:
    0 14px 28px -12px rgba(var(--primary-rgb, 22, 119, 255), 0.62),
    inset 0 1px 0 rgba(255, 255, 255, 0.24);
  color: #fff;
  font-size: 14.5px;
  font-weight: 600;
  letter-spacing: 0.04em;
  transition:
    transform 0.2s ease,
    box-shadow 0.25s ease,
    filter 0.2s ease;
}

.login-submit:not(:disabled):not(.ant-btn-loading):hover {
  border: none;
  background-color: var(--color-primary, #1677ff);
  background-image: linear-gradient(
    110deg,
    rgba(255, 255, 255, 0.2) 0%,
    rgba(255, 255, 255, 0) 44%,
    rgba(0, 0, 0, 0.1) 100%
  );
  box-shadow:
    0 18px 32px -12px rgba(var(--primary-rgb, 22, 119, 255), 0.68),
    inset 0 1px 0 rgba(255, 255, 255, 0.26);
  color: #fff;
  transform: translateY(-1px);
}

.login-submit:not(:disabled):not(.ant-btn-loading):active {
  box-shadow:
    0 8px 18px -12px rgba(var(--primary-rgb, 22, 119, 255), 0.6),
    inset 0 1px 0 rgba(255, 255, 255, 0.2);
  transform: translateY(0);
}

.login-submit:focus-visible {
  outline: 2px solid rgba(var(--primary-rgb, 22, 119, 255), 0.55);
  outline-offset: 3px;
}

.login-submit__text {
  display: inline-block;
}

.login-submit__arrow {
  margin-left: 8px;
  font-size: 12px;
  transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1);
}

.login-submit:not(:disabled):not(.ant-btn-loading):hover .login-submit__arrow {
  transform: translateX(3px);
}

/* ---------- 演示账号 ---------- */
.demo {
  margin-top: 22px;
  padding-top: 18px;
  border-top: 1px dashed #e7ebf1;
}

.demo__head {
  display: flex;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}

.demo__heading {
  display: inline-flex;
  gap: 6px;
  align-items: center;
  min-width: 0;
}

.demo__heading-icon {
  display: inline-flex;
  color: #98a2b3;
}

.demo__heading-icon svg {
  width: 14px;
  height: 14px;
}

.demo__title {
  margin: 0;
  color: #344054;
  font-size: 12.5px;
  font-weight: 600;
  letter-spacing: 0.02em;
  line-height: 1.4;
  white-space: nowrap;
}

.demo__count {
  display: inline-flex;
  align-items: center;
  height: 18px;
  padding: 0 6px;
  border-radius: 5px;
  background: #f2f5f9;
  color: #7b8798;
  font-size: 9.5px;
  letter-spacing: 0.02em;
  line-height: 1;
  white-space: nowrap;
}

.demo__hint {
  color: #8a96a8;
  font-size: 11px;
  letter-spacing: 0.01em;
  line-height: 1.4;
  white-space: nowrap;
}

.demo__list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.demo-account {
  --accent: #1677ff;
  --accent-soft: rgba(22, 119, 255, 0.11);
  --accent-border: rgba(22, 119, 255, 0.34);
  position: relative;
  display: flex;
  gap: 10px;
  align-items: center;
  width: 100%;
  padding: 9px 10px;
  overflow: hidden;
  border: 1px solid #edf0f5;
  border-radius: 12px;
  background: #fbfcfe;
  color: inherit;
  font-family: inherit;
  text-align: left;
  cursor: pointer;
  transition:
    border-color 0.2s ease,
    background 0.2s ease,
    box-shadow 0.2s ease,
    transform 0.2s ease;
}

.demo-account::before {
  position: absolute;
  top: 50%;
  left: 0;
  width: 3px;
  height: 22px;
  border-radius: 0 3px 3px 0;
  background: var(--accent);
  transform: translateY(-50%) scaleY(0);
  transform-origin: center;
  transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
  content: '';
}

.demo-account:hover:not(:disabled) {
  border-color: var(--accent-border);
  background: #fff;
  box-shadow: 0 10px 24px -18px rgba(15, 23, 42, 0.45);
  transform: translateY(-1px);
}

.demo-account:focus-visible {
  border-color: var(--accent);
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.demo-account:disabled {
  cursor: not-allowed;
  opacity: 0.64;
}

.demo-account.is-active {
  border-color: var(--accent-border);
  background: linear-gradient(90deg, var(--accent-soft), rgba(255, 255, 255, 0.7) 72%);
  box-shadow: 0 10px 24px -20px rgba(15, 23, 42, 0.4);
}

.demo-account.is-active::before {
  transform: translateY(-50%) scaleY(1);
}

.demo-account__icon {
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 10px;
  background: var(--accent-soft);
  color: var(--accent);
  font-size: 15px;
  transition: transform 0.2s ease;
}

.demo-account:hover:not(:disabled) .demo-account__icon {
  transform: scale(1.05);
}

.demo-account__info {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.demo-account__name {
  color: #1d2939;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.01em;
  line-height: 1.35;
  white-space: nowrap;
}

.demo-account__desc {
  overflow: hidden;
  color: #6b7789;
  font-size: 11.5px;
  line-height: 1.45;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.demo-account__cred {
  display: flex;
  flex: 0 0 auto;
  flex-direction: column;
  gap: 2px;
  align-items: flex-end;
  font-family: var(--login-mono);
  line-height: 1.3;
  white-space: nowrap;
}

.demo-account__user {
  color: #344054;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: -0.01em;
}

.demo-account__pass {
  color: #8a96a8;
  font-size: 9.5px;
  letter-spacing: 0.01em;
}

.demo-account__arrow {
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  color: #98a2b3;
  font-size: 10px;
  transition:
    color 0.2s ease,
    background 0.2s ease,
    transform 0.2s ease;
}

.demo-account:hover:not(:disabled) .demo-account__arrow {
  background: var(--accent-soft);
  color: var(--accent);
  transform: translateX(2px);
}

.demo-account.is-active .demo-account__arrow {
  background: var(--accent);
  color: #fff;
  transform: none;
}

/* ---------- 安全提示 / 页脚 ---------- */
.trust-note {
  display: flex;
  gap: 6px;
  align-items: center;
  margin: 14px 2px 0;
  color: #7b8798;
  font-size: 11px;
  letter-spacing: 0.01em;
  line-height: 1.5;
}

.trust-note .anticon {
  font-size: 11.5px;
  color: #b0bac9;
}

.auth-footer {
  position: relative;
  z-index: 2;
  display: flex;
  flex-wrap: wrap;
  gap: 4px 14px;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  max-width: 408px;
  margin: 0 auto;
  color: #8a96a8;
  font-size: 11px;
  letter-spacing: 0.01em;
  line-height: 1.6;
}

.auth-footer__meta {
  white-space: nowrap;
}

/* ---------- 入场动效 ---------- */
.auth-heading,
.auth-form,
.demo,
.trust-note {
  animation: authRise 0.7s cubic-bezier(0.22, 1, 0.36, 1) both;
}

.auth-heading {
  animation-delay: 0.18s;
}

.auth-form {
  animation-delay: 0.26s;
}

.demo {
  animation-delay: 0.34s;
}

.trust-note {
  animation-delay: 0.4s;
}

@keyframes authRise {
  from {
    opacity: 0;
    transform: translateY(12px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes autofillGlow {
  0% {
    background: rgba(var(--primary-rgb, 22, 119, 255), 0.13);
  }

  100% {
    background: #fbfcfe;
  }
}

@keyframes envPulse {
  0% {
    opacity: 0.8;
    transform: scale(0.7);
  }

  70%,
  100% {
    opacity: 0;
    transform: scale(2.1);
  }
}

/* ---------- 响应式 ---------- */
@media (min-width: 961px) and (max-height: 840px) {
  .auth-panel {
    padding-top: 20px;
    padding-bottom: 16px;
  }

  .auth-content {
    padding: 12px 0 10px;
  }

  .auth-eyebrow {
    margin-bottom: 10px;
  }

  .auth-form {
    margin-top: 20px;
  }

  .field + .field {
    margin-top: 12px;
  }

  .form-options {
    margin: 10px 2px 12px;
  }

  .demo {
    margin-top: 16px;
    padding-top: 14px;
  }

  .demo__head {
    margin-bottom: 8px;
  }

  .demo__list {
    gap: 6px;
  }

  .demo-account {
    padding-top: 7px;
    padding-bottom: 7px;
  }

  .trust-note {
    margin-top: 10px;
  }

  .auth-footer {
    line-height: 1.4;
  }
}

@media (min-width: 961px) and (max-height: 800px) {
  .auth-title {
    font-size: 30px;
  }

  .trust-note {
    display: none;
  }
}

@media (min-width: 961px) and (max-height: 740px) {
  .auth-form {
    margin-top: 16px;
  }

  .form-options {
    margin: 8px 2px 10px;
  }

  .demo {
    margin-top: 12px;
    padding-top: 10px;
  }

  .demo__head {
    margin-bottom: 6px;
  }

  .demo__list {
    gap: 4px;
  }

  .demo-account {
    padding-top: 5px;
    padding-bottom: 5px;
  }
}

@media (max-width: 960px) {
  .login-page {
    display: block;
    min-height: 100vh;
    min-height: 100svh;
    padding: 0;
    background: #fff;
  }

  .auth-panel {
    min-height: 100vh;
    min-height: 100svh;
    padding: 18px clamp(18px, 5.6vw, 40px) 18px;
    border: 0;
    border-radius: 0;
    background:
      radial-gradient(
        120% 44% at 100% 0%,
        rgba(var(--primary-rgb, 22, 119, 255), 0.09),
        transparent 62%
      ),
      linear-gradient(180deg, #ffffff 0%, #fbfcfe 100%);
    box-shadow: none;
  }

  .auth-top {
    justify-content: space-between;
    min-height: 36px;
  }

  .auth-top__brand {
    display: inline-flex;
  }

  .auth-content {
    flex: 0 0 auto;
    justify-content: flex-start;
    max-width: 480px;
    padding: 24px 0 14px;
  }

  .auth-title {
    font-size: 30px;
  }

  .auth-form {
    margin-top: 24px;
  }

  .demo {
    margin-top: 20px;
    padding-top: 16px;
  }

  .trust-note {
    margin-top: 12px;
  }

  .auth-footer {
    max-width: 480px;
    font-size: 10.5px;
  }

  .enter-tip {
    display: none;
  }
}

@media (min-width: 600px) and (max-width: 960px) {
  .auth-content {
    flex: 1;
    justify-content: center;
    padding: 28px 0;
  }
}

@media (max-width: 600px) {
  .auth-form :deep(.ant-input) {
    font-size: 16px;
  }

  .field__link {
    padding: 5px 2px;
    margin: -4px -2px;
  }
}

@media (max-width: 380px) {
  .auth-panel {
    padding-right: 16px;
    padding-left: 16px;
  }

  .auth-footer__meta {
    display: none;
  }

  .demo-account__desc {
    max-width: 150px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .auth-heading,
  .auth-form,
  .demo,
  .trust-note,
  .env-pill__dot::after {
    animation: none;
    opacity: 1;
    transform: none;
  }
}
</style>
