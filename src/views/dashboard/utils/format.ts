import { compactNumber, formatMoney } from '@/utils/format'

/** 将外部数据拼入 ECharts tooltip 的 HTML 前做转义，避免注入。 */
export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/** 坐标轴金额：万元以上以「万」缩写，保证 Y 轴标签不拥挤。 */
export function formatAxisMoney(value: number): string {
  const numeric = Number.isFinite(value) ? value : 0
  return `¥${compactNumber(numeric)}`
}

/** 环形图中心 / 汇总处的紧凑金额，如 `¥12.3万`。 */
export function formatCompactMoney(value: number): string {
  const numeric = Number.isFinite(value) ? value : 0
  return `¥${compactNumber(numeric)}`
}

/** 趋势标签文案：保留一位小数，整数不补 `.0`。 */
export function formatDelta(trend: number): string {
  const abs = Math.abs(Number.isFinite(trend) ? trend : 0)
  const rounded = Math.round(abs * 10) / 10
  return `${Number.isInteger(rounded) ? rounded.toFixed(0) : rounded.toFixed(1)}%`
}

/** 带千分位的金额（0 位小数），用于卡片汇总等紧凑场景。 */
export function formatCompactAmount(value: number): string {
  const numeric = Number.isFinite(value) ? value : 0
  return `¥${formatMoney(numeric, 0)}`
}
