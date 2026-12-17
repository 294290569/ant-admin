import dayjs from 'dayjs'
import {
  ORDER_CHANNEL_OPTIONS,
  ORDER_STATUS_OPTIONS,
  PAYMENT_METHOD_OPTIONS,
  PRODUCT_CATALOG,
} from '@/config/order'
import { buildTree } from '@/utils/tree'
import type {
  CurrentUserResult,
  DashboardOverview,
  Gender,
  LoginResult,
  MenuItem,
  MenuPayload,
  MenuType,
  OrderChannel,
  OrderPayload,
  OrderRecord,
  OrderStatus,
  PageResult,
  PaymentMethod,
  RoleItem,
  RoleOption,
  UserActivity,
  UserDetail,
  UserItem,
} from '@/types'
import { getDb, saveDb, type MockDb, type MockUser } from './db'
import { buildDashboardOverview } from './dashboard'

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE'

export class MockError extends Error {
  code: number

  constructor(code: number, message: string) {
    super(message)
    this.name = 'MockError'
    this.code = code
  }
}

export interface MockContext {
  method: string
  path: string
  params: Record<string, string>
  query: Record<string, unknown>
  body: Record<string, unknown>
  token?: string
  user?: MockUser
}

export interface MockRoute {
  method: HttpMethod
  pattern: RegExp
  public?: boolean
  handler: (ctx: MockContext) => unknown
}

const PHONE_RE = /^1[3-9]\d{9}$/
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const AVATAR_COLORS = [
  '#1677ff',
  '#0ea5a4',
  '#8b5cf6',
  '#f59e0b',
  '#ec4899',
  '#14b8a6',
  '#6366f1',
  '#ef4444',
  '#22c55e',
  '#0ea5e9',
]
const ORDER_STATUSES = ORDER_STATUS_OPTIONS.map((item) => item.value) as OrderStatus[]
const ORDER_CHANNEL_VALUES = ORDER_CHANNEL_OPTIONS.map((item) => item.value) as OrderChannel[]
const PAYMENT_METHOD_VALUES = PAYMENT_METHOD_OPTIONS.map((item) => item.value) as PaymentMethod[]
const GENDERS: Gender[] = ['male', 'female', 'unknown']
const MENU_TYPES: MenuType[] = ['directory', 'menu', 'button']

let tokenSerial = 0

function nowIso(): string {
  return new Date().toISOString()
}

function fail(code: number, message: string): never {
  throw new MockError(code, message)
}

function text(value: unknown): string {
  return value === undefined || value === null ? '' : String(value).trim()
}

function queryText(query: Record<string, unknown>, key: string): string {
  const value = query[key]
  return value === undefined || value === null ? '' : String(value).trim()
}

function requireUser(ctx: MockContext): MockUser {
  if (!ctx.user) fail(401, '登录状态已失效，请重新登录')
  return ctx.user
}

function getRole(db: MockDb, roleId: number): RoleItem | undefined {
  return db.roles.find((role) => role.id === roleId)
}

function getRoleName(db: MockDb, roleId: number): string {
  return getRole(db, roleId)?.name || '未分配角色'
}

function getPermissions(db: MockDb, user: MockUser): string[] {
  const role = getRole(db, user.roleId)
  if (!role) return []
  if (role.isSystem) return ['*:*:*']
  const ids = new Set(role.menuIds)
  return Array.from(
    new Set(
      db.menus
        .filter((menu) => ids.has(menu.id) && menu.status === 1 && menu.permission)
        .map((menu) => menu.permission as string),
    ),
  )
}

function assertPermission(ctx: MockContext, code: string): void {
  const db = getDb()
  const user = requireUser(ctx)
  const role = getRole(db, user.roleId)
  if (!role) fail(403, '当前账号未分配有效角色')
  if (role.isSystem) return
  if (!getPermissions(db, user).includes(code)) {
    fail(403, '暂无该操作权限，请联系管理员')
  }
}

function toSafeUser(db: MockDb, user: MockUser): UserItem {
  const { password: _password, ...rest } = user
  return { ...rest, roleName: getRoleName(db, user.roleId) }
}

function serializeRole(db: MockDb, role: RoleItem): RoleItem {
  return {
    ...role,
    menuIds: role.isSystem ? db.menus.map((menu) => menu.id) : [...role.menuIds],
    userCount: db.users.filter((user) => user.roleId === role.id).length,
  }
}

function paginate<T>(
  items: T[],
  query: Record<string, unknown>,
): { list: T[]; total: number; pageNum: number; pageSize: number } {
  const pageNum = Math.max(1, Math.floor(Number(query.pageNum) || 1))
  const pageSize = Math.min(1000, Math.max(1, Math.floor(Number(query.pageSize) || 10)))
  const start = (pageNum - 1) * pageSize
  return {
    list: items.slice(start, start + pageSize),
    total: items.length,
    pageNum,
    pageSize,
  }
}

