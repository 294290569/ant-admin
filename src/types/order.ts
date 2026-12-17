export type OrderStatus = 'pending' | 'paid' | 'shipped' | 'completed' | 'cancelled'

export type OrderChannel = 'online' | 'store' | 'wechat' | 'douyin'

export type PaymentMethod = 'wechat' | 'alipay' | 'card' | 'balance'

export interface OrderRecord {
  id: number
  orderNo: string
  customerName: string
  customerPhone: string
  address: string
  productName: string
  sku: string
  quantity: number
  unitPrice: number
  amount: number
  channel: OrderChannel
  status: OrderStatus
  paymentMethod: PaymentMethod
  remark?: string
  createdAt: string
  updatedAt: string
  paidAt?: string
  shippedAt?: string
  completedAt?: string
  cancelledAt?: string
}

export interface OrderPayload {
  customerName: string
  customerPhone: string
  address: string
  productName: string
  sku?: string
  quantity: number
  unitPrice: number
  channel: OrderChannel
  status?: OrderStatus
  paymentMethod?: PaymentMethod
  remark?: string
}

export interface OrderQuery {
  pageNum: number
  pageSize: number
  keyword?: string
  status?: OrderStatus
  channel?: OrderChannel
  startDate?: string
  endDate?: string
  sortField?: 'amount' | 'createdAt'
  sortOrder?: 'ascend' | 'descend'
}

export interface DashboardStat {
  key: 'revenue' | 'orders' | 'customers' | 'avgOrderValue'
  title: string
  value: number
  prefix?: string
  suffix?: string
  precision?: number
  trend: number
  comparison: string
  sparkline: number[]
}

export interface DashboardTrend {
  dates: string[]
  revenue: number[]
  orders: number[]
}

export interface ChannelShareItem {
  name: string
  value: number
  color: string
}

export interface TopProduct {
  name: string
  category: string
  sales: number
  revenue: number
  ratio: number
  color: string
}

export interface DashboardTodo {
  id: number
  title: string
  description: string
  priority: 'high' | 'medium' | 'low'
  deadline: string
  done: boolean
}

export interface DashboardOverview {
  range: 7 | 30
  generatedAt: string
  stats: DashboardStat[]
  trend: DashboardTrend
  channelShare: ChannelShareItem[]
  topProducts: TopProduct[]
  recentOrders: OrderRecord[]
  todos: DashboardTodo[]
}
