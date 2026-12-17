<script setup lang="ts">
import { computed, h } from 'vue'
import { useRouter } from 'vue-router'
import { Modal, message } from 'ant-design-vue'
import {
  DownOutlined,
  ExclamationCircleOutlined,
  LogoutOutlined,
  ReloadOutlined,
  SettingOutlined,
  UserOutlined,
} from '@ant-design/icons-vue'
import { useAppStore } from '@/stores/app'
import { useAuthStore } from '@/stores/auth'
import { usePermissionStore } from '@/stores/permission'
import { useTabsStore } from '@/stores/tabs'
import { getInitial } from '@/utils/format'

const router = useRouter()
const appStore = useAppStore()
const authStore = useAuthStore()
const permissionStore = usePermissionStore()
const tabsStore = useTabsStore()

const isMock = import.meta.env.VITE_USE_MOCK === 'true'
const displayName = computed(() => authStore.user?.nickname || '用户')
const roleName = computed(() => authStore.user?.roleName || '成员')
const avatarColor = computed(() => authStore.user?.avatarColor || '#1677ff')

async function handleLogout(): Promise<void> {
  Modal.confirm({
    title: '确认退出登录？',
    icon: h(ExclamationCircleOutlined),
    content: '退出后需要重新输入账号密码才能访问管理后台。',
    okText: '退出登录',
    cancelText: '取消',
    centered: true,
    async onOk() {
      try {
        await authStore.logout()
      } catch {
        // 即使退出接口异常，也清理本地登录态，避免停留在失效会话中
      }
      permissionStore.reset()
      tabsStore.reset()
      await router.replace('/login')
      message.success('已安全退出登录')
    },
  })
}

function handleResetDemo(): void {
  Modal.confirm({
    title: '重置演示数据',
    icon: h(ExclamationCircleOutlined),
    content: '将恢复所有内置的菜单、角色、用户与订单数据，并退出当前登录。你手动新增或修改的数据会被清空。',
    okText: '确认重置',
    okButtonProps: { danger: true },
    cancelText: '取消',
    centered: true,
    async onOk() {
      const { resetMockDb } = await import('@/mock/db')
      resetMockDb()
      authStore.resetAuth()
      permissionStore.reset()
      tabsStore.reset()
      await router.replace('/login')
      message.success('演示数据已重置，请重新登录')
    },
  })
}

function handleMenuClick({ key }: { key: string | number }): void {
  switch (key) {
    case 'profile':
      void router.push('/profile')
      break
    case 'settings':
      appStore.openSettings()
      break
    case 'reset':
      handleResetDemo()
      break
    case 'logout':
      void handleLogout()
      break
    default:
      break
  }
}
</script>

<template>
  <a-dropdown trigger="click" placement="bottomRight" :overlay-class-name="'user-dropdown-overlay'">
    <button type="button" class="user-trigger" aria-label="用户菜单">
      <span class="user-trigger__avatar-wrap">
        <a-avatar
          :size="34"
          :style="{ backgroundColor: avatarColor }"
          class="user-trigger__avatar"
        >
          {{ getInitial(displayName) }}
        </a-avatar>
        <span class="user-trigger__online" />
      </span>
      <span class="user-trigger__meta">
        <span class="user-trigger__name">{{ displayName }}</span>
        <span class="user-trigger__role">{{ roleName }}</span>
      </span>
      <DownOutlined class="user-trigger__arrow" />
    </button>
    <template #overlay>
      <div class="user-dropdown-panel">
        <div class="user-dropdown__profile">
          <div class="user-dropdown__profile-name">{{ displayName }}</div>
          <div class="user-dropdown__profile-role">{{ roleName }} · {{ authStore.user?.department || '未分配部门' }}</div>
        </div>
        <a-menu class="user-dropdown-menu" @click="handleMenuClick">
          <a-menu-divider />
          <a-menu-item key="profile">
            <template #icon><UserOutlined /></template>
            个人中心
          </a-menu-item>
          <a-menu-item key="settings">
            <template #icon><SettingOutlined /></template>
            界面设置
          </a-menu-item>
          <a-menu-item v-if="isMock" key="reset">
            <template #icon><ReloadOutlined /></template>
            重置演示数据
          </a-menu-item>
          <a-menu-divider />
          <a-menu-item key="logout" danger>
            <template #icon><LogoutOutlined /></template>
            退出登录
          </a-menu-item>
        </a-menu>
      </div>
    </template>
  </a-dropdown>
</template>

<style scoped lang="less">
.user-trigger {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  padding: 4px 8px 4px 5px;
  background: transparent;
  border: 0;
  border-radius: 12px;
  cursor: pointer;
  transition: background-color 0.18s ease;
}

.user-trigger:hover {
  background: #f5f7fa;
}

.user-trigger__avatar-wrap {
  position: relative;
  display: inline-flex;
  flex: 0 0 auto;
}

.user-trigger__avatar {
  font-weight: 600;
  font-size: 13px;
  box-shadow: 0 4px 10px rgba(16, 24, 40, 0.12);
}

.user-trigger__online {
  position: absolute;
  right: -1px;
  bottom: -1px;
  width: 9px;
  height: 9px;
  background: #22c55e;
  border: 2px solid #fff;
  border-radius: 50%;
}

.user-trigger__meta {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 1px;
  line-height: 1.25;
  text-align: left;
}

.user-trigger__name {
  max-width: 92px;
  overflow: hidden;
  color: #1f2937;
  font-size: 13px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.user-trigger__role {
  max-width: 100px;
  overflow: hidden;
  color: #98a2b3;
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.user-trigger__arrow {
  margin-left: 1px;
  color: #98a2b3;
  font-size: 10px;
}

@media (max-width: 767px) {
  .user-trigger__meta,
  .user-trigger__arrow {
    display: none;
  }

  .user-trigger {
    padding: 3px;
  }
}
</style>

<style lang="less">
.user-dropdown-overlay .user-dropdown-panel {
  width: 228px;
  padding: 6px;
  background: #fff;
  border-radius: 14px;
  box-shadow: 0 18px 48px rgba(15, 23, 42, 0.16);
}

.user-dropdown-overlay .user-dropdown-menu {
  background: transparent;
  border-inline-end: 0;
}

.user-dropdown-overlay .user-dropdown__profile {
  padding: 10px 10px 8px;
}

.user-dropdown-overlay .user-dropdown__profile-name {
  color: #101828;
  font-size: 14px;
  font-weight: 700;
  line-height: 1.4;
}

.user-dropdown-overlay .user-dropdown__profile-role {
  margin-top: 3px;
  color: #98a2b3;
  font-size: 11.5px;
  line-height: 1.4;
}

.user-dropdown-overlay .ant-dropdown-menu-item {
  min-height: 36px;
  padding: 8px 10px;
  border-radius: 8px;
  font-size: 13px;
}

.user-dropdown-overlay .ant-dropdown-menu-item .anticon {
  font-size: 14px;
}

.user-dropdown-overlay .ant-dropdown-menu-item-divider {
  margin: 5px 4px;
  background: var(--app-border-light, #eef1f5);
}
</style>
