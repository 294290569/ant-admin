/**
 * 页面组件注册表：
 * - `src/views` 下新增任意 .vue 文件后自动注册，无需手动维护 import。
 * - 菜单管理中的“组件路径”使用相对于 views 的路径（不含 .vue），
 *   例如 `system/user/index`、`business/order/detail`。
 */
const viewModules = import.meta.glob('/src/views/**/*.vue')

export const viewComponentMap: Record<string, () => Promise<unknown>> = {}

Object.entries(viewModules).forEach(([filePath, loader]) => {
  const key = filePath
    .replace(/^\/src\/views\//, '')
    .replace(/\.vue$/, '')
  viewComponentMap[key] = loader
})

export function normalizeComponentKey(key?: string): string {
  return (key || '').trim().replace(/^\/+/, '').replace(/^src\/views\//, '').replace(/\.vue$/, '')
}

export function resolveViewComponent(key?: string): (() => Promise<unknown>) | undefined {
  const normalized = normalizeComponentKey(key)
  return normalized ? viewComponentMap[normalized] : undefined
}

/** 菜单表单里可选的页面组件（排除登录页与错误页） */
export const availableViewComponents = Object.keys(viewComponentMap)
  .filter((key) => !key.startsWith('login/') && !key.startsWith('error/'))
  .sort()

export const viewComponentOptions = availableViewComponents.map((key) => ({
  label: key,
  value: key,
}))
