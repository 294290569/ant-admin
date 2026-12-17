import { http } from '@/utils/http'
import type { OrderPayload, OrderQuery, OrderRecord, PageResult } from '@/types'

export function getOrderListApi(params: OrderQuery): Promise<PageResult<OrderRecord>> {
  return http.get<PageResult<OrderRecord>>('/orders', params)
}

export function getOrderDetailApi(id: number): Promise<OrderRecord> {
  return http.get<OrderRecord>(`/orders/${id}`)
}

export function createOrderApi(data: OrderPayload): Promise<OrderRecord> {
  return http.post<OrderRecord>('/orders', data)
}

export function updateOrderApi(id: number, data: OrderPayload): Promise<OrderRecord> {
  return http.put<OrderRecord>(`/orders/${id}`, data)
}

export function deleteOrderApi(id: number): Promise<null> {
  return http.delete<null>(`/orders/${id}`)
}

export function batchDeleteOrdersApi(ids: number[]): Promise<{ removed: number }> {
  return http.delete<{ removed: number }>('/orders/batch', { ids })
}
