/**
 * 写操作相关权限码。
 * 命中任意一项视为可编辑角色；一项都没有（如 viewer / 财务 / 审计）则视为只读视角。
 */
export const WRITE_PERMISSIONS = [
  'business:order:add',
  'business:order:edit',
  'business:order:delete',
  'system:user:add',
  'system:user:edit',
  'system:user:delete',
  'system:user:reset',
  'system:role:add',
  'system:role:edit',
  'system:role:delete',
  'system:role:assign',
  'system:menu:add',
  'system:menu:edit',
  'system:menu:delete',
]

type PermissionChecker = (value?: string | string[]) => boolean

export function isReadOnly(check: PermissionChecker): boolean {
  return !WRITE_PERMISSIONS.some((code) => check(code))
}
