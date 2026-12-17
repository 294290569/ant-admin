<script setup lang="ts">
import { computed, h, nextTick, ref, watch, type Component } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  CloseOutlined,
  DownOutlined,
  ReloadOutlined,
} from '@ant-design/icons-vue'
import { menuIconMap } from '@/config/icons'
import { useAppStore } from '@/stores/app'
import { useTabsStore, type TabItem } from '@/stores/tabs'

const route = useRoute()
const router = useRouter()
const appStore = useAppStore()
const tabsStore = useTabsStore()

const viewportRef = ref<HTMLElement | null>(null)
const tabs = computed(() => tabsStore.tabs)
const activeTab = computed(() => tabs.value.find((tab) => tab.fullPath === route.fullPath))
const isLineStyle = computed(() => appStore.settings.tabsStyle === 'line')

function getTabIcon(tab: TabItem): Component | null {
  if (!tab.icon) return null
  return menuIconMap[tab.icon] || null
}

function isActive(tab: TabItem): boolean {
  return tab.fullPath === route.fullPath
}

function openTab(tab: TabItem): void {
  if (!isActive(tab)) void router.push(tab.fullPath)
}

async function scrollActiveIntoView(): Promise<void> {
  await nextTick()
  const container = viewportRef.value
  const active = container?.querySelector<HTMLElement>('.tab-item.is-active')
  if (!container || !active) return
  const tabRect = active.getBoundingClientRect()
  const viewRect = container.getBoundingClientRect()
  if (tabRect.left < viewRect.left + 4 || tabRect.right > viewRect.right - 4) {
    const target =
      container.scrollLeft + (tabRect.left - viewRect.left) - (viewRect.width - tabRect.width) / 2
    container.scrollTo({ left: Math.max(0, target), behavior: 'smooth' })
  }
}

watch(
  () => [route.fullPath, tabs.value.length],
  () => {
    void scrollActiveIntoView()
  },
  { immediate: true, flush: 'post' },
)

function handleWheel(event: WheelEvent): void {
  const container = viewportRef.value
  if (!container) return
  if (Math.abs(event.deltaY) > Math.abs(event.deltaX) && event.deltaY !== 0) {
    container.scrollLeft += event.deltaY
    event.preventDefault()
  }
}

function hasClosableLeft(tab: TabItem): boolean {
  const index = tabs.value.findIndex((item) => item.fullPath === tab.fullPath)
  return index > 0 && tabs.value.slice(0, index).some((item) => !item.affix)
}

function hasClosableRight(tab: TabItem): boolean {
  const index = tabs.value.findIndex((item) => item.fullPath === tab.fullPath)
  return index >= 0 && tabs.value.slice(index + 1).some((item) => !item.affix)
}

function hasClosableOthers(tab: TabItem): boolean {
  return tabs.value.some((item) => item.fullPath !== tab.fullPath && !item.affix)
}

function hasAnyClosable(): boolean {
  return tabs.value.some((item) => !item.affix)
}

function buildMenuItems(tab: TabItem | undefined): any[] {
  if (!tab) return []
  return [
    { key: 'refresh', label: '刷新页面', icon: h(ReloadOutlined) },
    { type: 'divider' },
    { key: 'close', label: '关闭当前', icon: h(CloseOutlined), disabled: Boolean(tab.affix) },
    { key: 'close-others', label: '关闭其他', disabled: !hasClosableOthers(tab) },
    { key: 'close-left', label: '关闭左侧', disabled: !hasClosableLeft(tab) },
    { key: 'close-right', label: '关闭右侧', disabled: !hasClosableRight(tab) },
    { key: 'close-all', label: '全部关闭', disabled: !hasAnyClosable() },
  ]
}

const moreMenuItems = computed(() => buildMenuItems(activeTab.value))

function closeTab(tab: TabItem): void {
  if (tab.affix) return
  const index = tabs.value.findIndex((item) => item.fullPath === tab.fullPath)
  const wasActive = isActive(tab)
  tabsStore.removeTab(tab.fullPath)
  if (!wasActive) return
  const next = tabs.value[index] || tabs.value[index - 1] || tabs.value[0]
  void router.push(next?.fullPath || '/')
}

