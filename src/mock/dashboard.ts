import dayjs from 'dayjs'
import { ORDER_CHANNELS, PRODUCT_CATALOG } from '@/config/order'
import type {
  ChannelShareItem,
  DashboardOverview,
  DashboardStat,
  DashboardTodo,
  DashboardTrend,
  OrderRecord,
  TopProduct,
} from '@/types'
import type { MockDb } from './db'

function percentChange(current: number, previous: number): number {
  if (!previous) return current > 0 ? 100 : 0
  return Math.round(((current - previous) / previous) * 1000) / 10
}

export function buildDashboardOverview(db: MockDb, range: 7 | 30): DashboardOverview {
  const now = dayjs()
  const currentStart = now.subtract(range - 1, 'day').startOf('day')
  const previousStart = currentStart.subtract(range, 'day')
  const previousEnd = currentStart.subtract(1, 'millisecond')

  const allValidOrders = db.orders.filter((order) => order.status !== 'cancelled')
  const inRange = (order: OrderRecord, start: dayjs.Dayjs, end: dayjs.Dayjs) => {
    const time = dayjs(order.createdAt).valueOf()
    return time >= start.valueOf() && time <= end.valueOf()
  }

  const currentOrders = allValidOrders.filter((order) => inRange(order, currentStart, now))
  const previousOrders = allValidOrders.filter((order) => inRange(order, previousStart, previousEnd))

  const calc = (orders: OrderRecord[]) => {
    const revenue = orders.reduce((total, order) => total + order.amount, 0)
    const count = orders.length
    const customers = new Set(orders.map((order) => order.customerPhone)).size
    const avg = count ? revenue / count : 0
    return { revenue, count, customers, avg }
  }

  const current = calc(currentOrders)
  const previous = calc(previousOrders)

  const sparklineDays = Array.from({ length: 7 }, (_, index) => now.subtract(6 - index, 'day'))
  const dailyRows = sparklineDays.map((day) => {
    const dayStart = day.startOf('day').valueOf()
    const dayEnd = day.endOf('day').valueOf()
    const dayOrders = allValidOrders.filter((order) => {
      const time = dayjs(order.createdAt).valueOf()
      return time >= dayStart && time <= dayEnd
    })
    const revenue = dayOrders.reduce((total, order) => total + order.amount, 0)
    return {
      revenue,
      orders: dayOrders.length,
      customers: new Set(dayOrders.map((order) => order.customerPhone)).size,
      avg: dayOrders.length ? revenue / dayOrders.length : 0,
    }
  })
  const stats: DashboardStat[] = [
    {
      key: 'revenue',
      title: '销售额',
      value: Math.round(current.revenue),
      prefix: '¥',
      precision: 0,
      trend: percentChange(current.revenue, previous.revenue),
      comparison: `较前 ${range} 天`,
      sparkline: dailyRows.map((item) => Math.round(item.revenue)),
    },
    {
      key: 'orders',
      title: '有效订单',
      value: current.count,
      suffix: '笔',
      trend: percentChange(current.count, previous.count),
      comparison: `较前 ${range} 天`,
      sparkline: dailyRows.map((item) => item.orders),
    },
    {
      key: 'customers',
      title: '成交客户',
      value: current.customers,
      suffix: '位',
      trend: percentChange(current.customers, previous.customers),
      comparison: `较前 ${range} 天`,
      sparkline: dailyRows.map((item) => item.customers),
    },
    {
      key: 'avgOrderValue',
      title: '平均客单价',
      value: Math.round(current.avg * 100) / 100,
      prefix: '¥',
      precision: 2,
      trend: percentChange(current.avg, previous.avg),
      comparison: `较前 ${range} 天`,
      sparkline: dailyRows.map((item) => Math.round(item.avg)),
    },
  ]

  const dates: string[] = []
  const revenue: number[] = []
  const orders: number[] = []
  for (let offset = range - 1; offset >= 0; offset -= 1) {
    const day = now.subtract(offset, 'day')
    const start = day.startOf('day').valueOf()
    const end = day.endOf('day').valueOf()
    const dayOrders = allValidOrders.filter((order) => {
      const time = dayjs(order.createdAt).valueOf()
      return time >= start && time <= end
    })
    dates.push(day.format('MM-DD'))
    revenue.push(dayOrders.reduce((total, order) => total + order.amount, 0))
    orders.push(dayOrders.length)
  }
  const trend: DashboardTrend = { dates, revenue, orders }

  const channelTotals = new Map<string, number>()
  currentOrders.forEach((order) => {
    channelTotals.set(order.channel, (channelTotals.get(order.channel) || 0) + order.amount)
  })
  const channelShare: ChannelShareItem[] = ORDER_CHANNELS.map((channel) => ({
    name: channel.label,
    value: channelTotals.get(channel.value) || 0,
    color: channel.color,
  })).filter((item) => item.value > 0)

  const productTotals = new Map<string, { sales: number; revenue: number }>()
  currentOrders.forEach((order) => {
    const prev = productTotals.get(order.productName) || { sales: 0, revenue: 0 }
    productTotals.set(order.productName, {
      sales: prev.sales + order.quantity,
      revenue: prev.revenue + order.amount,
    })
  })
  const productColors = ['#1677ff', '#0ea5a4', '#8b5cf6', '#f59e0b', '#ec4899']
  const topProducts: TopProduct[] = [...productTotals.entries()]
    .map(([name, value]) => {
      const catalog = PRODUCT_CATALOG.find((product) => product.value === name)
      return {
        name,
        category: catalog?.category || '精选商品',
        sales: value.sales,
        revenue: value.revenue,
        ratio: current.revenue ? Math.round((value.revenue / current.revenue) * 1000) / 10 : 0,
        color: catalog?.color || '#1677ff',
      }
    })
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5)
    .map((item, index) => ({ ...item, color: productColors[index] }))

  const recentOrders = db.orders
    .filter((order) => inRange(order, currentStart, now))
    .sort((a, b) => dayjs(b.createdAt).valueOf() - dayjs(a.createdAt).valueOf())
    .slice(0, 5)

  const paidCount = db.orders.filter((order) => order.status === 'paid').length
  const pendingCount = db.orders.filter((order) => order.status === 'pending').length
  const todos: DashboardTodo[] = [
    {
      id: 1,
      title: `${paidCount || 1} 笔订单等待发货`,
      description: '优先处理待发货订单，保障 24 小时履约时效',
      priority: 'high',
      deadline: now.hour(18).minute(0).format('MM月DD日 HH:mm'),
      done: false,
    },
    {
      id: 2,
      title: `${pendingCount || 1} 笔订单待客户付款`,
      description: '建议发送付款提醒，降低超时取消率',
      priority: 'medium',
      deadline: now.add(1, 'day').hour(12).minute(0).format('MM月DD日 HH:mm'),
      done: false,
    },
    {
      id: 3,
      title: '3 款商品库存低于安全线',
      description: '原木升降桌、柔光护眼台灯等需尽快补货',
      priority: 'medium',
      deadline: now.add(2, 'day').hour(18).minute(0).format('MM月DD日 HH:mm'),
      done: false,
    },
    {
      id: 4,
      title: '本周高价值客户回访',
      description: '5 位本月成交额过万的客户待回访',
      priority: 'low',
      deadline: now.add(4, 'day').hour(18).minute(0).format('MM月DD日 HH:mm'),
      done: false,
    },
  ]

  return {
    range,
    generatedAt: now.toISOString(),
    stats,
    trend,
    channelShare,
    topProducts,
    recentOrders,
    todos,
  }
}
