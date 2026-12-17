import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { RouteLocationNormalizedLoaded } from 'vue-router'
import type { MenuItem } from '@/types'
import { flattenTree } from '@/utils/tree'
import { useAppStore } from './app'

const TABS_KEY = 'ant-admin:tabs'
const DASHBOARD_PATH = '/dashboard'

export interface TabItem {
  path: string
  fullPath: string
  title: string
  icon?: string
  affix?: boolean
}

function isTabItem(value: unknown): value is TabItem {
  if (!value || typeof value !== 'object') return false
  const tab = value as Partial<TabItem>
  return typeof tab.path === 'string' && typeof tab.fullPath === 'string' && typeof tab.title === 'string'
}

export const useTabsStore = defineStore('tabs', () => {
  const appStore = useAppStore()
  const tabs = ref<TabItem[]>([])
  const reloadSeq = ref(0)

  function restore(): void {
    if (!appStore.settings.persistTabs) return
    try {
      const raw = localStorage.getItem(TABS_KEY)
      if (!raw) return
      const parsed: unknown = JSON.parse(raw)
      if (Array.isArray(parsed)) tabs.value = parsed.filter(isTabItem)
    } catch {
      tabs.value = []
    }
  }
  restore()

  function persist(): void {
    try {
      if (appStore.settings.persistTabs) {
        localStorage.setItem(TABS_KEY, JSON.stringify(tabs.value))
      } else {
        localStorage.removeItem(TABS_KEY)
      }
    } catch {
      // ignore
    }
  }

  function addTab(route: RouteLocationNormalizedLoaded): void {
    if (!route.meta?.title) return
    if (['/login', '/404'].includes(route.path)) return
    const fullPath = route.fullPath
    if (tabs.value.some((tab) => tab.fullPath === fullPath)) return
    tabs.value.push({
      path: route.path,
      fullPath,
      title: route.meta.title,
      icon: route.meta.icon,
      affix: Boolean(route.meta.affix),
    })
    persist()
  }

  /** 根据当前用户可访问的菜单刷新固定标签（工作台） */
  function ensureAffixTabs(menus: MenuItem[]): void {
    const flat = flattenTree(menus)
    const dashboard = flat.find((menu) => menu.path === DASHBOARD_PATH && menu.type === 'menu')
    tabs.value = tabs.value.filter((tab) => {
      if (tab.affix && tab.path === DASHBOARD_PATH) return Boolean(dashboard)
      return true
    })
    if (dashboard) {
      const exists = tabs.value.find((tab) => tab.path === DASHBOARD_PATH)
      if (!exists) {
        tabs.value.unshift({
          path: DASHBOARD_PATH,
          fullPath: DASHBOARD_PATH,
          title: dashboard.title || '工作台',
          icon: dashboard.icon,
          affix: true,
        })
      } else {
        exists.title = dashboard.title || '工作台'
        exists.icon = dashboard.icon
        exists.affix = true
      }
    }
    persist()
  }

  function removeTab(fullPath: string): void {
    tabs.value = tabs.value.filter((tab) => tab.fullPath !== fullPath || tab.affix)
    persist()
  }

  function keepTabs(keep: (tab: TabItem) => boolean): void {
    tabs.value = tabs.value.filter((tab) => tab.affix || keep(tab))
    persist()
  }

  function closeOthers(fullPath: string): void {
    keepTabs((tab) => tab.fullPath === fullPath)
  }

  function closeLeft(fullPath: string): void {
    const index = tabs.value.findIndex((tab) => tab.fullPath === fullPath)
    if (index < 0) return
    keepTabs((tab) => tabs.value.findIndex((item) => item.fullPath === tab.fullPath) >= index)
  }

  function closeRight(fullPath: string): void {
    const index = tabs.value.findIndex((tab) => tab.fullPath === fullPath)
    if (index < 0) return
    keepTabs((tab) => tabs.value.findIndex((item) => item.fullPath === tab.fullPath) <= index)
  }

  function closeAll(): void {
    tabs.value = tabs.value.filter((tab) => tab.affix)
    persist()
  }

  function pruneInvalid(isValid: (tab: TabItem) => boolean): void {
    tabs.value = tabs.value.filter((tab) => tab.affix || isValid(tab))
    persist()
  }

  function reload(): void {
    reloadSeq.value += 1
  }

  function syncPersistence(): void {
    persist()
  }

  function reset(): void {
    tabs.value = []
    persist()
  }

  return {
    tabs,
    reloadSeq,
    addTab,
    ensureAffixTabs,
    removeTab,
    closeOthers,
    closeLeft,
    closeRight,
    closeAll,
    pruneInvalid,
    reload,
    syncPersistence,
    reset,
  }
})