function buildVisibleMenuTree(db: MockDb, allowed: Set<number>): MenuItem[] {
  const byParent = new Map<number, MenuItem[]>()
  db.menus
    .filter((menu) => menu.status === 1 && menu.type !== 'button')
    .forEach((menu) => {
      const siblings = byParent.get(menu.parentId) || []
      siblings.push(menu)
      byParent.set(menu.parentId, siblings)
    })
  byParent.forEach((siblings) => siblings.sort((a, b) => a.sort - b.sort || a.id - b.id))

  const build = (parentId: number): MenuItem[] => {
    const nodes = byParent.get(parentId) || []
    const result: MenuItem[] = []
    nodes.forEach((node) => {
      const children = build(node.id)
      if (node.type === 'directory') {
        if (children.length) result.push({ ...node, children })
      } else if (allowed.has(node.id)) {
        result.push(children.length ? { ...node, children } : { ...node })
      }
    })
    return result
  }

  return build(0)
}

function buildUserActivities(user: MockUser): UserActivity[] {
  const base = user.lastLoginAt || user.createdAt
  const items: UserActivity[] = [
    {
      id: 1,
      title: '最近登录',
      description: '通过 Chrome 浏览器 · macOS 登录管理后台',
      time: new Date(base).toISOString(),
      type: 'login',
    },
    {
      id: 2,
      title: '账号创建',
      description: '由系统管理员创建账号并分配角色',
      time: new Date(user.createdAt).toISOString(),
      type: 'security',
    },
    {
      id: 3,
      title: '资料更新',
      description: '更新了个人资料与联系方式',
      time: dayjs(base).subtract(4, 'day').toISOString(),
      type: 'operation',
    },
    {
      id: 4,
      title: '权限同步',
      description: '角色权限已同步至当前访问凭证',
      time: dayjs(base).subtract(9, 'day').toISOString(),
      type: 'operation',
    },
  ]
  return items.sort((a, b) => dayjs(b.time).valueOf() - dayjs(a.time).valueOf())
}

function normalizeUserPayload(
  db: MockDb,
  body: Record<string, unknown>,
  existing?: MockUser,
): {
  username: string
  nickname: string
  gender: Gender
  phone: string
  email: string
  department: string
  roleId: number
  status: 0 | 1
  password: string
  remark?: string
} {
  const username = text(body.username ?? existing?.username)
  const nickname = text(body.nickname ?? existing?.nickname)
  const phone = text(body.phone ?? existing?.phone)
  const email = text(body.email ?? existing?.email)
  const department = text(body.department ?? existing?.department)
  const genderRaw = text(body.gender ?? existing?.gender ?? 'unknown') as Gender
  const roleId = Number(body.roleId ?? existing?.roleId)
  const status = Number(body.status ?? existing?.status ?? 1) === 0 ? 0 : 1
  const remark = text(body.remark ?? existing?.remark) || undefined
  const passwordRaw = text(body.password)

  if (!username) fail(400, '请输入登录账号')
  if (!/^[a-zA-Z][a-zA-Z0-9_]{2,19}$/.test(username)) {
    fail(400, '账号需以字母开头，由 3-20 位字母、数字或下划线组成')
  }
  if (db.users.some((user) => user.username === username && user.id !== existing?.id)) {
    fail(400, '登录账号已存在，请更换')
  }
  if (nickname.length < 2 || nickname.length > 20) fail(400, '姓名长度需为 2-20 个字符')
  if (!GENDERS.includes(genderRaw)) fail(400, '性别参数不正确')
  if (!PHONE_RE.test(phone)) fail(400, '请输入正确的 11 位手机号')
  if (db.users.some((user) => user.phone === phone && user.id !== existing?.id)) {
    fail(400, '该手机号已被其他用户使用')
  }
  if (!EMAIL_RE.test(email)) fail(400, '请输入正确的邮箱地址')
  if (db.users.some((user) => user.email.toLowerCase() === email.toLowerCase() && user.id !== existing?.id)) {
    fail(400, '该邮箱已被其他用户使用')
  }
  if (!department) fail(400, '请选择所属部门')
  if (!Number.isFinite(roleId) || !getRole(db, roleId)) fail(400, '请选择有效的角色')
  if (!existing && !passwordRaw) fail(400, '请设置初始密码')
  if (passwordRaw && (passwordRaw.length < 6 || passwordRaw.length > 20)) {
    fail(400, '密码长度需为 6-20 位')
  }
  if (remark && remark.length > 200) fail(400, '备注不能超过 200 个字符')

  return {
    username,
    nickname,
    gender: genderRaw,
    phone,
    email,
    department,
    roleId,
    status,
    password: passwordRaw || existing?.password || '',
    remark,
  }
}

function normalizePath(value: unknown): string {
  let path = text(value)
  if (!path) return ''
  if (!path.startsWith('/')) path = `/${path}`
  path = path.replace(/\/{2,}/g, '/')
  if (path.length > 1 && path.endsWith('/')) path = path.slice(0, -1)
  return path
}