function closeOthers(tab: TabItem): void {
  tabsStore.closeOthers(tab.fullPath)
  if (!tabs.value.some((item) => item.fullPath === route.fullPath)) {
    void router.push(tab.fullPath)
  }
}

function closeLeft(tab: TabItem): void {
  tabsStore.closeLeft(tab.fullPath)
  if (!tabs.value.some((item) => item.fullPath === route.fullPath)) {
    void router.push(tab.fullPath)
  }
}

function closeRight(tab: TabItem): void {
  tabsStore.closeRight(tab.fullPath)
  if (!tabs.value.some((item) => item.fullPath === route.fullPath)) {
    void router.push(tab.fullPath)
  }
}

function closeAll(): void {
  tabsStore.closeAll()
  if (!tabs.value.some((item) => item.fullPath === route.fullPath)) {
    const next = tabs.value.find((item) => item.affix) || tabs.value[0]
    void router.push(next?.fullPath || '/')
  }
}

function refreshTab(tab: TabItem): void {
  if (isActive(tab)) {
    tabsStore.reload()
  } else {
    void router.push(tab.fullPath)
  }
}

function runCommand(key: string, tab: TabItem): void {
  switch (key) {
    case 'refresh':
      refreshTab(tab)
      break
    case 'close':
      closeTab(tab)
      break
    case 'close-others':
      closeOthers(tab)
      break
    case 'close-left':
      closeLeft(tab)
      break
    case 'close-right':
      closeRight(tab)
      break
    case 'close-all':
      closeAll()
      break
    default:
      break
  }
}

function handleMoreCommand(event: { key: string | number }): void {
  if (activeTab.value) runCommand(String(event.key), activeTab.value)
}

function handleContextCommand(event: { key: string | number }, tab: TabItem): void {
  runCommand(String(event.key), tab)
}
</script>

<template>
  <div class="tabs-bar" :class="{ 'is-line': isLineStyle }">
    <div ref="viewportRef" class="tabs-bar__viewport" @wheel="handleWheel">
      <a-dropdown
        v-for="tab in tabs"
        :key="tab.fullPath"
        :trigger="['contextmenu']"
        placement="bottomLeft"
      >
        <div
          class="tab-item"
          :class="{ 'is-active': isActive(tab), 'is-affix': tab.affix }"
          role="tab"
          :aria-selected="isActive(tab)"
          :tabindex="isActive(tab) ? 0 : -1"
          @click="openTab(tab)"
          @keydown.enter="openTab(tab)"
        >
          <component
            :is="getTabIcon(tab)"
            v-if="getTabIcon(tab)"
            class="tab-item__icon"
          />
          <span class="tab-item__title">{{ tab.title }}</span>
          <button
            v-if="!tab.affix"
            type="button"
            class="tab-item__close"
            :aria-label="`关闭 ${tab.title}`"
            @click.stop="closeTab(tab)"
          >
            <CloseOutlined />
          </button>
        </div>
        <template #overlay>
          <a-menu
            :items="buildMenuItems(tab)"
            @click="(event: any) => handleContextCommand(event, tab)"
          />
        </template>
      </a-dropdown>
    </div>

    <div class="tabs-bar__actions">
      <span class="tabs-bar__count">{{ tabs.length }} 个标签</span>
      <a-dropdown trigger="click" placement="bottomRight">
        <button type="button" class="tabs-bar__more" aria-label="标签页操作">
          <DownOutlined />
        </button>
        <template #overlay>
          <a-menu :items="moreMenuItems" @click="handleMoreCommand" />
        </template>
      </a-dropdown>
    </div>
  </div>
</template>

