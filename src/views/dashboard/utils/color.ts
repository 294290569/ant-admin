/** 将 `#rgb` / `#rrggbb` 规范化为 `#rrggbb`，非法输入回退到给定色值。 */
export function normalizeHex(input: string | undefined, fallback = '#1677ff'): string {
  const raw = (input || '').trim()
  const hex = raw.startsWith('#') ? raw.slice(1) : raw
  if (/^[0-9a-fA-F]{3}$/.test(hex)) {
    return `#${hex
      .split('')
      .map((char) => char + char)
      .join('')}`
  }
  if (/^[0-9a-fA-F]{6}$/.test(hex)) return `#${hex}`
  return fallback
}

export function hexToRgb(input: string): [number, number, number] {
  const value = Number.parseInt(normalizeHex(input).slice(1), 16)
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255]
}

/** 用于 CSS 变量 `--xxx-rgb` 的 `r, g, b` 通道字符串。 */
export function rgbChannels(input: string): string {
  return hexToRgb(input).join(', ')
}

/** 将十六进制颜色转为带透明度的 rgba 字符串，供 ECharts 与内联样式使用。 */
export function toRgba(input: string, alpha: number): string {
  const [r, g, b] = hexToRgb(input)
  const safeAlpha = Math.min(1, Math.max(0, alpha))
  return `rgba(${r}, ${g}, ${b}, ${safeAlpha})`
}

/** 按权重将两个十六进制颜色混合（weight=0 取 from，weight=1 取 to）。 */
export function mixHex(from: string, to: string, weight: number): string {
  const a = hexToRgb(from)
  const b = hexToRgb(to)
  const ratio = Math.min(1, Math.max(0, weight))
  return `#${[0, 1, 2]
    .map((index) => Math.round(a[index] + (b[index] - a[index]) * ratio).toString(16).padStart(2, '0'))
    .join('')}`
}
