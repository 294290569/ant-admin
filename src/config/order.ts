import type { OrderChannel, OrderStatus, PaymentMethod } from '@/types'

export interface OrderStatusMeta {
  label: string
  color: string
  bg: string
  step: number
}

export const ORDER_STATUS_META: Record<OrderStatus, OrderStatusMeta> = {
  pending: { label: '待付款', color: '#d97706', bg: '#fff7e6', step: 0 },
  paid: { label: '待发货', color: '#1677ff', bg: '#eaf3ff', step: 1 },
  shipped: { label: '已发货', color: '#0891b2', bg: '#e6f8fb', step: 2 },
  completed: { label: '已完成', color: '#059669', bg: '#e9f9f1', step: 3 },
  cancelled: { label: '已取消', color: '#667085', bg: '#f2f4f7', step: -1 },
}

export const ORDER_STATUS_OPTIONS = (
  Object.entries(ORDER_STATUS_META) as Array<[OrderStatus, OrderStatusMeta]>
).map(([value, meta]) => ({ label: meta.label, value }))

export const ORDER_CHANNELS: Array<{ label: string; value: OrderChannel; color: string }> = [
  { label: '线上商城', value: 'online', color: '#1677ff' },
  { label: '线下门店', value: 'store', color: '#0ea5a4' },
  { label: '微信小程序', value: 'wechat', color: '#10b981' },
  { label: '抖音小店', value: 'douyin', color: '#8b5cf6' },
]

export const ORDER_CHANNEL_MAP = Object.fromEntries(
  ORDER_CHANNELS.map((item) => [item.value, item]),
) as Record<OrderChannel, { label: string; value: OrderChannel; color: string }>

export const ORDER_CHANNEL_OPTIONS = ORDER_CHANNELS.map(({ label, value }) => ({ label, value }))

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  wechat: '微信支付',
  alipay: '支付宝',
  card: '银行卡',
  balance: '余额支付',
}

export const PAYMENT_METHOD_OPTIONS = (
  Object.entries(PAYMENT_METHOD_LABELS) as Array<[PaymentMethod, string]>
).map(([value, label]) => ({ label, value }))

export interface ProductOption {
  label: string
  value: string
  sku: string
  category: string
  unitPrice: number
  color: string
}

/** 演示商品目录，订单新增 / 编辑 / 独立表单页共用 */
export const PRODUCT_CATALOG: ProductOption[] = [
  { label: '云感人体工学椅', value: '云感人体工学椅', sku: 'SKU-A101', category: '办公家具', unitPrice: 1299, color: '#1677ff' },
  { label: '原木升降桌', value: '原木升降桌', sku: 'SKU-A102', category: '办公家具', unitPrice: 1899, color: '#0ea5a4' },
  { label: '柔光护眼台灯', value: '柔光护眼台灯', sku: 'SKU-B201', category: '照明电器', unitPrice: 299, color: '#f59e0b' },
  { label: '智能香薰机', value: '智能香薰机', sku: 'SKU-B202', category: '生活电器', unitPrice: 399, color: '#8b5cf6' },
  { label: '便携随行咖啡杯', value: '便携随行咖啡杯', sku: 'SKU-C301', category: '生活好物', unitPrice: 129, color: '#ec4899' },
  { label: '羊毛混纺盖毯', value: '羊毛混纺盖毯', sku: 'SKU-C302', category: '家居纺织', unitPrice: 259, color: '#14b8a6' },
  { label: '无线降噪耳机', value: '无线降噪耳机', sku: 'SKU-D401', category: '数码配件', unitPrice: 699, color: '#6366f1' },
  { label: '机械键盘 K2', value: '机械键盘 K2', sku: 'SKU-D402', category: '数码配件', unitPrice: 459, color: '#f97316' },
  { label: '桌面收纳套装', value: '桌面收纳套装', sku: 'SKU-E501', category: '办公收纳', unitPrice: 89, color: '#22c55e' },
  { label: '极简陶瓷花器', value: '极简陶瓷花器', sku: 'SKU-E502', category: '家居装饰', unitPrice: 169, color: '#94a3b8' },
  { label: '亚麻肌理抱枕', value: '亚麻肌理抱枕', sku: 'SKU-E503', category: '家居纺织', unitPrice: 99, color: '#eab308' },
  { label: '香氛蜡烛礼盒', value: '香氛蜡烛礼盒', sku: 'SKU-C303', category: '生活好物', unitPrice: 219, color: '#f43f5e' },
]

export const PRODUCT_OPTIONS = PRODUCT_CATALOG.map(({ label, value }) => ({ label, value }))
