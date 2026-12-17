import { http } from '@/utils/http'
import type {
  PageResult,
  RoleItem,
  RoleOption,
  RolePayload,
  RoleQuery,
} from '@/types'

export function getRoleListApi(params: RoleQuery): Promise<PageResult<RoleItem>> {
  return http.get<PageResult<RoleItem>>('/roles', params)
}

export function getRoleOptionsApi(): Promise<RoleOption[]> {
  return http.get<RoleOption[]>('/roles/options')
}

export function createRoleApi(data: RolePayload): Promise<RoleItem> {
  return http.post<RoleItem>('/roles', data)
}

export function updateRoleApi(id: number, data: RolePayload): Promise<RoleItem> {
  return http.put<RoleItem>(`/roles/${id}`, data)
}

export function deleteRoleApi(id: number): Promise<null> {
  return http.delete<null>(`/roles/${id}`)
}

export function updateRolePermissionsApi(id: number, menuIds: number[]): Promise<null> {
  return http.put<null>(`/roles/${id}/permissions`, { menuIds })
}
