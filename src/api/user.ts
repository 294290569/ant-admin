import { http } from '@/utils/http'
import type {
  PageResult,
  UserDetail,
  UserItem,
  UserPayload,
  UserQuery,
} from '@/types'

export function getUserListApi(params: UserQuery): Promise<PageResult<UserItem>> {
  return http.get<PageResult<UserItem>>('/users', params)
}

export function getUserDetailApi(id: number): Promise<UserDetail> {
  return http.get<UserDetail>(`/users/${id}`)
}

export function createUserApi(data: UserPayload): Promise<UserItem> {
  return http.post<UserItem>('/users', data)
}

export function updateUserApi(id: number, data: UserPayload): Promise<UserItem> {
  return http.put<UserItem>(`/users/${id}`, data)
}

export function deleteUserApi(id: number): Promise<null> {
  return http.delete<null>(`/users/${id}`)
}

export function batchDeleteUsersApi(ids: number[]): Promise<{ removed: number }> {
  return http.delete<{ removed: number }>('/users/batch', { ids })
}

export function updateUserStatusApi(id: number, status: 0 | 1): Promise<UserItem> {
  return http.put<UserItem>(`/users/${id}/status`, { status })
}

export function resetUserPasswordApi(id: number): Promise<{ password: string }> {
  return http.post<{ password: string }>(`/users/${id}/reset-password`)
}
