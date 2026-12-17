import { http } from '@/utils/http'
import type { MenuItem, MenuPayload } from '@/types'

export function getMenuTreeApi(): Promise<MenuItem[]> {
  return http.get<MenuItem[]>('/menus/tree')
}

export function createMenuApi(data: MenuPayload): Promise<MenuItem> {
  return http.post<MenuItem>('/menus', data)
}

export function updateMenuApi(id: number, data: MenuPayload): Promise<MenuItem> {
  return http.put<MenuItem>(`/menus/${id}`, data)
}

export function deleteMenuApi(id: number): Promise<null> {
  return http.delete<null>(`/menus/${id}`)
}
