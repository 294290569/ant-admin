export type SearchFieldType = 'input' | 'select' | 'date' | 'dateRange' | 'number'

export interface SearchFieldOption {
  label: string
  value: string | number
  disabled?: boolean
}

export interface SearchField {
  /** 查询条件字段名，与接口查询参数一致 */
  prop: string
  label: string
  /** 默认 input */
  type?: SearchFieldType
  placeholder?: string
  /** select 选项 */
  options?: SearchFieldOption[]
  allowClear?: boolean
  /** 日期值格式，默认 YYYY-MM-DD；dateRange 的值形如 ['2026-01-01','2026-01-31'] */
  valueFormat?: string
  /** 透传给 Ant Design 表单控件的属性，如 min / max / disabledDate */
  fieldProps?: Record<string, unknown>
  /** 自定义字段插槽名称，用于扩展内置类型之外的查询控件 */
  slot?: string
  /** 重置时若 modelValue 未提供则使用的默认值 */
  defaultValue?: unknown
  hidden?: boolean
}

export interface SearchFormProps {
  fields: SearchField[]
  modelValue?: Record<string, any>
  loading?: boolean
  /** 初始是否折叠，默认 true */
  collapsed?: boolean
  /** 折叠时展示的字段数量，默认按屏幕宽度自适应（桌面 3 / 平板 2 / 手机 1） */
  visibleCount?: number
  searchText?: string
  resetText?: string
}
