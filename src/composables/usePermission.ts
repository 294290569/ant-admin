import { useAuthStore } from '@/stores/auth'

/** 在脚本中判断按钮 / 操作权限，配合 v-permission 指令使用 */
export function usePermission() {
  const authStore = useAuthStore()

  const hasPermission = (permission?: string | string[]): boolean =>
    authStore.hasPermission(permission)

  return { hasPermission }
}
