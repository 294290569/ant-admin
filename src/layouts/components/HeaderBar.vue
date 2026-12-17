<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import {
  BarChartOutlined,
  BellOutlined,
  CheckOutlined,
  FullscreenExitOutlined,
  FullscreenOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  SettingOutlined,
  ShoppingOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons-vue'
import { useAppStore } from '@/stores/app'
import { usePermissionStore } from '@/stores/permission'
import Breadcrumb from './Breadcrumb.vue'
import UserDropdown from './UserDropdown.vue'

defineEmits<{
  (e: 'toggle-sidebar'): void
}>()

interface NoticeItem {
  id: number
  title: string
  description: string
  time: string
  read: boolean
  type: 'order' | 'insight' | 'system'
  path: string
}

const router = useRouter()
const appStore = useAppStore()
const permissionStore = usePermissionStore()

const notifyOpen = ref(false)
const isFullscreen = ref(false)
const notifications = ref<NoticeItem[]>([
  {
    id: 1,
    title: '有新的待发货订单',
    description: '待发货订单需要及时处理，保障 24 小时履约时效',
    time: '10 分钟前',
    read: false,
    type: 'order',
    path: '/business/order',
  },
  {
    id: 2,
    title: '本月销售目标已完成 78%',
    description: '距离月度目标还差一小步，继续保持当前节奏',
    time: '1 小时前',
    read: false,
    type: 'insight',
    path: '/dashboard',
  },
  {
    id: 3,
    title: '欢迎使用 Ant Admin',
    description: '菜单、权限、主题均已就绪，可在右上角「界面设置」中调整',
    time: '昨天 16:20',
    read: true,
    type: 'system',
    path: '/dashboard',
  },
])

const unreadCount = computed(() => notifications.value.filter((item) => !item.read).length)

function markAllRead(): void {
  notifications.value.forEach((item) => {
    item.read = true
  })
}

function openNotice(item: NoticeItem): void {
  item.read = true
  notifyOpen.value = false
  const targetPath = item.path
  if (targetPath === '/dashboard') {
    void router.push('/dashboard')
    return
  }
  if (targetPath === '/business/order') {
    if (permissionStore.menus.length) {
      void router.push('/business/order')
    } else {
      void router.push('/')
    }
  }
}

function toggleFullscreen(): void {
  const run = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen()
      } else {
        await document.exitFullscreen()
      }
    } catch {
      message.warning('当前浏览器不支持全屏，或全屏请求被阻止')
    }
  }
  void run()
}

function onFullscreenChange(): void {
  isFullscreen.value = Boolean(document.fullscreenElement)
}

onMounted(() => {
  document.addEventListener('fullscreenchange', onFullscreenChange)
})

onBeforeUnmount(() => {
  document.removeEventListener('fullscreenchange', onFullscreenChange)
})

function openSettings(): void {
  appStore.openSettings()
}
</script>

<template>
  <header class="header-bar">
    <div class="header-bar__left">
      <a-tooltip :title="appStore.sidebarCollapsed ? '展开菜单' : '收起菜单'" placement="bottom">
        <button
          type="button"
          class="header-bar__toggle"
          aria-label="切换侧边导航"
          @click="$emit('toggle-sidebar')"
        >
          <MenuUnfoldOutlined v-if="appStore.sidebarCollapsed" />
          <MenuFoldOutlined v-else />
        </button>
      </a-tooltip>
      <Breadcrumb v-if="appStore.settings.showBreadcrumb" />
    </div>

    <div class="header-bar__right">
      <a-popover
        v-model:open="notifyOpen"
        trigger="click"
        placement="bottomRight"
        overlay-class-name="header-notify-overlay"
      >
        <template #content>
          <div class="notify-panel">
            <div class="notify-panel__header">
              <div>
                <div class="notify-panel__title">通知中心</div>
                <div class="notify-panel__subtitle">
                  {{ unreadCount > 0 ? `你有 ${unreadCount} 条未读消息` : '所有消息均已读' }}
                </div>
              </div>
              <a-button
                v-if="unreadCount > 0"
                type="link"
                size="small"
                class="notify-panel__read-all"
                @click="markAllRead"
              >
                <CheckOutlined /> 全部已读
              </a-button>
            </div>
            <div class="notify-panel__list">
              <button
                v-for="item in notifications"
                :key="item.id"
                type="button"
                class="notify-item"
                :class="{ 'is-unread': !item.read }"
                @click="openNotice(item)"
              >
                <span class="notify-item__icon" :class="`is-${item.type}`">
                  <ShoppingOutlined v-if="item.type === 'order'" />
                  <BarChartOutlined v-else-if="item.type === 'insight'" />
                  <ThunderboltOutlined v-else />
                </span>
                <span class="notify-item__body">
                  <span class="notify-item__title">
                    {{ item.title }}
                    <i v-if="!item.read" class="notify-item__dot" />
                  </span>
                  <span class="notify-item__desc">{{ item.description }}</span>
                  <span class="notify-item__time">{{ item.time }}</span>
                </span>
              </button>
            </div>
            <div class="notify-panel__footer">
              <span><BellOutlined /> 消息仅保留最近 7 天</span>
            </div>
          </div>
        </template>
        <button type="button" class="header-bar__icon" aria-label="通知中心" title="通知中心">
          <a-badge :count="unreadCount" :overflow-count="9" :offset="[1, -1]" size="small">
            <BellOutlined />
          </a-badge>
        </button>
      </a-popover>

      <a-tooltip :title="isFullscreen ? '退出全屏' : '全屏显示'" placement="bottom">
        <button
          type="button"
          class="header-bar__icon"
          aria-label="切换全屏"
          @click="toggleFullscreen"
        >
          <FullscreenExitOutlined v-if="isFullscreen" />
          <FullscreenOutlined v-else />
        </button>
      </a-tooltip>

      <a-tooltip title="界面设置" placement="bottom">
        <button
          type="button"
          class="header-bar__icon header-bar__icon--settings"
          aria-label="界面设置"
          @click="openSettings"
        >
          <SettingOutlined />
        </button>
      </a-tooltip>

      <span class="header-bar__divider" />

      <UserDropdown />
    </div>
  </header>
