import axios, {
  type AxiosError,
  type AxiosInstance,
  type AxiosRequestConfig,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios'
import { message } from 'ant-design-vue'
import type { ApiResponse } from '@/types'
import { getToken } from './auth'

export class ApiError extends Error {
  code: number

  constructor(code: number, msg: string) {
    super(msg)
    this.name = 'ApiError'
    this.code = code
  }
}

type RequestConfig = AxiosRequestConfig & {
  /** 为 true 时不弹出全局错误提示，由调用方自行处理 */
  silent?: boolean
}

const service: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json;charset=utf-8',
  },
})

let unauthorizedHandler: (() => void) | null = null
let unauthorizedLock = false

/** 由 main.ts 注入：清理登录态并跳转登录页，避免 request 与 store / router 循环依赖 */
export function setUnauthorizedHandler(handler: () => void): void {
  unauthorizedHandler = handler
}

export function resetUnauthorizedLock(): void {
  unauthorizedLock = false
}

function handleUnauthorized(): void {
  if (unauthorizedLock) return
  unauthorizedLock = true
  unauthorizedHandler?.()
  window.setTimeout(() => {
    unauthorizedLock = false
  }, 1200)
}

service.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = getToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

service.interceptors.response.use(
  (response: AxiosResponse) => {
    const config = response.config as RequestConfig
    // 文件流等非 JSON 响应直接交给调用方
    if (config.responseType === 'blob' || config.responseType === 'arraybuffer') {
      return response
    }
    const payload = response.data as ApiResponse<unknown> | undefined
    if (!payload || typeof payload.code !== 'number') {
      return response
    }
    if (payload.code === 0) {
      return response
    }
    if (payload.code === 401) {
      handleUnauthorized()
    } else if (!config.silent) {
      message.error(payload.message || '请求失败，请稍后重试')
    }
    return Promise.reject(new ApiError(payload.code, payload.message || '请求失败'))
  },
  (error: AxiosError<ApiResponse<unknown>>) => {
    const config = (error.config || {}) as RequestConfig
    const status = error.response?.status
    let errorMessage = '服务暂时不可用，请稍后重试'
    if (error.code === 'ECONNABORTED' || error.message.includes('timeout')) {
      errorMessage = '请求超时，请检查网络后重试'
    } else if (!error.response) {
      errorMessage = '网络连接异常，请检查网络后重试'
    } else if (status === 401) {
      errorMessage = '登录状态已失效，请重新登录'
    } else if (status === 403) {
      errorMessage = '暂无访问权限'
    } else if (status === 404) {
      errorMessage = '请求的资源不存在'
    } else if (status && status >= 500) {
      errorMessage = '服务暂时不可用，请稍后重试'
    } else if (error.response?.data?.message) {
      errorMessage = error.response.data.message
    }
    if (status === 401) {
      handleUnauthorized()
    } else if (!config.silent) {
      message.error(errorMessage)
    }
    return Promise.reject(new ApiError(status || -1, errorMessage))
  },
)

async function request<T>(config: RequestConfig): Promise<T> {
  const response = await service.request<ApiResponse<T>>(config)
  return response.data.data
}

export const http = {
  get<T>(url: string, params?: object, config: RequestConfig = {}): Promise<T> {
    return request<T>({ ...config, method: 'GET', url, params })
  },
  post<T>(url: string, data?: unknown, config: RequestConfig = {}): Promise<T> {
    return request<T>({ ...config, method: 'POST', url, data })
  },
  put<T>(url: string, data?: unknown, config: RequestConfig = {}): Promise<T> {
    return request<T>({ ...config, method: 'PUT', url, data })
  },
  delete<T>(url: string, data?: unknown, config: RequestConfig = {}): Promise<T> {
    return request<T>({ ...config, method: 'DELETE', url, data })
  },
}

/**
 * 启用浏览器端 Mock 适配器（仅 VITE_USE_MOCK=true 时）。
 * 在 main.ts 中挂载应用前 await 调用，保证首个请求就被拦截。
 */
export async function setupMockAdapter(): Promise<void> {
  if (import.meta.env.VITE_USE_MOCK !== 'true') return
  const { mockAdapter } = await import('@/mock')
  service.defaults.adapter = mockAdapter
}

export { service as httpService }
