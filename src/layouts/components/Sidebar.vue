<script setup lang="ts">
import { computed, h, ref, watch, type Component } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { CloseOutlined } from '@ant-design/icons-vue'
import BrandLogo from '@/components/BrandLogo/index.vue'
import { APP_VERSION } from '@/config/app'
import { DEFAULT_MENU_ICON, menuIconMap } from '@/config/icons'
import { useAppStore } from '@/stores/app'
import { usePermissionStore } from '@/stores/permission'
import type { MenuItem } from '@/types'

const props = defineProps<{
  collapsed: boolean
}>()

const emit = defineEmits<{
  (e: 'navigate'): void
}>()

const route = useRoute()
const router = useRouter()
const appStore = useAppStore()
const permissionStore = usePermissionStore()

const menuTheme = computed(() => appStore.settings.menuTheme)
const activeMenu = computed(() => (route.meta.activeMenu as string) || route.path)
const selectedKeys = computed(() => [activeMenu.value])
const openKeys = ref<string[]>([])

function getIcon(name?: string): Component {
  return (name && menuIconMap[name]) || menuIconMap[DEFAULT_MENU_ICON]
}

function buildMenuItems(menus: MenuItem[]): any[] {
  const result: any[] = []
  menus.forEach((menu) => {
    if (menu.type === 'button' || menu.hidden) return
    const children = menu.children?.length ? buildMenuItems(menu.children) : []
    if (menu.type === 'directory' && !children.length) return
    const item: Record<string, any> = {
      key: menu.path || `menu-${menu.id}`,
      label: menu.title,
      icon: h(getIcon(menu.icon)),
    }
    if (children.length) item.children = children
    result.push(item)
  })
  return result
}

const menuItems = computed(() => buildMenuItems(permissionStore.menus))

function findOpenKeys(nodes: MenuItem[], target: string, trail: string[] = []): string[] {
  for (const node of nodes) {
    if (node.type === 'menu' && node.path === target) return trail
    if (node.children?.length) {
      const key = node.path || `dir-${node.id}`
      const found = findOpenKeys(node.children, target, [...trail, key])
      if (found.length) return found
    }
  }
  return []
}

function syncOpenKeys(): void {
  const needed = findOpenKeys(permissionStore.menus, activeMenu.value)
  if (needed.length) {
    openKeys.value = Array.from(new Set([...openKeys.value, ...needed]))
  }
}

watch(
  () => [route.fullPath, permissionStore.menus] as const,
  () => syncOpenKeys(),
  { immediate: true },
)

watch(
  () => props.collapsed,
  (collapsed) => {
    if (!collapsed) syncOpenKeys()
  },
)

function handleOpenChange(keys: Array<string | number>): void {
  if (!props.collapsed) openKeys.value = keys.map(String)
}

function handleMenuClick({ key }: { key: string | number }): void {
  const target = String(key)
  if (target.startsWith('dir-') || target.startsWith('menu-')) return
  if (route.path !== target) void router.push(target)
  emit('navigate')
}
</script>

<template>
  <aside
    class="sidebar"
    :class="[
      menuTheme === 'dark' ? 'is-dark' : 'is-light',
      { 'is-collapsed': collapsed },
    ]"
  >
    <div class="sidebar__header">
      <BrandLogo
        :size="34"
        :show-text="!collapsed"
        :light="menuTheme === 'dark'"
      />
      <button
        type="button"
        class="sidebar__mobile-close"
        aria-label="关闭导航"
        @click="emit('navigate')"
      >
        <CloseOutlined />
      </button>
    </div>

    <div class="sidebar__menu-wrap">
      <a-menu
        class="sidebar-menu"
        mode="inline"
        :theme="menuTheme"
        :items="menuItems"
        :selected-keys="selectedKeys"
        :open-keys="collapsed ? undefined : openKeys"
        :inline-collapsed="collapsed"
        @open-change="handleOpenChange"
        @click="handleMenuClick"
      />
    </div>

    <div class="sidebar__footer">
      <div v-if="!collapsed" class="sidebar__status">
        <span class="sidebar__status-dot" />
        <div class="sidebar__status-text">
          <div class="sidebar__status-title">系统运行正常</div>
          <div class="sidebar__status-desc">Ant Admin · {{ APP_VERSION }}</div>
        </div>
        <span class="sidebar__status-badge">在线</span>
      </div>
      <div v-else class="sidebar__status-mini" title="系统运行正常">
        <span class="sidebar__status-dot" />
      </div>
    </div>
  </aside>
