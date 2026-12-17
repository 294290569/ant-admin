export interface TablePaginationState {
  current: number
  pageSize: number
  total: number
}

export interface TableSortPayload {
  field?: string
  order?: 'ascend' | 'descend'
}
