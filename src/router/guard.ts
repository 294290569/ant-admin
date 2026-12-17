import type { Router } from 'vue-router'
import NProgress from 'nprogress'
import { useAuthStore } from '@/stores/auth'
import { usePermissionStore } from '@/stores/permission'
import { useTabsStore } from '@/stores/tabs'

NProgress.configure({ showSpinner: false, trickleSpeed: 120, minimum: 0.16, speed: 360 })

const APP_TITLE = import.meta.env.VITE_APP_TITLE || 'Ant Admin'

export function setupRouterGuard(router: Router): void {
  router.beforeEach(async (to) => {
    NProgress.start()
    const authStore = useAuthStore()
    const permissionStore = usePermissionStore()
    const tabsStore = useTabsStore()

    // 未登录：放行登录页，其余跳转登录并记录回跳地址
    if (!authStore.token) {
      if (to.path === '/login') return true
      return {
        path: '/login',
        query: to.fullPath && to.fullPath !== '/' ? { redirect: to.fullPath } : {},
        replace: true,
      }
    }

    // 已登录访问登录页时回到系统首页
    if (to.path === '/login') {
      return { path: '/', replace: true }
    }

    try {
      if (!authStore.user) {
        await authStore.fetchUserInfo()
      }
      if (!permissionStore.routesReady) {
        await permissionStore.loadMenus()
      }

      // 根路径动态重定向到第一个有权限的页面
      if (to.path === '/') {
        return { path: permissionStore.firstAccessiblePath || '/404', replace: true }
      }

      // 首次进入时动态路由尚未注册，to 可能先命中了 404 兜底；路由加载后重新解析
      if (to.name === 'NotFound' && to.path !== '/404') {
        const resolved = router.resolve(to.fullPath)
        if (resolved.name && resolved.name !== 'NotFound') {
          return { path: to.fullPath, replace: true }
        }
      }
      return true
    } catch (error) {
      console.error('[router] 加载用户权限失败：', error)
      authStore.resetAuth()
      permissionStore.reset()
      tabsStore.reset()
      return {
        path: '/login',
        query: to.fullPath && to.fullPath !== '/' ? { redirect: to.fullPath } : {},
        replace: true,
      }
    }
  })

  router.afterEach((to) => {
    NProgress.done()
    const isError = to.name === 'NotFound' || to.name === 'NotFoundPage' || to.path === '/404'
    document.title = to.meta.title ? `${to.meta.title} - ${APP_TITLE}` : APP_TITLE
    if (to.path === '/login' || isError) return
    try {
      useTabsStore().addTab(to)
    } catch (error) {
      console.warn('[tabs] 记录标签页失败：', error)
    }
  })

  router.onError(() => {
    NProgress.done()
  })
}
