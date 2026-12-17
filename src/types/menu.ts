export type MenuType = 'directory' | 'menu' | 'button'

/** 菜单/权限节点，目录、页面、按钮统一建模 */
export interface MenuItem {
  id: number
  parentId: number
  title: string
  type: MenuType
  icon?: string
  path?: string
  component?: string
  permission?: string
  sort: number
  status: 0 | 1
  hidden: boolean
  activeMenu?: string
  remark?: string
  createdAt: string
  children?: MenuItem[]
}

/** 新增/编辑菜单时提交的数据 */
export interface MenuPayload {
  parentId: number
  title: string
  type: MenuType
  icon?: string
  path?: string
  component?: string
  permission?: string
  sort: number
  status: 0 | 1
  hidden: boolean
  activeMenu?: string
  remark?: string
}
