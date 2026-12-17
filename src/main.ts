import { createApp } from 'vue'
import { createPinia } from 'pinia'
import Antd, { message } from 'ant-design-vue'
import dayjs from 'dayjs'
import 'dayjs/locale/zh-cn'
import 'ant-design-vue/dist/reset.css'
import 'nprogress/nprogress.css'
import '@/styles/index.less'
import App from './App.vue'
import router from './router'
import { setupRouterGuard } from './router/guard'
import { permission } from '@/directives/permission'
import { setUnauthorizedHandler, setupMockAdapter } from '@/utils/http'
import { useAuthStore } from '@/stores/auth'
import { usePermissionStore } from '@/stores/permission'
import { useTabsStore } from '@/stores/tabs'

dayjs.locale('zh-cn')

async function bootstrap(): Promise<void> {
  const app = createApp(App)
  const pinia = createPinia()

  app.use(pinia)
  app.use(Antd)
  app.directive('permission', permission)

  // 401 统一处理：清理登录态、动态路由与标签页，并带 redirect 回到登录页
  setUnauthorizedHandler(() => {
    const authStore = useAuthStore()
    const permissionStore = usePermissionStore()
    const tabsStore = useTabsStore()
    authStore.resetAuth()
    permissionStore.reset()
    tabsStore.reset()
    const currentPath = router.currentRoute.value.fullPath
    if (router.currentRoute.value.path !== '/login') {
      void router.replace({
        path: '/login',
        query: currentPath && currentPath !== '/' ? { redirect: currentPath } : {},
      })
      message.warning('登录状态已失效，请重新登录')
    }
  })

  // 先启用 Mock 适配器，再注册路由与挂载，确保守卫中的首次请求被正确拦截
  await setupMockAdapter()
  setupRouterGuard(router)
  app.use(router)
  await router.isReady()
  app.mount('#app')
}

void bootstrap()