<style scoped lang="less">
.tabs-bar {
  position: sticky;
  top: var(--header-height);
  z-index: 70;
  display: flex;
  align-items: center;
  gap: 8px;
  height: var(--tabsbar-height);
  padding: 0 16px 0 18px;
  background: rgba(255, 255, 255, 0.94);
  border-bottom: 1px solid var(--app-border-light, #eef1f5);
  backdrop-filter: blur(14px);
}

.tabs-bar__viewport {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 5px;
  min-width: 0;
  padding: 2px 2px;
  overflow-x: auto;
  overflow-y: hidden;
  scrollbar-width: none;
}

.tabs-bar__viewport::-webkit-scrollbar {
  display: none;
}

.tab-item {
  position: relative;
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 6px;
  max-width: 210px;
  height: 32px;
  padding: 0 8px 0 11px;
  color: #667085;
  font-size: 13px;
  line-height: 1;
  background: transparent;
  border: 1px solid transparent;
  border-radius: 8px;
  cursor: pointer;
  outline: none;
  user-select: none;
  transition:
    color 0.18s ease,
    background-color 0.18s ease,
    border-color 0.18s ease;
}

.tab-item:hover {
  color: #344054;
  background: #f6f8fa;
}

.tab-item:focus-visible {
  box-shadow: 0 0 0 2px rgba(var(--primary-rgb), 0.25);
}

.tab-item.is-active {
  color: var(--color-primary, #1677ff);
  font-weight: 600;
  background: color-mix(in srgb, var(--color-primary, #1677ff) 7%, #fff);
  border-color: color-mix(in srgb, var(--color-primary, #1677ff) 18%, #fff);
}

.tab-item.is-affix {
  padding-right: 11px;
}

.tab-item__icon {
  flex: 0 0 auto;
  font-size: 13px;
  opacity: 0.86;
}

.tab-item__title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tab-item__close {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  padding: 0;
  margin-left: 1px;
  margin-right: -3px;
  color: inherit;
  font-size: 9px;
  background: transparent;
  border: 0;
  border-radius: 5px;
  cursor: pointer;
  opacity: 0;
  transition:
    opacity 0.16s ease,
    background-color 0.16s ease;
}

.tab-item:hover .tab-item__close,
.tab-item.is-active .tab-item__close,
.tab-item__close:focus-visible {
  opacity: 0.58;
}

.tab-item__close:hover {
  color: var(--color-primary, #1677ff);
  background: rgba(var(--primary-rgb, 22, 119, 255), 0.12);
  opacity: 1 !important;
}

.tabs-bar__actions {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 8px;
  padding-left: 8px;
  border-left: 1px solid var(--app-border-light, #eef1f5);
}

.tabs-bar__count {
  color: #98a2b3;
  font-size: 11px;
  white-space: nowrap;
}

.tabs-bar__more {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  padding: 0;
  color: #667085;
  font-size: 11px;
  background: transparent;
  border: 0;
  border-radius: 8px;
  cursor: pointer;
  transition:
    color 0.18s ease,
    background-color 0.18s ease;
}

.tabs-bar__more:hover {
  color: var(--color-primary, #1677ff);
  background: rgba(var(--primary-rgb, 22, 119, 255), 0.07);
}

/* 简约线条风格 */
.tabs-bar.is-line {
  padding-inline: 16px;
}

.tabs-bar.is-line .tabs-bar__viewport {
  align-self: stretch;
  gap: 0;
  padding: 0;
}

.tabs-bar.is-line .tab-item {
  height: 100%;
  padding: 0 12px;
  border: 0;
  border-radius: 0;
  background: transparent !important;
}

.tabs-bar.is-line .tab-item:hover {
  color: var(--color-primary, #1677ff);
}

.tabs-bar.is-line .tab-item.is-active::after {
  position: absolute;
  right: 12px;
  bottom: 0;
  left: 12px;
  height: 2px;
  background: var(--color-primary, #1677ff);
  border-radius: 2px 2px 0 0;
  content: '';
}

@media (max-width: 767px) {
  .tabs-bar {
    padding: 0 10px;
  }

  .tabs-bar__count {
    display: none;
  }

  .tabs-bar__actions {
    padding-left: 4px;
  }
}
</style>