function normalizeMenuPayload(
  db: MockDb,
  body: Record<string, unknown>,
  existing?: MenuItem,
): MenuPayload {
  const type = text(body.type) as MenuType
  const title = text(body.title)
  const parentId = Number(body.parentId) || 0
  const sortRaw = Number(body.sort)
  const sort = Number.isFinite(sortRaw) ? Math.trunc(sortRaw) : 0
  const status = Number(body.status) === 0 ? 0 : 1

  if (!MENU_TYPES.includes(type)) fail(400, '菜单类型不正确')
  if (!title) fail(400, '请输入菜单名称')
  if (title.length > 20) fail(400, '菜单名称不能超过 20 个字符')

  const parent = parentId ? db.menus.find((menu) => menu.id === parentId) : undefined
  if (parentId && !parent) fail(400, '上级菜单不存在')

  if (existing) {
    const hasChildren = db.menus.some((menu) => menu.parentId === existing.id)
    if (hasChildren && existing.type !== type) {
      fail(400, '该节点存在子节点，不能修改菜单类型，请先移除子节点')
    }
    let cursor = parent
    while (cursor) {
      if (cursor.id === existing.id) fail(400, '不能将菜单移动到自己的子级下')
      cursor = db.menus.find((menu) => menu.id === cursor!.parentId)
    }
  }

  if (type === 'button') {
    if (!parent || parent.type !== 'menu') fail(400, '按钮必须挂载在页面菜单下')
  } else if (type === 'menu') {
    if (parent && parent.type !== 'directory') fail(400, '页面菜单只能挂载在目录下')
  } else if (type === 'directory') {
    if (parent && parent.type !== 'directory') fail(400, '目录只能挂载在根节点或其他目录下')
  }

  if (
    db.menus.some(
      (menu) =>
        menu.parentId === parentId &&
        menu.title === title &&
        menu.id !== existing?.id,
    )
  ) {
    fail(400, '同级下已存在同名菜单，请更换名称')
  }

  let path = ''
  let component = ''
  let icon = ''
  let activeMenu = ''
  let permission = text(body.permission)
  let hidden = false

  if (type === 'button') {
    if (!permission) fail(400, '按钮节点必须填写权限标识')
    if (!/^[a-zA-Z][a-zA-Z0-9:_-]*$/.test(permission)) {
      fail(400, '权限标识格式不正确，例如 system:user:add')
    }
  } else {
    path = normalizePath(body.path)
    if (!path) fail(400, '请输入路由地址')
    if (!/^\/[A-Za-z0-9_\-/:]+$/.test(path)) {
      fail(400, '路由地址需以 / 开头，仅支持字母、数字、短横线、下划线与 : 参数')
    }
    if (db.menus.some((menu) => menu.type !== 'button' && menu.path === path && menu.id !== existing?.id)) {
      fail(400, '路由地址已存在，请更换')
    }
    if (type === 'menu') {
      component = text(body.component)
      if (!component) fail(400, '页面菜单必须选择页面组件')
      icon = text(body.icon) || 'AppstoreOutlined'
      hidden = Boolean(body.hidden)
      activeMenu = normalizePath(body.activeMenu)
    } else {
      icon = text(body.icon) || 'FolderOutlined'
    }
  }

  if (permission) {
    if (!/^[a-zA-Z][a-zA-Z0-9:_-]*$/.test(permission)) {
      fail(400, '权限标识格式不正确，例如 system:user:add')
    }
    // 同一权限可由入口页面与其操作按钮共同承载（例如「创建订单」页面与「新增订单」按钮），
    // 因此仅在相同节点类型内要求唯一，避免编辑内置节点时产生误报。
    if (
      db.menus.some(
        (menu) =>
          menu.type === type &&
          menu.permission === permission &&
          menu.id !== existing?.id,
      )
    ) {
      fail(400, '同类型节点下该权限标识已存在，请更换')
    }
  }

  const remark = text(body.remark)
  if (remark.length > 200) fail(400, '备注不能超过 200 个字符')

  return {
    parentId,
    title,
    type,
    icon,
    path,
    component,
    permission,
    sort,
    status,
    hidden,
    activeMenu,
    remark,
  }
}

function normalizeOrderPayload(
  body: Record<string, unknown>,
  existing?: OrderRecord,
): OrderPayload & { sku: string; status: OrderStatus; paymentMethod: PaymentMethod } {
  const customerName = text(body.customerName ?? existing?.customerName)
  const customerPhone = text(body.customerPhone ?? existing?.customerPhone)
  const address = text(body.address ?? existing?.address)
  const productName = text(body.productName ?? existing?.productName)
  const quantity = Number(body.quantity ?? existing?.quantity)
  const unitPrice = Number(body.unitPrice ?? existing?.unitPrice)
  const channel = text(body.channel ?? existing?.channel) as OrderChannel
  const statusRaw = text(body.status ?? existing?.status ?? 'pending') as OrderStatus
  const paymentMethodRaw = text(
    body.paymentMethod ?? existing?.paymentMethod ?? 'wechat',
  ) as PaymentMethod
  const remark = text(body.remark ?? existing?.remark) || undefined
  const catalog = PRODUCT_CATALOG.find((product) => product.value === productName)
  const sku = text(body.sku) || catalog?.sku || existing?.sku || 'SKU-CUSTOM'

  if (customerName.length < 2 || customerName.length > 20) fail(400, '客户姓名长度需为 2-20 个字符')
  if (!PHONE_RE.test(customerPhone)) fail(400, '请输入正确的客户手机号')
  if (address.length < 5) fail(400, '请输入完整的收货地址（至少 5 个字符）')
  if (!productName) fail(400, '请选择商品')
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
    fail(400, '商品数量需为 1-99 的整数')
  }
  if (!Number.isFinite(unitPrice) || unitPrice <= 0 || unitPrice > 999999) {
    fail(400, '请输入有效的商品单价')
  }
  if (!ORDER_CHANNEL_VALUES.includes(channel)) fail(400, '请选择有效的销售渠道')
  if (!ORDER_STATUSES.includes(statusRaw)) fail(400, '订单状态不正确')
  if (!PAYMENT_METHOD_VALUES.includes(paymentMethodRaw)) fail(400, '支付方式不正确')
  if (remark && remark.length > 200) fail(400, '订单备注不能超过 200 个字符')

  return {
    customerName,
    customerPhone,
    address,
    productName,
    sku,
    quantity,
    unitPrice: Math.round(unitPrice * 100) / 100,
    channel,
    status: statusRaw,
    paymentMethod: paymentMethodRaw,
    remark,
  }
}