</template>

<style scoped lang="less">
.sidebar {
  position: fixed;
  inset: 0 auto 0 0;
  z-index: 120;
  display: flex;
  flex-direction: column;
  width: var(--sidebar-width);
  height: 100vh;
  overflow: hidden;
  transition:
    width 0.24s cubic-bezier(0.4, 0, 0.2, 1),
    transform 0.26s ease,
    background-color 0.2s ease;
}

.sidebar.is-dark {
  --sb-bg: #0b1425;
  --sb-text: #aebbd0;
  --sb-text-hover: #f4f7fb;
  --sb-hover-bg: rgba(255, 255, 255, 0.065);
  --sb-active-color: #ffffff;
  --sb-active-bg: linear-gradient(
    100deg,
    rgba(var(--primary-rgb), 0.98) 0%,
    rgba(var(--primary-rgb), 0.78) 100%
  );
  --sb-active-shadow: 0 8px 18px rgba(var(--primary-rgb), 0.26);
  --sb-border: rgba(255, 255, 255, 0.07);
  --sb-desc: #7e8ca3;
  color: var(--sb-text);
  background:
    radial-gradient(680px 320px at -10% -4%, rgba(var(--primary-rgb), 0.24), transparent 62%),
    radial-gradient(420px 280px at 110% 108%, rgba(88, 101, 242, 0.16), transparent 65%),
    linear-gradient(180deg, #0c1629 0%, #0a1220 56%, #09101c 100%);
  border-right: 1px solid rgba(255, 255, 255, 0.05);
}

.sidebar.is-light {
  --sb-bg: #ffffff;
  --sb-text: #5b6678;
  --sb-text-hover: #1f2937;
  --sb-hover-bg: #f5f7fa;
  --sb-active-color: var(--color-primary);
  --sb-active-bg: rgba(var(--primary-rgb), 0.085);
  --sb-active-shadow: none;
  --sb-border: var(--app-border-light, #eef1f5);
  --sb-desc: #98a2b3;
  color: var(--sb-text);
  background: #ffffff;
  border-right: 1px solid var(--app-border-light, #eef1f5);
}

.sidebar::before {
  position: absolute;
  inset: 0;
  pointer-events: none;
  content: '';
  opacity: 0.5;
  background-image: radial-gradient(rgba(255, 255, 255, 0.075) 1px, transparent 1px);
  background-size: 18px 18px;
  mask-image: linear-gradient(to bottom, #000 0%, transparent 34%);
}

.sidebar.is-light::before {
  display: none;
}

.sidebar.is-collapsed {
  width: var(--sidebar-collapsed-width);
}

.sidebar__header {
  position: relative;
  z-index: 1;
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  height: var(--header-height);
  padding: 0 20px;
  border-bottom: 1px solid var(--sb-border);
}

.sidebar.is-collapsed .sidebar__header {
  justify-content: center;
  padding: 0;
}

.sidebar__mobile-close {
  display: none;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  margin-left: auto;
  color: var(--sb-text);
  font-size: 14px;
  background: transparent;
  border: 0;
  border-radius: 8px;
  cursor: pointer;
}

.sidebar__mobile-close:hover {
  color: var(--sb-text-hover);
  background: var(--sb-hover-bg);
}

.sidebar__menu-wrap {
  position: relative;
  z-index: 1;
  flex: 1;
  min-height: 0;
  padding: 10px 10px 8px;
  overflow-x: hidden;
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: rgba(148, 163, 184, 0.32) transparent;
}

.sidebar__menu-wrap::-webkit-scrollbar {
  width: 5px;
}

.sidebar__menu-wrap::-webkit-scrollbar-thumb {
  background: rgba(148, 163, 184, 0.34);
  border: 0;
}

.sidebar-menu {
  width: 100%;
  background: transparent !important;
  border-inline-end: 0 !important;
  color: var(--sb-text);
  font-size: 14px;
  font-weight: 500;
}

.sidebar-menu :deep(.ant-menu-item),
.sidebar-menu :deep(.ant-menu-submenu-title) {
  display: flex;
  align-items: center;
  width: 100%;
  height: 44px;
  margin: 4px 0;
  padding-inline: 14px !important;
  color: var(--sb-text) !important;
  font-weight: 500;
  line-height: 44px;
  border-radius: 10px;
  transition:
    background-color 0.18s ease,
    color 0.18s ease,
    box-shadow 0.18s ease;
}

.sidebar-menu :deep(.ant-menu-item .anticon),
.sidebar-menu :deep(.ant-menu-submenu-title .anticon) {
  font-size: 17px;
  color: inherit;
  transition: transform 0.18s ease;
}

.sidebar-menu :deep(.ant-menu-item:hover),
.sidebar-menu :deep(.ant-menu-submenu-title:hover) {
  color: var(--sb-text-hover) !important;
  background: var(--sb-hover-bg) !important;
}

.sidebar-menu :deep(.ant-menu-item:hover .anticon),
.sidebar-menu :deep(.ant-menu-submenu-title:hover .anticon) {
  transform: translateY(-1px);
}

.sidebar-menu :deep(.ant-menu-item-selected) {
  color: var(--sb-active-color) !important;
  font-weight: 600;
  background: var(--sb-active-bg) !important;
  box-shadow: var(--sb-active-shadow);
}

.sidebar-menu :deep(.ant-menu-item-selected:hover) {
  color: var(--sb-active-color) !important;
  background: var(--sb-active-bg) !important;
}

.sidebar-menu :deep(.ant-menu-item-selected .anticon) {
  color: inherit;
}

.sidebar-menu :deep(.ant-menu-item::after) {
  display: none !important;
}

.sidebar-menu :deep(.ant-menu-sub.ant-menu-inline) {
  background: transparent !important;
}

.sidebar-menu :deep(.ant-menu-submenu .ant-menu-item) {
  padding-inline-start: 46px !important;
}

.sidebar-menu :deep(.ant-menu-submenu-selected > .ant-menu-submenu-title) {
  color: var(--sb-text-hover) !important;
}

.sidebar-menu :deep(.ant-menu-submenu-arrow) {
  color: var(--sb-text);
  opacity: 0.66;
}

.sidebar-menu :deep(.ant-menu-inline-collapsed) {
  width: 100%;
}

.sidebar.is-collapsed .sidebar__menu-wrap {
  padding-inline: 10px;
}

.sidebar.is-collapsed .sidebar-menu :deep(.ant-menu-item),
.sidebar.is-collapsed .sidebar-menu :deep(.ant-menu-submenu-title) {
  justify-content: center;
  padding-inline: 0 !important;
}

.sidebar.is-collapsed .sidebar-menu :deep(.ant-menu-item .anticon),
.sidebar.is-collapsed .sidebar-menu :deep(.ant-menu-submenu-title .anticon) {
  margin-inline-end: 0 !important;
  font-size: 18px;
}

.sidebar.is-collapsed .sidebar-menu :deep(.ant-menu-title-content) {
  display: none;
}

.sidebar.is-collapsed .sidebar-menu :deep(.ant-menu-submenu-arrow) {
  display: none;
}

.sidebar__footer {
  position: relative;
  z-index: 1;
  flex: 0 0 auto;
  padding: 12px 14px 16px;
}

.sidebar__status {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 11px 12px;
  background: rgba(148, 163, 184, 0.07);
  border: 1px solid var(--sb-border);
  border-radius: 12px;
}

.sidebar.is-light .sidebar__status {
  background: #f8fafc;
}

.sidebar__status-dot {
  position: relative;
  flex: 0 0 auto;
  width: 8px;
  height: 8px;
  background: #22c55e;
  border-radius: 50%;
  box-shadow: 0 0 0 3px rgba(34, 197, 94, 0.16);
}

.sidebar__status-text {
  flex: 1;
  min-width: 0;
  line-height: 1.35;
}

.sidebar__status-title {
  color: var(--sb-text-hover);
  font-size: 12.5px;
  font-weight: 600;
  white-space: nowrap;
}

.sidebar__status-desc {
  margin-top: 2px;
  color: var(--sb-desc);
  font-size: 10.5px;
  white-space: nowrap;
}

.sidebar__status-badge {
  flex: 0 0 auto;
  padding: 1px 6px;
  color: #4ade80;
  font-size: 10px;
  font-weight: 600;
  line-height: 18px;
  background: rgba(34, 197, 94, 0.12);
  border-radius: 999px;
}

.sidebar.is-light .sidebar__status-badge {
  color: #15803d;
  background: rgba(34, 197, 94, 0.11);
}

.sidebar__status-mini {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 36px;
  background: rgba(148, 163, 184, 0.07);
  border: 1px solid var(--sb-border);
  border-radius: 10px;
}

@media (max-width: 991px) {
  .sidebar__header {
    padding: 0 18px;
  }

  .sidebar__mobile-close {
    display: inline-flex;
  }
}
</style>
