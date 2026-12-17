import { http } from '@/utils/http'
import type {
  CurrentUserResult,
  LoginParams,
  LoginResult,
  MenuItem,
  PasswordPayload,
  ProfilePayload,
  UserItem,
} from '@/types'

/** 登录 */
export function loginApi(data: LoginParams): Promise<LoginResult> {
  return http.post<LoginResult>('/auth/login', data)
}

/** 退出登录 */
export function logoutApi(): Promise<null> {
  return http.post<null>('/auth/logout')
}

/** 获取当前登录用户、角色与权限标识 */
export function getUserInfoApi(): Promise<CurrentUserResult> {
  return http.get<CurrentUserResult>('/auth/user-info')
}

/** 获取当前用户可访问的动态菜单树 */
export function getUserMenusApi(): Promise<MenuItem[]> {
  return http.get<MenuItem[]>('/auth/menus')
}

/** 更新当前用户资料 */
export function updateProfileApi(data: ProfilePayload): Promise<UserItem> {
  return http.put<UserItem>('/auth/profile', data)
}

/** 修改当前用户密码 */
export function updatePasswordApi(data: PasswordPayload): Promise<null> {
  return http.put<null>('/auth/password', data)
}