function applyOrderTimeline(order: OrderRecord, status: OrderStatus, at: string): void {
  if (status === 'pending') {
    delete order.paidAt
    delete order.shippedAt
    delete order.completedAt
    delete order.cancelledAt
    return
  }
  if (status === 'cancelled') {
    order.cancelledAt = order.cancelledAt || at
    return
  }
  delete order.cancelledAt
  order.paidAt = order.paidAt || at
  if (status === 'paid') {
    delete order.shippedAt
    delete order.completedAt
  } else if (status === 'shipped') {
    order.shippedAt = order.shippedAt || at
    delete order.completedAt
  } else if (status === 'completed') {
    order.shippedAt = order.shippedAt || at
    order.completedAt = order.completedAt || at
  }
}

function buildRoleOptions(db: MockDb): RoleOption[] {
  return [...db.roles]
    .sort((a, b) => a.id - b.id)
    .map((role) => ({ label: role.name, value: role.id, code: role.code }))
}

function getMenuOrFail(db: MockDb, id: number): MenuItem {
  const menu = db.menus.find((item) => item.id === id)
  if (!menu) fail(404, '菜单不存在或已被删除')
  return menu
}

export const mockRoutes: MockRoute[] = [
  // ============================ 认证 ============================
  {
    method: 'POST',
    pattern: /^\/auth\/login$/,
    public: true,
    handler: (ctx) => {
      const db = getDb()
      const username = text(ctx.body.username)
      const password = text(ctx.body.password)
      if (!username || !password) fail(400, '请输入账号和密码')
      const user = db.users.find((item) => item.username === username)
      if (!user || user.password !== password) fail(400, '账号或密码不正确，请重新输入')
      if (user.status !== 1) fail(403, '账号已被停用，请联系管理员')
      const role = getRole(db, user.roleId)
      if (!role || role.status !== 1) fail(403, '所属角色已停用，请联系管理员')
      user.lastLoginAt = nowIso()
      saveDb(db)
      tokenSerial += 1
      const result: LoginResult = {
        token: `mock-token-${user.id}-${Date.now() + tokenSerial}`,
        expiresIn: 8 * 60 * 60,
      }
      return result
    },
  },
  {
    method: 'POST',
    pattern: /^\/auth\/logout$/,
    public: true,
    handler: () => null,
  },
  {
    method: 'GET',
    pattern: /^\/auth\/user-info$/,
    handler: (ctx) => {
      const db = getDb()
      const user = requireUser(ctx)
      const role = getRole(db, user.roleId)
      const result: CurrentUserResult = {
        user: toSafeUser(db, user),
        roles: role ? [role.code] : [],
        permissions: getPermissions(db, user),
      }
      return result
    },
  },
  {
    method: 'GET',
    pattern: /^\/auth\/menus$/,
    handler: (ctx) => {
      const db = getDb()
      const user = requireUser(ctx)
      const role = getRole(db, user.roleId)
      if (!role) fail(403, '当前账号未分配有效角色')
      const allowed = role.isSystem
        ? new Set(db.menus.map((menu) => menu.id))
        : new Set(role.menuIds)
      return buildVisibleMenuTree(db, allowed)
    },
  },
  {
    method: 'PUT',
    pattern: /^\/auth\/profile$/,
    handler: (ctx) => {
      const db = getDb()
      const user = requireUser(ctx)
      const nickname = text(ctx.body.nickname ?? user.nickname)
      const gender = text(ctx.body.gender ?? user.gender) as Gender
      const phone = text(ctx.body.phone ?? user.phone)
      const email = text(ctx.body.email ?? user.email)
      const remark = text(ctx.body.remark ?? user.remark)
      if (nickname.length < 2 || nickname.length > 20) fail(400, '姓名长度需为 2-20 个字符')
      if (!GENDERS.includes(gender)) fail(400, '性别参数不正确')
      if (!PHONE_RE.test(phone)) fail(400, '请输入正确的 11 位手机号')
      if (db.users.some((item) => item.phone === phone && item.id !== user.id)) {
        fail(400, '该手机号已被其他用户使用')
      }
      if (!EMAIL_RE.test(email)) fail(400, '请输入正确的邮箱地址')
      if (db.users.some((item) => item.email.toLowerCase() === email.toLowerCase() && item.id !== user.id)) {
        fail(400, '该邮箱已被其他用户使用')
      }
      if (remark.length > 200) fail(400, '个人简介不能超过 200 个字符')
      user.nickname = nickname
      user.gender = gender
      user.phone = phone
      user.email = email
      user.remark = remark || undefined
      saveDb(db)
      return toSafeUser(db, user)
    },
  },
  {
    method: 'PUT',
    pattern: /^\/auth\/password$/,
    handler: (ctx) => {
      const db = getDb()
      const user = requireUser(ctx)
      const oldPassword = text(ctx.body.oldPassword)
      const newPassword = text(ctx.body.newPassword)
      if (!oldPassword) fail(400, '请输入当前密码')
      if (oldPassword !== user.password) fail(400, '当前密码不正确')
      if (newPassword.length < 6 || newPassword.length > 20) fail(400, '新密码长度需为 6-20 位')
      if (newPassword === oldPassword) fail(400, '新密码不能与当前密码相同')
      user.password = newPassword
      saveDb(db)
      return null
    },
  },

  // ============================ 用户管理 ============================
  {
    method: 'GET',
    pattern: /^\/users$/,
    handler: (ctx) => {
      assertPermission(ctx, 'system:user:list')
      const db = getDb()
      const keyword = queryText(ctx.query, 'keyword').toLowerCase()
      const statusText = queryText(ctx.query, 'status')
      const roleIdText = queryText(ctx.query, 'roleId')
      const startDate = queryText(ctx.query, 'startDate')
      const endDate = queryText(ctx.query, 'endDate')

      let list = [...db.users]
      if (keyword) {
        list = list.filter((user) =>
          [user.username, user.nickname, user.phone, user.email]
            .join(' ')
            .toLowerCase()
            .includes(keyword),
        )
      }
      if (statusText !== '') {
        const status = Number(statusText)
        list = list.filter((user) => user.status === status)
      }
      if (roleIdText !== '') {
        const roleId = Number(roleIdText)
        list = list.filter((user) => user.roleId === roleId)
      }
      if (startDate) {
        list = list.filter((user) => dayjs(user.createdAt).format('YYYY-MM-DD') >= startDate)
      }
      if (endDate) {
        list = list.filter((user) => dayjs(user.createdAt).format('YYYY-MM-DD') <= endDate)
      }
      list.sort((a, b) => dayjs(b.createdAt).valueOf() - dayjs(a.createdAt).valueOf() || b.id - a.id)
      const page = paginate(list, ctx.query)
      const result: PageResult<UserItem> = {
        list: page.list.map((user) => toSafeUser(db, user)),
        total: page.total,
      }
      return result
    },
  },
  {
    method: 'DELETE',
    pattern: /^\/users\/batch$/,
    handler: (ctx) => {
      assertPermission(ctx, 'system:user:delete')
      const db = getDb()
      const current = requireUser(ctx)
      const ids = Array.isArray(ctx.body.ids)
        ? ctx.body.ids.map((id) => Number(id)).filter((id) => Number.isFinite(id))
        : []
      if (!ids.length) fail(400, '请选择要删除的用户')
      if (ids.includes(current.id)) fail(400, '不能删除当前登录账号')
      const before = db.users.length
      db.users = db.users.filter((user) => !ids.includes(user.id))
      saveDb(db)
      return { removed: before - db.users.length }
    },
  },
  {
    method: 'POST',
    pattern: /^\/users$/,
    handler: (ctx) => {
      assertPermission(ctx, 'system:user:add')
      const db = getDb()
      const payload = normalizeUserPayload(db, ctx.body)
      const id = ++db.sequence.user
      const user: MockUser = {
        id,
        username: payload.username,
        nickname: payload.nickname,
        gender: payload.gender,
        phone: payload.phone,
        email: payload.email,
        department: payload.department,
        roleId: payload.roleId,
        roleName: getRoleName(db, payload.roleId),
        status: payload.status,
        avatarColor: AVATAR_COLORS[id % AVATAR_COLORS.length],
        remark: payload.remark,
        password: payload.password,
        createdAt: nowIso(),
      }
      db.users.push(user)
      saveDb(db)
      return toSafeUser(db, user)
    },
  },
  {
    method: 'PUT',
    pattern: /^\/users\/(?<id>\d+)\/status$/,
    handler: (ctx) => {
      assertPermission(ctx, 'system:user:edit')
      const db = getDb()
      const current = requireUser(ctx)
      const target = db.users.find((user) => user.id === Number(ctx.params.id))
      if (!target) fail(404, '用户不存在或已被删除')
      const status = Number(ctx.body.status) === 0 ? 0 : 1
      if (target.id === current.id && status === 0) fail(400, '不能停用当前登录账号')
      target.status = status
      saveDb(db)
      return toSafeUser(db, target)
    },
  },
  {
    method: 'POST',
    pattern: /^\/users\/(?<id>\d+)\/reset-password$/,
    handler: (ctx) => {
      assertPermission(ctx, 'system:user:reset')
      const db = getDb()
      const target = db.users.find((user) => user.id === Number(ctx.params.id))
      if (!target) fail(404, '用户不存在或已被删除')
      target.password = '123456'
      saveDb(db)
      return { password: '123456' }
    },
  },
  {
    method: 'GET',
    pattern: /^\/users\/(?<id>\d+)$/,
    handler: (ctx) => {
      assertPermission(ctx, 'system:user:view')
      const db = getDb()
      const target = db.users.find((user) => user.id === Number(ctx.params.id))
      if (!target) fail(404, '用户不存在或已被删除')
      const detail: UserDetail = {
        ...toSafeUser(db, target),
        activities: buildUserActivities(target),
      }
      return detail
    },
  },
  {
    method: 'PUT',
    pattern: /^\/users\/(?<id>\d+)$/,
    handler: (ctx) => {
      assertPermission(ctx, 'system:user:edit')
      const db = getDb()
      const current = requireUser(ctx)
      const target = db.users.find((user) => user.id === Number(ctx.params.id))
      if (!target) fail(404, '用户不存在或已被删除')
      const payload = normalizeUserPayload(db, ctx.body, target)
      if (target.id === current.id) {
        if (payload.status === 0) fail(400, '不能停用当前登录账号')
        if (payload.roleId !== target.roleId) fail(400, '不能修改当前登录账号的角色')
      }
      Object.assign(target, {
        username: payload.username,
        nickname: payload.nickname,
        gender: payload.gender,
        phone: payload.phone,
        email: payload.email,
        department: payload.department,
        roleId: payload.roleId,
        roleName: getRoleName(db, payload.roleId),
        status: payload.status,
        remark: payload.remark,
        password: payload.password,
      })
      saveDb(db)
      return toSafeUser(db, target)
    },
  },
  {
    method: 'DELETE',
    pattern: /^\/users\/(?<id>\d+)$/,
    handler: (ctx) => {
      assertPermission(ctx, 'system:user:delete')
      const db = getDb()
      const current = requireUser(ctx)
      const id = Number(ctx.params.id)
      if (id === current.id) fail(400, '不能删除当前登录账号')
      const target = db.users.find((user) => user.id === id)
      if (!target) fail(404, '用户不存在或已被删除')
      db.users = db.users.filter((user) => user.id !== id)
      saveDb(db)
      return null
    },
  },

  // ============================ 角色管理 ============================
  {
    method: 'GET',
    pattern: /^\/roles$/,
    handler: (ctx) => {
      assertPermission(ctx, 'system:role:list')
      const db = getDb()
      const keyword = queryText(ctx.query, 'keyword').toLowerCase()
      const statusText = queryText(ctx.query, 'status')
      let list = [...db.roles]
      if (keyword) {
        list = list.filter((role) =>
          [role.name, role.code, role.description].join(' ').toLowerCase().includes(keyword),
        )
      }
      if (statusText !== '') {
        list = list.filter((role) => role.status === Number(statusText))
      }
      list.sort((a, b) => a.id - b.id)
      const page = paginate(list, ctx.query)
      const result: PageResult<RoleItem> = {
        list: page.list.map((role) => serializeRole(db, role)),
        total: page.total,
      }
      return result
    },
  },
  {
    method: 'GET',
    pattern: /^\/roles\/options$/,
    handler: () => buildRoleOptions(getDb()),
  },
  {
    method: 'POST',
    pattern: /^\/roles$/,
    handler: (ctx) => {
      assertPermission(ctx, 'system:role:add')
      const db = getDb()
      const name = text(ctx.body.name)
      const code = text(ctx.body.code)
      const description = text(ctx.body.description)
      const status = Number(ctx.body.status) === 0 ? 0 : 1
      if (name.length < 2 || name.length > 20) fail(400, '角色名称长度需为 2-20 个字符')
      if (!/^[a-z][a-z0-9_]{1,29}$/.test(code)) {
        fail(400, '角色编码需以小写字母开头，由 2-30 位小写字母、数字或下划线组成')
      }
      if (db.roles.some((role) => role.name === name)) fail(400, '角色名称已存在')
      if (db.roles.some((role) => role.code === code)) fail(400, '角色编码已存在')
      if (description.length > 100) fail(400, '角色描述不能超过 100 个字符')
      const rawIds = Array.isArray(ctx.body.menuIds) ? ctx.body.menuIds : []
      const validIds = new Set(db.menus.map((menu) => menu.id))
      const menuIds = Array.from(new Set(rawIds.map(Number).filter((id) => validIds.has(id))))
      const role: RoleItem = {
        id: ++db.sequence.role,
        name,
        code,
        description,
        status,
        isSystem: false,
        menuIds,
        userCount: 0,
        createdAt: nowIso(),
      }
      db.roles.push(role)
      saveDb(db)
      return serializeRole(db, role)
    },
  },
  {
    method: 'PUT',
    pattern: /^\/roles\/(?<id>\d+)\/permissions$/,
    handler: (ctx) => {
      assertPermission(ctx, 'system:role:assign')
      const db = getDb()
      const role = db.roles.find((item) => item.id === Number(ctx.params.id))
      if (!role) fail(404, '角色不存在或已被删除')
      if (role.isSystem) fail(400, '超级管理员默认拥有全部权限，无需单独配置')
      if (!Array.isArray(ctx.body.menuIds)) fail(400, '权限数据格式不正确')
      const validIds = new Set(db.menus.map((menu) => menu.id))
      const menuIds = Array.from(
        new Set((ctx.body.menuIds as unknown[]).map(Number).filter((id) => validIds.has(id))),
      )
      role.menuIds = menuIds
      saveDb(db)
      return null
    },
  },
  {
    method: 'PUT',
    pattern: /^\/roles\/(?<id>\d+)$/,
    handler: (ctx) => {
      assertPermission(ctx, 'system:role:edit')
      const db = getDb()
      const role = db.roles.find((item) => item.id === Number(ctx.params.id))
      if (!role) fail(404, '角色不存在或已被删除')
      const name = text(ctx.body.name ?? role.name)
      const code = text(ctx.body.code ?? role.code)
      const description = text(ctx.body.description ?? role.description)
      const status = Number(ctx.body.status ?? role.status) === 0 ? 0 : 1
      if (name.length < 2 || name.length > 20) fail(400, '角色名称长度需为 2-20 个字符')
      if (!/^[a-z][a-z0-9_]{1,29}$/.test(code)) {
        fail(400, '角色编码需以小写字母开头，由 2-30 位小写字母、数字或下划线组成')
      }
      if (db.roles.some((item) => item.name === name && item.id !== role.id)) {
        fail(400, '角色名称已存在')
      }
      if (db.roles.some((item) => item.code === code && item.id !== role.id)) {
        fail(400, '角色编码已存在')
      }
      if (description.length > 100) fail(400, '角色描述不能超过 100 个字符')
      if (role.isSystem) {
        if (code !== role.code) fail(400, '系统内置角色的编码不可修改')
        if (status === 0) fail(400, '系统内置角色不可停用')
      }
      role.name = name
      role.code = code
      role.description = description
      role.status = role.isSystem ? 1 : status
      saveDb(db)
      return serializeRole(db, role)
    },
  },
  {
    method: 'DELETE',
    pattern: /^\/roles\/(?<id>\d+)$/,
    handler: (ctx) => {
      assertPermission(ctx, 'system:role:delete')
      const db = getDb()
      const role = db.roles.find((item) => item.id === Number(ctx.params.id))
      if (!role) fail(404, '角色不存在或已被删除')
      if (role.isSystem) fail(400, '系统内置角色不可删除')
      const userCount = db.users.filter((user) => user.roleId === role.id).length
      if (userCount > 0) fail(400, `该角色下仍有 ${userCount} 位用户，请先调整用户角色后再删除`)
      db.roles = db.roles.filter((item) => item.id !== role.id)
      saveDb(db)
      return null
    },
  },

  // ============================ 菜单管理 ============================
  {
    method: 'GET',
    pattern: /^\/menus\/tree$/,
    handler: () => {
      const db = getDb()
      return buildTree(db.menus) as MenuItem[]
    },
  },
  {
    method: 'POST',
    pattern: /^\/menus$/,
    handler: (ctx) => {
      assertPermission(ctx, 'system:menu:add')
      const db = getDb()
      const payload = normalizeMenuPayload(db, ctx.body)
      const menu: MenuItem = {
        id: ++db.sequence.menu,
        ...payload,
        createdAt: nowIso(),
      }
      db.menus.push(menu)
      saveDb(db)
      return menu
    },
  },
  {
    method: 'PUT',
    pattern: /^\/menus\/(?<id>\d+)$/,
    handler: (ctx) => {
      assertPermission(ctx, 'system:menu:edit')
      const db = getDb()
      const menu = getMenuOrFail(db, Number(ctx.params.id))
      const payload = normalizeMenuPayload(db, ctx.body, menu)
      Object.assign(menu, payload)
      saveDb(db)
      return menu
    },
  },
  {
    method: 'DELETE',
    pattern: /^\/menus\/(?<id>\d+)$/,
    handler: (ctx) => {
      assertPermission(ctx, 'system:menu:delete')
      const db = getDb()
      const id = Number(ctx.params.id)
      const menu = getMenuOrFail(db, id)
      const children = db.menus.filter((item) => item.parentId === menu.id)
      if (children.length) {
        fail(400, `「${menu.title}」下存在 ${children.length} 个子节点，请先删除子节点`)
      }
      db.menus = db.menus.filter((item) => item.id !== id)
      db.roles.forEach((role) => {
        role.menuIds = role.menuIds.filter((menuId) => menuId !== id)
      })
      saveDb(db)
      return null
    },
  },

  // ============================ 订单管理 ============================
  {
    method: 'GET',
    pattern: /^\/orders$/,
    handler: (ctx) => {
      assertPermission(ctx, 'business:order:list')
      const db = getDb()
      const keyword = queryText(ctx.query, 'keyword').toLowerCase()
      const status = queryText(ctx.query, 'status')
      const channel = queryText(ctx.query, 'channel')
      const startDate = queryText(ctx.query, 'startDate')
      const endDate = queryText(ctx.query, 'endDate')
      const sortField = queryText(ctx.query, 'sortField') || 'createdAt'
      const sortOrder = queryText(ctx.query, 'sortOrder') || 'descend'

      let list = [...db.orders]
      if (keyword) {
        list = list.filter((order) =>
          [order.orderNo, order.customerName, order.customerPhone, order.productName]
            .join(' ')
            .toLowerCase()
            .includes(keyword),
        )
      }
      if (status) list = list.filter((order) => order.status === status)
      if (channel) list = list.filter((order) => order.channel === channel)
      if (startDate) {
        list = list.filter((order) => dayjs(order.createdAt).format('YYYY-MM-DD') >= startDate)
      }
      if (endDate) {
        list = list.filter((order) => dayjs(order.createdAt).format('YYYY-MM-DD') <= endDate)
      }

      const direction = sortOrder === 'ascend' ? 1 : -1
      list.sort((a, b) => {
        if (sortField === 'amount') return (a.amount - b.amount) * direction
        return (
          (dayjs(a.createdAt).valueOf() - dayjs(b.createdAt).valueOf()) * direction ||
          a.id - b.id
        )
      })
      const page = paginate(list, ctx.query)
      const result: PageResult<OrderRecord> = { list: page.list, total: page.total }
      return result
    },
  },
  {
    method: 'DELETE',
    pattern: /^\/orders\/batch$/,
    handler: (ctx) => {
      assertPermission(ctx, 'business:order:delete')
      const db = getDb()
      const ids = Array.isArray(ctx.body.ids)
        ? ctx.body.ids.map((id) => Number(id)).filter((id) => Number.isFinite(id))
        : []
      if (!ids.length) fail(400, '请选择要删除的订单')
      const before = db.orders.length
      db.orders = db.orders.filter((order) => !ids.includes(order.id))
      saveDb(db)
      return { removed: before - db.orders.length }
    },
  },
  {
    method: 'POST',
    pattern: /^\/orders$/,
    handler: (ctx) => {
      assertPermission(ctx, 'business:order:add')
      const db = getDb()
      const payload = normalizeOrderPayload(ctx.body)
      const now = dayjs()
      const at = now.toISOString()
      const nextId = Math.max(0, ...db.orders.map((order) => order.id)) + 1
      const serial = ++db.sequence.order
      const record: OrderRecord = {
        id: nextId,
        orderNo: `AD${now.format('YYYYMMDD')}${serial}`,
        customerName: payload.customerName,
        customerPhone: payload.customerPhone,
        address: payload.address,
        productName: payload.productName,
        sku: payload.sku,
        quantity: payload.quantity,
        unitPrice: payload.unitPrice,
        amount: Math.round(payload.quantity * payload.unitPrice * 100) / 100,
        channel: payload.channel,
        status: payload.status,
        paymentMethod: payload.paymentMethod,
        remark: payload.remark,
        createdAt: at,
        updatedAt: at,
      }
      applyOrderTimeline(record, payload.status, at)
      db.orders.push(record)
      saveDb(db)
      return record
    },
  },
  {
    method: 'GET',
    pattern: /^\/orders\/(?<id>\d+)$/,
    handler: (ctx) => {
      assertPermission(ctx, 'business:order:view')
      const db = getDb()
      const order = db.orders.find((item) => item.id === Number(ctx.params.id))
      if (!order) fail(404, '订单不存在或已被删除')
      return order
    },
  },
  {
    method: 'PUT',
    pattern: /^\/orders\/(?<id>\d+)$/,
    handler: (ctx) => {
      assertPermission(ctx, 'business:order:edit')
      const db = getDb()
      const order = db.orders.find((item) => item.id === Number(ctx.params.id))
      if (!order) fail(404, '订单不存在或已被删除')
      const payload = normalizeOrderPayload(ctx.body, order)
      const at = nowIso()
      const statusChanged = payload.status !== order.status
      Object.assign(order, {
        customerName: payload.customerName,
        customerPhone: payload.customerPhone,
        address: payload.address,
        productName: payload.productName,
        sku: payload.sku,
        quantity: payload.quantity,
        unitPrice: payload.unitPrice,
        amount: Math.round(payload.quantity * payload.unitPrice * 100) / 100,
        channel: payload.channel,
        status: payload.status,
        paymentMethod: payload.paymentMethod,
        remark: payload.remark,
        updatedAt: at,
      })
      if (statusChanged) applyOrderTimeline(order, payload.status, at)
      saveDb(db)
      return order
    },
  },
  {
    method: 'DELETE',
    pattern: /^\/orders\/(?<id>\d+)$/,
    handler: (ctx) => {
      assertPermission(ctx, 'business:order:delete')
      const db = getDb()
      const id = Number(ctx.params.id)
      const order = db.orders.find((item) => item.id === id)
      if (!order) fail(404, '订单不存在或已被删除')
      db.orders = db.orders.filter((item) => item.id !== id)
      saveDb(db)
      return null
    },
  },

  // ============================ 控制台 ============================
  {
    method: 'GET',
    pattern: /^\/dashboard\/overview$/,
    handler: (ctx) => {
      assertPermission(ctx, 'dashboard:view')
      const db = getDb()
      const range = Number(queryText(ctx.query, 'range')) === 30 ? 30 : 7
      return buildDashboardOverview(db, range) as DashboardOverview
    },
  },
]
