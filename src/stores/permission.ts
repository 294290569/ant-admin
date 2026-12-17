import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { RouteRecordRaw } from 'vue-router'
import router from '@/router'
import { getUserInfoApi, getUserMenusApi } from '@/api/auth'
import { resolveViewComponent } from '@/router/componentMap'
import type { MenuItem } from '@/types'
import { flattenTree } from '@/utils/tree'
import { useAuthStore } from './auth'
import { useTabsStore } from './tabs'

export const usePermissionStore = defineStore('permission', () => {
  const menus = ref<MenuItem[]>([])
  const routesReady = ref(false)
  let removeRouteCallbacks: Array<() => void> = []

  const firstAccessiblePath = computed(() => {
    const pages = flattenTree(menus.value).filter(
      (menu) =>
        menu.type === 'menu' &&
        Boolean(menu.path) &&
        !menu.path!.includes(':') &&
        Boolean(menu.component),
    )
    const preferred =
      pages.find((menu) => menu.path === '/dashboard' && !menu.hidden) ||
      pages.find((menu) => !menu.hidden) ||
      pages[0]
    return preferred?.path || ''
  })

  function clearDynamicRoutes(): void {
    removeRouteCallbacks.forEach((remove) => remove())
    removeRouteCallbacks = []
  }

  function buildRoutes(tree: MenuItem[]): void {
    clearDynamicRoutes()
    const pages = flattenTree(tree).filter(
      (menu) => menu.type === 'menu' && menu.path && menu.component,
    )
    pages.forEach((menu) => {
      const loader = resolveViewComponent(menu.component)
      if (!loader) {
        console.warn(
          `[router] 菜单「${menu.title}」配置的组件 "${menu.component}" 不存在，已跳过该路由`,
        )
        return
      }
      const route = {
        path: menu.path!,
        name: `Menu_${menu.id}`,
        component: loader as RouteRecordRaw['component'],
        meta: {
          title: menu.title,
          icon: menu.icon,
          menuId: menu.id,
          permission: menu.permission,
          activeMenu: menu.activeMenu || undefined,
          hidden: menu.hidden,
          componentKey: menu.component,
          affix: menu.path === '/dashboard',
        },
      } as RouteRecordRaw
      const remove = router.addRoute('Root', route)
      removeRouteCallbacks.push(remove)
    })
    routesReady.value = true
  }

  async function loadMenus(): Promise<void> {
    const tree = await getUserMenusApi()
    menus.value = tree
    buildRoutes(tree)
    const tabsStore = useTabsStore()
    tabsStore.ensureAffixTabs(tree)
    tabsStore.pruneInvalid((tab) => router.resolve(tab.fullPath).name !== 'NotFound')
  }

  /**
   * 重新拉取用户信息与菜单并重建动态路由。
   * 菜单 / 角色权限保存后调用，使配置即时生效。
   */
  async function refreshAccess(): Promise<void> {
    const authStore = useAuthStore()
    const tabsStore = useTabsStore()
    const [tree, info] = await Promise.all([getUserMenusApi(), getUserInfoApi()])
    authStore.applyUserInfo(info)
    menus.value = tree
    buildRoutes(tree)
    tabsStore.ensureAffixTabs(tree)
    tabsStore.pruneInvalid((tab) => router.resolve(tab.fullPath).name !== 'NotFound')
  }

  function reset(): void {
    clearDynamicRoutes()
    menus.value = []
    routesReady.value = false
  }

  return {
    menus,
    routesReady,
    firstAccessiblePath,
    loadMenus,
    refreshAccess,
    reset,
  }
})
