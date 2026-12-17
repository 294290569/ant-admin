export type Gender = 'male' | 'female' | 'unknown'

export interface RoleItem {
  id: number
  name: string
  code: string
  description: string
  status: 0 | 1
  /** 系统内置角色不可删除、禁用或修改权限 */
  isSystem: boolean
  menuIds: number[]
  userCount: number
  createdAt: string
}

export interface RolePayload {
  name: string
  code: string
  description?: string
  status: 0 | 1
  menuIds?: number[]
}

export interface RoleOption {
  label: string
  value: number
  code: string
  disabled?: boolean
}

export interface RoleQuery {
  pageNum: number
  pageSize: number
  keyword?: string
  status?: 0 | 1
}

/** 登录用户 / 列表用户共用的安全字段（不包含密码） */
export interface UserItem {
  id: number
  username: string
  nickname: string
  gender: Gender
  phone: string
  email: string
  department: string
  roleId: number
  roleName: string
  status: 0 | 1
  avatarColor: string
  remark?: string
  createdAt: string
  lastLoginAt?: string
}

export interface UserQuery {
  pageNum: number
  pageSize: number
  keyword?: string
  roleId?: number
  status?: 0 | 1
  startDate?: string
  endDate?: string
}

export interface UserPayload {
  username: string
  nickname: string
  gender: Gender
  phone: string
  email: string
  department: string
  roleId: number
  status: 0 | 1
  password?: string
  remark?: string
}

export interface UserActivity {
  id: number
  title: string
  description: string
  time: string
  type: 'login' | 'operation' | 'security'
}

export interface UserDetail extends UserItem {
  activities: UserActivity[]
}

export interface LoginParams {
  username: string
  password: string
  remember?: boolean
}

export interface LoginResult {
  token: string
  expiresIn: number
}

export interface CurrentUserResult {
  user: UserItem
  roles: string[]
  permissions: string[]
}

export interface ProfilePayload {
  nickname: string
  gender: Gender
  phone: string
  email: string
  remark?: string
}

export interface PasswordPayload {
  oldPassword: string
  newPassword: string
}
