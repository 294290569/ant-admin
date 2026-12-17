import dayjs from 'dayjs'

export function formatDateTime(value?: string | number | Date, template = 'YYYY-MM-DD HH:mm'): string {
  if (!value) return '-'
  const date = dayjs(value)
  return date.isValid() ? date.format(template) : '-'
}

export function formatDate(value?: string | number | Date): string {
  return formatDateTime(value, 'YYYY-MM-DD')
}

export function formatMoney(value?: number | string, digits = 2): string {
  const numeric = Number(value ?? 0)
  if (Number.isNaN(numeric)) return '0.00'
  return numeric.toLocaleString('zh-CN', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })
}

export function formatNumber(value?: number | string): string {
  const numeric = Number(value ?? 0)
  if (Number.isNaN(numeric)) return '0'
  return numeric.toLocaleString('zh-CN')
}

export function compactNumber(value: number): string {
  if (Math.abs(value) >= 10000) {
    return `${(value / 10000).toFixed(value % 10000 === 0 ? 0 : 1)}万`
  }
  return formatNumber(value)
}

export function relativeTime(value?: string): string {
  if (!value) return '-'
  const target = dayjs(value)
  const diffMinutes = dayjs().diff(target, 'minute')
  if (diffMinutes < 1) return '刚刚'
  if (diffMinutes < 60) return `${diffMinutes} 分钟前`
  const diffHours = Math.floor(diffMinutes / 60)
  if (diffHours < 24) return `${diffHours} 小时前`
  const diffDays = Math.floor(diffHours / 24)
  if (diffDays < 30) return `${diffDays} 天前`
  return target.format('YYYY-MM-DD')
}

export function getGreeting(): string {
  const hour = dayjs().hour()
  if (hour < 6) return '夜深了'
  if (hour < 9) return '早上好'
  if (hour < 12) return '上午好'
  if (hour < 14) return '中午好'
  if (hour < 18) return '下午好'
  return '晚上好'
}

export function getInitial(name?: string): string {
  if (!name) return '?'
  return name.trim().slice(0, 1).toUpperCase()
}

/** 将 7 位 / 11 位手机号中间脱敏 */
export function maskPhone(phone?: string): string {
  if (!phone || phone.length < 7) return phone || '-'
  return `${phone.slice(0, 3)}****${phone.slice(-4)}`
}

export function escapeCsvCell(value: unknown): string {
  const text = value === null || value === undefined ? '' : String(value)
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`
  }
  return text
}
