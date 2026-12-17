/** 统一响应结构：与后端约定 code === 0 表示成功 */
export interface ApiResponse<T = unknown> {
  code: number
  message: string
  data: T
}

export interface PageResult<T> {
  list: T[]
  total: number
}

export interface PageQuery {
  pageNum: number
  pageSize: number
}
