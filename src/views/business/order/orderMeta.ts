import { ORDER_CHANNEL_MAP, ORDER_STATUS_META, PAYMENT_METHOD_LABELS } from '@/config/order'
import type { OrderChannel, OrderStatus, PaymentMethod } from '@/types'

/** 订单展示文案统一从 config 读取，保证列表 / 详情 / 导出 / 表单口径一致 */

export function getOrderStatusLabel(status: OrderStatus | string): string {
  if (!status) return '未知状态'
  return ORDER_STATUS_META[status as OrderStatus]?.label ?? String(status)
}

export function getChannelLabel(channel: OrderChannel | string): string {
  if (!channel) return '未知渠道'
  return ORDER_CHANNEL_MAP[channel as OrderChannel]?.label ?? String(channel)
}

export function getPaymentMethodLabel(method: PaymentMethod | string): string {
  if (!method) return '—'
  return PAYMENT_METHOD_LABELS[method as PaymentMethod] ?? String(method)
}
