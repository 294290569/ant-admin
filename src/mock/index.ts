import { AxiosHeaders, type AxiosAdapter, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'
import { getDb, type MockDb, type MockUser } from './db'
import { MockError, mockRoutes, type MockContext } from './handlers'

const TOKEN_TTL = 8 * 60 * 60 * 1000

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms))
}

export function authenticateToken(token: string | undefined, db: MockDb = getDb()): MockUser | null {
  if (!token) return null
  const matched = /^mock-token-(\d+)-(\d+)$/.exec(token)
  if (!matched) return null
  const userId = Number(matched[1])
  const issuedAt = Number(matched[2])
  if (!Number.isFinite(userId) || !Number.isFinite(issuedAt)) return null
  if (Date.now() - issuedAt > TOKEN_TTL) return null
  const user = db.users.find((item) => item.id === userId)
  if (!user || user.status !== 1) return null
  const role = db.roles.find((item) => item.id === user.roleId)
  if (!role || role.status !== 1) return null
  return user
}

function getHeader(config: InternalAxiosRequestConfig, name: string): string {
  const headers = config.headers as AxiosHeaders | Record<string, unknown> | undefined
  if (!headers) return ''
  if (typeof (headers as AxiosHeaders).get === 'function') {
    return String((headers as AxiosHeaders).get(name) || '')
  }
  return String((headers as Record<string, unknown>)[name] || '')
}

function normalizePath(url: string | undefined, params: Record<string, unknown>): string {
  let path = url || '/'
  const queryIndex = path.indexOf('?')
  if (queryIndex >= 0) {
    const search = new URLSearchParams(path.slice(queryIndex + 1))
    search.forEach((value, key) => {
      if (params[key] === undefined) params[key] = value
    })
    path = path.slice(0, queryIndex)
  }
  const base = import.meta.env.VITE_API_BASE_URL || ''
  if (base && path.startsWith(base)) {
    path = path.slice(base.length)
  }
  // 兼容传入完整地址或带重复前缀的情况
  try {
    if (/^https?:\/\//.test(path)) {
      path = new URL(path).pathname
    }
  } catch {
    // ignore
  }
  if (!path.startsWith('/')) path = `/${path}`
  return path
}

async function dispatch(
  method: string,
  url: string,
  query: Record<string, unknown>,
  body: unknown,
  token: string | undefined,
): Promise<unknown> {
  const db = getDb()
  const path = normalizePath(url, query)
  const upperMethod = method.toUpperCase()

  for (const route of mockRoutes) {
    if (route.method !== upperMethod) continue
    const matched = route.pattern.exec(path)
    if (!matched) continue

    const params: Record<string, string> = {}
    if (matched.groups) {
      Object.entries(matched.groups).forEach(([key, value]) => {
        if (value !== undefined) params[key] = value
      })
    }

    const ctx: MockContext = {
      method: upperMethod,
      path,
      params,
      query,
      body: (body && typeof body === 'object' ? body : {}) as Record<string, unknown>,
      token,
    }

    if (!route.public) {
      const user = authenticateToken(token, db)
      if (!user) {
        throw new MockError(401, '登录状态已失效，请重新登录')
      }
      ctx.user = user
    }

    return route.handler(ctx)
  }

  throw new MockError(404, `接口不存在：${upperMethod} ${path}`)
}

export const mockAdapter: AxiosAdapter = async (config: InternalAxiosRequestConfig): Promise<AxiosResponse> => {
  const method = (config.method || 'get').toUpperCase()
  const query: Record<string, unknown> = { ...(config.params || {}) }
  let body: unknown = config.data
  if (typeof body === 'string') {
    try {
      body = body ? JSON.parse(body) : {}
    } catch {
      body = {}
    }
  }
  const authorization = getHeader(config, 'Authorization')
  const token = authorization.replace(/^Bearer\s+/i, '').trim() || undefined

  // 模拟真实网络延迟，让加载态和骨架屏可见
  const delay = method === 'GET' ? 160 + Math.random() * 200 : 220 + Math.random() * 220
  await sleep(delay)

  try {
    const data = await dispatch(method, config.url || '/', query, body, token)
    return {
      data: { code: 0, message: 'OK', data: data ?? null },
      status: 200,
      statusText: 'OK',
      headers: new AxiosHeaders(),
      config,
    }
  } catch (error) {
    if (error instanceof MockError) {
      return {
        data: { code: error.code, message: error.message, data: null },
        status: 200,
        statusText: 'OK',
        headers: new AxiosHeaders(),
        config,
      }
    }
    console.error('[Mock] 未处理的服务端异常：', error)
    return {
      data: { code: 500, message: '服务暂时不可用，请稍后重试', data: null },
      status: 200,
      statusText: 'OK',
      headers: new AxiosHeaders(),
      config,
    }
  }
}
