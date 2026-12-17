import type { TablePaginationState } from '@/types'

export interface ProTableColumn<T = any> {
  title: string
  dataIndex?: string | string[]
  key?: string
  width?: number | string
  fixed?: 'left' | 'right' | boolean
  align?: 'left' | 'center' | 'right'
  ellipsis?: boolean | { showTitle?: boolean }
  sorter?: boolean | ((a: T, b: T) => number)
  defaultSortOrder?: 'ascend' | 'descend'
  /** 自定义单元格插槽名称：<template #cell-name="{ record, text }">…</template> */
  slot?: string
  className?: string
  [key: string]: unknown
}

export interface ProTableAction<T = any> {
  key: string
  label: string | ((record: T) => string)
  danger?: boolean
  disabled?: boolean | ((record: T) => boolean)
  /** 单个权限标识或权限数组（满足任一）；超级管理员自动放行 */
  permission?: string | string[]
  /** 填写后点击操作会先弹出气泡确认，内容为确认文案 */
  confirm?: string | ((record: T) => string)
  onClick?: (record: T, index: number) => void | Promise<void>
}

export interface ProTableActionColumn {
  title?: string
  width?: number
  fixed?: 'left' | 'right' | boolean
}

export interface ProTableProps<T = any> {
  columns: ProTableColumn<T>[]
  dataSource: T[]
  loading?: boolean
  rowKey?: string | ((record: T) => string | number)
  /** 传入分页对象时在表格底部展示分页；传 false 可关闭（树形表格 / 不分页场景） */
  pagination?: TablePaginationState | false
  /** 是否开启多选（配合 v-model:selectedRowKeys） */
  selectable?: boolean
  selectedRowKeys?: Array<string | number>
  /** 内置操作栏配置；也可使用 actions 渲染，或通过 #action 插槽完全自定义 */
  actions?: ProTableAction<T>[] | ((record: T) => ProTableAction<T>[])
  actionColumn?: ProTableActionColumn | false
  showRefresh?: boolean
  showColumnSetting?: boolean
  /** 列显隐偏好持久化 key；不传则仅当前页面生效 */
  columnSettingKey?: string
  defaultExpandAllRows?: boolean
  /** 受控展开行，可配合 v-model:expandedRowKeys 实现全部展开 / 收起 */
  expandedRowKeys?: Array<string | number>
}

export interface TablePaginationProps {
  current: number
  pageSize: number
  total: number
  pageSizeOptions?: string[]
  showQuickJumper?: boolean
  selectedCount?: number
}
