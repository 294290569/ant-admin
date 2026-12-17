export type MenuTheme = 'dark' | 'light'
export type TabsStyle = 'card' | 'line'
export type ComponentSize = 'small' | 'middle' | 'large'
export type FontFamilyKey = 'system' | 'pingfang' | 'sourceHan' | 'mono'

export interface AppSettings {
  /** 框架主体色 */
  primaryColor: string
  /** 侧边菜单风格：深色 / 浅色 */
  menuTheme: MenuTheme
  /** 是否显示多标签页 */
  showTabs: boolean
  /** 标签页风格 */
  tabsStyle: TabsStyle
  /** 刷新后保留标签页 */
  persistTabs: boolean
  /** 基础字号（px） */
  fontSize: number
  /** 字体 */
  fontFamily: FontFamilyKey
  /** Ant Design 控件 / 按钮尺寸 */
  componentSize: ComponentSize
  /** 全局圆角（px） */
  borderRadius: number
  /** 显示面包屑 */
  showBreadcrumb: boolean
}

export const DEFAULT_SETTINGS: AppSettings = {
  primaryColor: '#1677ff',
  menuTheme: 'dark',
  showTabs: true,
  tabsStyle: 'card',
  persistTabs: true,
  fontSize: 14,
  fontFamily: 'system',
  componentSize: 'middle',
  borderRadius: 8,
  showBreadcrumb: true,
}

export const THEME_PRESETS = [
  { name: '拂晓蓝', value: '#1677ff' },
  { name: '极光青', value: '#0ea5a4' },
  { name: '翡翠绿', value: '#10b981' },
  { name: '暮光紫', value: '#722ed1' },
  { name: '暖阳橙', value: '#f97316' },
  { name: '玫瑰红', value: '#f43f5e' },
]

export const FONT_FAMILY_OPTIONS: Array<{ label: string; value: FontFamilyKey; family: string }> = [
  {
    label: '系统默认',
    value: 'system',
    family:
      '-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Helvetica Neue", Arial, sans-serif',
  },
  {
    label: '苹方黑体',
    value: 'pingfang',
    family: '"PingFang SC", "Helvetica Neue", "Microsoft YaHei", sans-serif',
  },
  {
    label: '思源黑体',
    value: 'sourceHan',
    family: '"Source Han Sans SC", "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif',
  },
  {
    label: '等宽字体',
    value: 'mono',
    family: '"SFMono-Regular", "JetBrains Mono", Menlo, Consolas, "PingFang SC", monospace',
  },
]

export const FONT_SIZE_OPTIONS = [12, 13, 14, 15, 16]

export const COMPONENT_SIZE_OPTIONS: Array<{ label: string; value: ComponentSize }> = [
  { label: '紧凑', value: 'small' },
  { label: '标准', value: 'middle' },
  { label: '宽松', value: 'large' },
]
