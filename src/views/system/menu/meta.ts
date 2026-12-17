import type { Component } from 'vue'
import {
  AppstoreOutlined,
  FileTextOutlined,
  FolderOutlined,
  KeyOutlined,
} from '@ant-design/icons-vue'
import { DEFAULT_MENU_ICON, menuIconMap } from '@/config/icons'
import type { MenuType } from '@/types'

export interface MenuTypeMeta {
  label: string
  /** 节点主色：用于类型标签、图标底座等 */
  color: string
  /** 节点柔和底色 */
  softColor: string
  /** 类型说明，表单切换类型时展示联动提示 */
  hint: string
  icon: Component
}

export const MENU_TYPE_META: Record<MenuType, MenuTypeMeta> = {
  directory: {
    label: '目录',
    color: '#2563eb',
    softColor: '#eff6ff',
    hint: '目录用于组织导航层级，只能挂载在根节点或其他目录下，不会渲染页面。',
    icon: FolderOutlined,
  },
  menu: {
    label: '菜单',
    color: '#0f9d76',
    softColor: '#ecfdf5',
    hint: '菜单对应一个页面路由与页面组件，只能挂载在根节点或目录下。',
    icon: FileTextOutlined,
  },
  button: {
    label: '按钮',
    color: '#d97706',
    softColor: '#fffbeb',
    hint: '按钮是按钮级权限节点，只能挂载在菜单下，不参与路由导航。',
    icon: KeyOutlined,
  },
}

export const MENU_TYPE_OPTIONS: Array<{ label: string; value: MenuType }> = [
  { label: '目录', value: 'directory' },
  { label: '菜单', value: 'menu' },
  { label: '按钮', value: 'button' },
]

export const MENU_STATUS_OPTIONS: Array<{ label: string; value: 0 | 1 }> = [
  { label: '启用', value: 1 },
  { label: '停用', value: 0 },
]

const FALLBACK_ICON_NAME: Record<MenuType, string> = {
  directory: 'FolderOutlined',
  menu: DEFAULT_MENU_ICON,
  button: 'KeyOutlined',
}

/** 优先取已注册图标，缺失时回退到类型默认图标，避免脏数据导致渲染异常 */
export function resolveMenuIcon(name: string | undefined, type: MenuType = 'menu'): Component {
  const iconName = (name || '').trim()
  if (iconName && menuIconMap[iconName]) return menuIconMap[iconName]
  return (
    menuIconMap[FALLBACK_ICON_NAME[type]] ||
    menuIconMap[DEFAULT_MENU_ICON] ||
    AppstoreOutlined
  )
}

/** `SettingOutlined` → `Setting`，用于图标选择器的展示文案 */
export function getIconLabel(name?: string): string {
  const iconName = (name || '').trim()
  return iconName ? iconName.replace(/Outlined$/, '') : ''
}

/** 与 mock 校验保持一致：以 / 开头，仅支持字母、数字、短横线、下划线与 : 参数 */
export const ROUTE_PATH_PATTERN = /^\/[A-Za-z0-9_\-/:]+$/

/** 与 mock 校验保持一致：字母开头，可包含字母、数字、冒号、下划线与短横线 */
export const PERMISSION_PATTERN = /^[a-zA-Z][a-zA-Z0-9:_-]*$/

export function getTypeLabel(type: MenuType): string {
  return MENU_TYPE_META[type]?.label ?? '菜单'
}