</template>

<style scoped lang="less">
.header-bar {
  position: sticky;
  top: 0;
  z-index: 80;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  height: var(--header-height);
  padding: 0 24px;
  background: rgba(255, 255, 255, 0.9);
  border-bottom: 1px solid var(--app-border-light, #eef1f5);
  backdrop-filter: blur(16px) saturate(160%);
}

.header-bar__left {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.header-bar__right {
  display: flex;
  align-items: center;
  gap: 5px;
  flex: 0 0 auto;
}

.header-bar__toggle,
.header-bar__icon {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  padding: 0;
  color: #536075;
  font-size: 17px;
  background: transparent;
  border: 0;
  border-radius: 10px;
  cursor: pointer;
  transition:
    color 0.18s ease,
    background-color 0.18s ease;
}

.header-bar__toggle {
  margin-left: -6px;
  font-size: 18px;
}

.header-bar__toggle:hover,
.header-bar__icon:hover {
  color: var(--color-primary, #1677ff);
  background: rgba(var(--primary-rgb, 22, 119, 255), 0.07);
}

.header-bar__icon--settings {
  color: var(--color-primary, #1677ff);
  background: rgba(var(--primary-rgb, 22, 119, 255), 0.075);
}

.header-bar__icon :deep(.ant-badge) {
  display: inline-flex;
  line-height: 1;
}

.header-bar__icon :deep(.ant-badge-count) {
  height: 15px;
  min-width: 15px;
  padding: 0 4px;
  font-size: 10px;
  font-weight: 600;
  line-height: 15px;
  box-shadow: 0 0 0 2px #fff;
}

.header-bar__divider {
  width: 1px;
  height: 22px;
  margin: 0 6px;
  background: var(--app-border-light, #eef1f5);
}

@media (max-width: 767px) {
  .header-bar {
    padding: 0 12px;
    gap: 8px;
  }

  .header-bar__divider {
    display: none;
  }
}
</style>

<!-- 弹层内容被 teleport 到 body，因此使用全局样式块 -->
<style lang="less">
.header-notify-overlay .ant-popover-inner {
  padding: 0;
  overflow: hidden;
  border-radius: 16px;
  box-shadow: 0 20px 56px rgba(15, 23, 42, 0.16);
}

.header-notify-overlay .ant-popover-inner-content {
  padding: 0;
}

.notify-panel {
  width: 356px;
  max-width: calc(100vw - 28px);
  background: #fff;
}

.notify-panel__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 18px 18px 13px;
  border-bottom: 1px solid var(--app-border-light, #eef1f5);
}

.notify-panel__title {
  color: #101828;
  font-size: 15px;
  font-weight: 700;
  line-height: 1.4;
}

.notify-panel__subtitle {
  margin-top: 2px;
  color: #98a2b3;
  font-size: 12px;
}

.notify-panel__read-all {
  flex: 0 0 auto;
  padding-inline: 0;
  font-size: 12.5px;
}

.notify-panel__list {
  max-height: 390px;
  padding: 6px;
  overflow-y: auto;
}

.notify-item {
  display: flex;
  align-items: flex-start;
  gap: 11px;
  width: 100%;
  padding: 11px 12px;
  text-align: left;
  background: transparent;
  border: 0;
  border-radius: 11px;
  cursor: pointer;
  transition: background-color 0.16s ease;
}

.notify-item:hover {
  background: #f8fafc;
}

.notify-item.is-unread {
  background: color-mix(in srgb, var(--color-primary, #1677ff) 3.5%, #fff);
}

.notify-item__icon {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  font-size: 16px;
  border-radius: 10px;
}

.notify-item__icon.is-order {
  color: #1677ff;
  background: #edf4ff;
}

.notify-item__icon.is-insight {
  color: #0d9488;
  background: #e8faf6;
}

.notify-item__icon.is-system {
  color: #7c3aed;
  background: #f3edff;
}

.notify-item__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  gap: 2px;
}

.notify-item__title {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #1f2937;
  font-size: 13px;
  font-weight: 600;
  line-height: 1.5;
}

.notify-item__dot {
  display: inline-block;
  width: 5px;
  height: 5px;
  background: var(--color-primary, #1677ff);
  border-radius: 50%;
}

.notify-item__desc {
  color: #667085;
  font-size: 12px;
  line-height: 1.6;
}

.notify-item__time {
  margin-top: 2px;
  color: #98a2b3;
  font-size: 11px;
}

.notify-panel__footer {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  padding: 11px;
  color: #98a2b3;
  font-size: 11.5px;
  background: #fafbfc;
  border-top: 1px solid var(--app-border-light, #eef1f5);
}

@media (max-width: 480px) {
  .notify-panel {
    width: calc(100vw - 32px);
  }
}
</style>
