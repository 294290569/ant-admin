import type { Directive, DirectiveBinding } from 'vue'
import { useAuthStore } from '@/stores/auth'

type PermissionValue = string | string[] | undefined

function applyPermission(el: HTMLElement, binding: DirectiveBinding<PermissionValue>): void {
  const authStore = useAuthStore()
  const allowed = authStore.hasPermission(binding.value)
  if (!allowed) {
    if (el.dataset.permissionHidden !== '1') {
      el.dataset.permissionHidden = '1'
      el.dataset.permissionDisplay = el.style.display
      el.style.display = 'none'
    }
    return
  }
  if (el.dataset.permissionHidden === '1') {
    el.style.display = el.dataset.permissionDisplay || ''
    delete el.dataset.permissionHidden
    delete el.dataset.permissionDisplay
  }
}

/**
 * 按钮级权限指令：
 *   <a-button v-permission="'system:user:add'">新增</a-button>
 *   <a-button v-permission="['system:user:edit', 'system:user:add']">…</a-button>  // 满足任一
 * 超级管理员（*:*:*）默认放行；无权限时隐藏元素。
 */
export const permission: Directive<HTMLElement, PermissionValue> = {
  mounted: applyPermission,
  updated: applyPermission,
}
