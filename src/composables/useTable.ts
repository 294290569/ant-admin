import { onMounted, reactive, ref } from 'vue'
import type { PageResult, TablePaginationState, TableSortPayload } from '@/types'

export interface TableFetchParams {
  pageNum: number
  pageSize: number
  sortField?: string
  sortOrder?: 'ascend' | 'descend'
  [key: string]: unknown
}

export interface UseTableOptions<T> {
  /** 请求函数，接收 { ...查询条件, pageNum, pageSize, sortField?, sortOrder? } */
  fetcher: (params: any) => Promise<PageResult<T>>
  /** 查询条件初始值，也是 SearchForm 重置后的默认值 */
  defaultQuery?: Record<string, any>
  defaultPageSize?: number
  /** 是否在 onMounted 时自动加载，默认 true */
  immediate?: boolean
  /** 请求前转换查询参数（例如把 dateRange 拆成 startDate / endDate） */
  transform?: (query: Record<string, any>) => Record<string, any>
}

/**
 * 列表页逻辑复用：
 * - 统一管理查询条件、分页、排序、勾选与 loading；
 * - 与 SearchForm、ProTable 的 props / events 直接对接。
 */
export function useTable<T extends Record<string, any> = Record<string, any>>(
  options: UseTableOptions<T>,
) {
  const defaultQuery = JSON.parse(JSON.stringify(options.defaultQuery || {})) as Record<string, any>
  const query = ref<Record<string, any>>(JSON.parse(JSON.stringify(defaultQuery)))
  const list = ref<T[]>([]) as { value: T[] }
  const loading = ref(false)
  const pagination = reactive<TablePaginationState>({
    current: 1,
    pageSize: options.defaultPageSize || 10,
    total: 0,
  })
  const sort = reactive<TableSortPayload>({ field: undefined, order: undefined })
  const selectedRowKeys = ref<Array<string | number>>([])

  let requestSerial = 0

  function clearSelection(): void {
    selectedRowKeys.value = []
  }

  function buildParams(): TableFetchParams {
    const queryValues = options.transform ? options.transform(query.value) : { ...query.value }
    const params: TableFetchParams = {
      ...queryValues,
      pageNum: pagination.current,
      pageSize: pagination.pageSize,
    }
    if (sort.field && sort.order) {
      params.sortField = sort.field
      params.sortOrder = sort.order
    }
    return params
  }

  async function fetchData(retry = true): Promise<void> {
    const serial = ++requestSerial
    loading.value = true
    try {
      const result = await options.fetcher(buildParams())
      if (serial !== requestSerial) return
      list.value = result.list
      pagination.total = result.total
      // 删除最后一页的全部数据后自动回退到有效页码
      if (retry && result.list.length === 0 && result.total > 0 && pagination.current > 1) {
        pagination.current = Math.max(1, Math.ceil(result.total / pagination.pageSize))
        loading.value = false
        await fetchData(false)
      }
    } catch (error) {
      // 错误提示由 http 拦截器统一处理，这里只恢复 loading 状态
      if (serial === requestSerial) {
        console.warn('[useTable] 列表加载失败：', error)
      }
    } finally {
      if (serial === requestSerial) loading.value = false
    }
  }

  async function handleSearch(values: Record<string, any>): Promise<void> {
    query.value = JSON.parse(JSON.stringify(values || {}))
    pagination.current = 1
    clearSelection()
    await fetchData()
  }

  async function handleReset(values?: Record<string, any>): Promise<void> {
    query.value = JSON.parse(JSON.stringify(values || defaultQuery))
    pagination.current = 1
    clearSelection()
    await fetchData()
  }

  async function handlePageChange(page: number, pageSize: number): Promise<void> {
    const sizeChanged = pageSize !== pagination.pageSize
    pagination.pageSize = pageSize
    pagination.current = sizeChanged ? 1 : page
    await fetchData()
  }

  async function handleSortChange(payload: TableSortPayload): Promise<void> {
    sort.field = payload.field
    sort.order = payload.order
    pagination.current = 1
    clearSelection()
    await fetchData()
  }

  function handleSelectionChange(keys: Array<string | number>): void {
    selectedRowKeys.value = keys
  }

  async function refresh(): Promise<void> {
    await fetchData()
  }

  async function reload(): Promise<void> {
    pagination.current = 1
    await fetchData()
  }

  onMounted(() => {
    if (options.immediate !== false) void fetchData()
  })

  return {
    query,
    list,
    loading,
    pagination,
    sort,
    selectedRowKeys,
    selectedCount: () => selectedRowKeys.value.length,
    fetchData,
    refresh,
    reload,
    handleSearch,
    handleReset,
    handlePageChange,
    handleSortChange,
    handleSelectionChange,
    clearSelection,
  }
}
