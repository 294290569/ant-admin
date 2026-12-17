import dayjs from 'dayjs'
import { PRODUCT_CATALOG } from '@/config/order'
import type {
  Gender,
  MenuItem,
  OrderChannel,
  OrderRecord,
  OrderStatus,
  PaymentMethod,
  RoleItem,
  UserItem,
} from '@/types'

export interface MockUser extends UserItem {
  password: string
}

export interface MockDb {
  version: number
  users: MockUser[]
  roles: RoleItem[]
  menus: MenuItem[]
  orders: OrderRecord[]
  sequence: {
    user: number
    role: number
    menu: number
    order: number
  }
}

const STORAGE_KEY = 'ant-admin:mock-db'
const DB_VERSION = 4
const ORDERS_COUNT = 96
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

let memoryDb: MockDb | null = null

function createRandom(seed: number) {
  let value = seed >>> 0
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0
    return value / 4294967296
  }
}

function createMenus(): MenuItem[] {
  const createdAt = dayjs().subtract(160, 'day').toISOString()
  const make = (
    data: Pick<MenuItem, 'id' | 'parentId' | 'title' | 'type' | 'sort'> & Partial<MenuItem>,
  ): MenuItem => ({
    icon: '',
    path: '',
    component: '',
    permission: '',
    status: 1,
    hidden: false,
    activeMenu: '',
    remark: '',
    createdAt,
    ...data,
  })

  return [
    make({
      id: 1,
      parentId: 0,
      title: '工作台',
      type: 'menu',
      icon: 'DashboardOutlined',
      path: '/dashboard',
      component: 'dashboard/index',
      permission: 'dashboard:view',
      sort: 1,
      remark: '经营数据总览与待办事项',
    }),
    make({
      id: 100,
      parentId: 0,
      title: '系统管理',
      type: 'directory',
      icon: 'SettingOutlined',
      path: '/system',
      sort: 2,
      remark: '用户、角色与菜单权限配置',
    }),
    make({
      id: 101,
      parentId: 100,
      title: '用户管理',
      type: 'menu',
      icon: 'TeamOutlined',
      path: '/system/user',
      component: 'system/user/index',
      permission: 'system:user:list',
      sort: 1,
      remark: '管理后台账号、角色与状态',
    }),
    make({ id: 1011, parentId: 101, title: '新增用户', type: 'button', permission: 'system:user:add', sort: 1 }),
    make({ id: 1012, parentId: 101, title: '编辑用户', type: 'button', permission: 'system:user:edit', sort: 2 }),
    make({ id: 1013, parentId: 101, title: '删除用户', type: 'button', permission: 'system:user:delete', sort: 3 }),
    make({ id: 1014, parentId: 101, title: '导出用户', type: 'button', permission: 'system:user:export', sort: 4 }),
    make({ id: 1015, parentId: 101, title: '重置密码', type: 'button', permission: 'system:user:reset', sort: 5 }),
    make({ id: 1016, parentId: 101, title: '查看用户', type: 'button', permission: 'system:user:view', sort: 6 }),
    make({
      id: 102,
      parentId: 100,
      title: '角色管理',
      type: 'menu',
      icon: 'SafetyCertificateOutlined',
      path: '/system/role',
      component: 'system/role/index',
      permission: 'system:role:list',
      sort: 2,
      remark: '角色与功能权限分配',
    }),
    make({ id: 1021, parentId: 102, title: '新增角色', type: 'button', permission: 'system:role:add', sort: 1 }),
    make({ id: 1022, parentId: 102, title: '编辑角色', type: 'button', permission: 'system:role:edit', sort: 2 }),
    make({ id: 1023, parentId: 102, title: '删除角色', type: 'button', permission: 'system:role:delete', sort: 3 }),
    make({ id: 1024, parentId: 102, title: '分配权限', type: 'button', permission: 'system:role:assign', sort: 4 }),
    make({
      id: 103,
      parentId: 100,
      title: '菜单管理',
      type: 'menu',
      icon: 'MenuOutlined',
      path: '/system/menu',
      component: 'system/menu/index',
      permission: 'system:menu:list',
      sort: 3,
      remark: '目录、页面与按钮权限配置',
    }),
    make({ id: 1031, parentId: 103, title: '新增菜单', type: 'button', permission: 'system:menu:add', sort: 1 }),
    make({ id: 1032, parentId: 103, title: '编辑菜单', type: 'button', permission: 'system:menu:edit', sort: 2 }),
    make({ id: 1033, parentId: 103, title: '删除菜单', type: 'button', permission: 'system:menu:delete', sort: 3 }),
    make({
      id: 104,
      parentId: 100,
      title: '用户详情',
      type: 'menu',
      icon: 'ProfileOutlined',
      path: '/system/user/:id',
      component: 'system/user/detail',
      permission: 'system:user:view',
      sort: 4,
      hidden: true,
      activeMenu: '/system/user',
      remark: '用户管理详情页（隐藏菜单）',
    }),
    make({
      id: 200,
      parentId: 0,
      title: '业务中心',
      type: 'directory',
      icon: 'ShopOutlined',
      path: '/business',
      sort: 3,
      remark: '订单业务示例模块',
    }),
    make({
      id: 201,
      parentId: 200,
      title: '订单管理',
      type: 'menu',
      icon: 'UnorderedListOutlined',
      path: '/business/order',
      component: 'business/order/index',
      permission: 'business:order:list',
      sort: 1,
      remark: '订单查询、新增、编辑与导出',
    }),
    make({ id: 2011, parentId: 201, title: '查看订单', type: 'button', permission: 'business:order:view', sort: 1 }),
    make({ id: 2012, parentId: 201, title: '新增订单', type: 'button', permission: 'business:order:add', sort: 2 }),
    make({ id: 2013, parentId: 201, title: '编辑订单', type: 'button', permission: 'business:order:edit', sort: 3 }),
    make({ id: 2014, parentId: 201, title: '删除订单', type: 'button', permission: 'business:order:delete', sort: 4 }),
    make({ id: 2015, parentId: 201, title: '导出订单', type: 'button', permission: 'business:order:export', sort: 5 }),
    make({
      id: 202,
      parentId: 200,
      title: '订单详情',
      type: 'menu',
      icon: 'ProfileOutlined',
      path: '/business/order/:id',
      component: 'business/order/detail',
      permission: 'business:order:view',
      sort: 2,
      hidden: true,
      activeMenu: '/business/order',
      remark: '订单详情页（隐藏菜单）',
    }),
    make({
      id: 203,
      parentId: 200,
      title: '创建订单',
      type: 'menu',
      icon: 'FormOutlined',
      path: '/business/form',
      component: 'business/order/form',
      permission: 'business:order:add',
      sort: 3,
      remark: '完整表单页示例',
    }),
  ]
}

const EXTRA_USERS: Array<[string, string, Gender, string, number]> = [
  ['chenjiayi', '陈嘉怡', 'female', '市场运营部', 2],
  ['wangyifan', '王一帆', 'male', '产品研发部', 5],
  ['lisiyuan', '李思远', 'male', '产品研发部', 4],
  ['zhangruoxi', '张若溪', 'female', '设计中心', 5],
  ['zhaomingzhe', '赵明哲', 'male', '供应链中心', 7],
  ['sunyutong', '孙语桐', 'female', '客户成功部', 6],
  ['zhouzihan', '周子涵', 'male', '财务部', 8],
  ['wujingyi', '吴静怡', 'female', '市场运营部', 3],
  ['zhenghaoran', '郑浩然', 'male', '产品研发部', 2],
  ['fenganran', '冯安然', 'female', '设计中心', 5],
  ['chuqingyang', '褚清扬', 'male', '市场运营部', 4],
  ['weishuning', '卫舒宁', 'female', '客户成功部', 6],
  ['jiangshuyao', '蒋书瑶', 'female', '供应链中心', 7],
  ['shenyizhou', '沈亦舟', 'male', '财务部', 8],
  ['hanzhixia', '韩知夏', 'female', '市场运营部', 2],
  ['yangjingxing', '杨景行', 'male', '产品研发部', 5],
  ['zhukexin', '朱可欣', 'female', '客户成功部', 3],
  ['qinyimo', '秦以沫', 'female', '财务部', 4],
  ['youjianing', '尤佳宁', 'female', '客户成功部', 6],
  ['xuxingye', '许星野', 'male', '供应链中心', 7],
  ['gunanqiao', '顾南乔', 'female', '设计中心', 8],
  ['lujingming', '陆景明', 'male', '产品研发部', 2],
  ['bailu', '白露', 'female', '市场运营部', 5],
  ['songqinghe', '宋清和', 'male', '财务部', 4],
  ['tangkesong', '唐可颂', 'female', '客户成功部', 6],
  ['hezhiyi', '何知意', 'female', '设计中心', 7],
  ['fangyian', '方以安', 'male', '供应链中心', 8],
  ['jiangwanzhao', '江晚照', 'female', '市场运营部', 2],
  ['yeqinghuan', '叶清欢', 'female', '产品研发部', 1],
]

function createUsers(): MockUser[] {
  const now = dayjs()
  const departments = ['产品研发部', '设计中心', '市场运营部', '客户成功部', '财务部', '供应链中心']
  const users: MockUser[] = [
    {
      id: 1,
      username: 'admin',
      nickname: '林知远',
      gender: 'male',
      phone: '13800138000',
      email: 'admin@antadmin.dev',
      department: '产品研发部',
      roleId: 1,
      roleName: '超级管理员',
      status: 1,
      avatarColor: '#1677ff',
      password: 'admin123',
      remark: '系统内置超级管理员，负责平台整体配置',
      createdAt: now.subtract(420, 'day').format('YYYY-MM-DD HH:mm:ss'),
      lastLoginAt: now.subtract(18, 'minute').toISOString(),
    },
    {
      id: 2,
      username: 'operator',
      nickname: '苏晚晴',
      gender: 'female',
      phone: '13800138001',
      email: 'operator@antadmin.dev',
      department: '市场运营部',
      roleId: 2,
      roleName: '运营管理员',
      status: 1,
      avatarColor: '#0ea5a4',
      password: '123456',
      remark: '负责订单运营与日常业务处理',
      createdAt: now.subtract(286, 'day').format('YYYY-MM-DD HH:mm:ss'),
      lastLoginAt: now.subtract(2, 'hour').toISOString(),
    },
    {
      id: 3,
      username: 'viewer',
      nickname: '周予安',
      gender: 'male',
      phone: '13800138002',
      email: 'viewer@antadmin.dev',
      department: '财务部',
      roleId: 3,
      roleName: '数据观察员',
      status: 1,
      avatarColor: '#8b5cf6',
      password: '123456',
      remark: '只读账号，用于查看订单与经营数据',
      createdAt: now.subtract(190, 'day').format('YYYY-MM-DD HH:mm:ss'),
      lastLoginAt: now.subtract(1, 'day').toISOString(),
    },
  ]

  EXTRA_USERS.forEach(([username, nickname, gender, department, roleId], index) => {
    const id = index + 4
    const disabled = [11, 18, 27].includes(id)
    const createdAt = now.subtract(140 - index * 4, 'day')
    users.push({
      id,
      username,
      nickname,
      gender,
      phone: `139${String(10000000 + id)}`,
      email: `${username}@antadmin.dev`,
      department: department || departments[index % departments.length],
      roleId,
      roleName: '',
      status: disabled ? 0 : 1,
      avatarColor: AVATAR_COLORS[id % AVATAR_COLORS.length],
      password: '123456',
      remark: index % 6 === 0 ? '通过批量导入创建' : undefined,
      createdAt: createdAt.format('YYYY-MM-DD HH:mm:ss'),
      lastLoginAt: disabled
        ? now.subtract(38 + index, 'day').toISOString()
        : now.subtract(2 + index * 9, 'hour').toISOString(),
    })
  })

  return users
}

function createRoles(menuIds: number[]): RoleItem[] {
  const now = dayjs()
  const allIds = menuIds
  const business = [200, 201, 2011, 202]
  const orderManager = [200, 201, 2011, 2012, 2013, 2014, 2015, 202, 203]

  const definitions: Array<Omit<RoleItem, 'createdAt' | 'userCount' | 'menuIds'> & { menuIds: number[] }> = [
    {
      id: 1,
      name: '超级管理员',
      code: 'admin',
      description: '拥有系统全部菜单与操作权限，可管理用户、角色与菜单',
      status: 1,
      isSystem: true,
      menuIds: allIds,
    },
    {
      id: 2,
      name: '运营管理员',
      code: 'operator',
      description: '负责订单业务处理，可新增、编辑、删除与导出订单',
      status: 1,
      isSystem: false,
      menuIds: [1, ...orderManager],
    },
    {
      id: 3,
      name: '数据观察员',
      code: 'viewer',
      description: '只读角色，可查看控制台与订单数据，不包含操作按钮',
      status: 1,
      isSystem: false,
      menuIds: [1, ...business],
    },
    {
      id: 4,
      name: '财务专员',
      code: 'finance',
      description: '查看订单数据并导出对账明细，不参与订单编辑',
      status: 1,
      isSystem: false,
      menuIds: [1, 200, 201, 2011, 2015, 202],
    },
    {
      id: 5,
      name: '内容编辑',
      code: 'editor',
      description: '可创建与编辑订单内容，不可删除订单',
      status: 1,
      isSystem: false,
      menuIds: [1, 200, 201, 2011, 2012, 2013, 202, 203],
    },
    {
      id: 6,
      name: '客服主管',
      code: 'service',
      description: '处理订单咨询与售后，可查看、创建、编辑并导出订单',
      status: 1,
      isSystem: false,
      menuIds: [1, 200, 201, 2011, 2012, 2013, 2015, 202, 203],
    },
    {
      id: 7,
      name: '仓储管理员',
      code: 'warehouse',
      description: '关注订单履约，可编辑与删除异常订单',
      status: 1,
      isSystem: false,
      menuIds: [1, 200, 201, 2011, 2013, 2014, 202],
    },
    {
      id: 8,
      name: '审计专员',
      code: 'auditor',
      description: '只读查看并导出订单，用于合规审计',
      status: 1,
      isSystem: false,
      menuIds: [1, 200, 201, 2011, 2015, 202],
    },
  ]

  return definitions.map((role, index) => ({
    ...role,
    userCount: 0,
    createdAt: now.subtract(150 - index * 12, 'day').format('YYYY-MM-DD HH:mm:ss'),
  }))
}

const CUSTOMERS: Array<{ name: string; phone: string; address: string }> = [
  { name: '陈嘉怡', phone: '13612345601', address: '上海市徐汇区漕溪北路 88 号 3 幢 1202 室' },
  { name: '王一帆', phone: '13612345602', address: '杭州市西湖区文三路 478 号华星时代广场 A 座 806' },
  { name: '李思远', phone: '13612345603', address: '北京市朝阳区望京街 10 号院 6 号楼 1503' },
  { name: '张若溪', phone: '13612345604', address: '深圳市南山区科苑南路 2666 号中国华润大厦 18F' },
  { name: '赵明哲', phone: '13612345605', address: '成都市高新区天府大道北段 1700 号 2 栋 901' },
  { name: '孙语桐', phone: '13612345606', address: '南京市建邺区江东中路 369 号奥体新城 5 幢 502' },
  { name: '周子涵', phone: '13612345607', address: '广州市天河区珠江新城华夏路 30 号 2206' },
  { name: '吴静怡', phone: '13612345608', address: '苏州市工业园区苏州大道西 118 号 2 幢 1101' },
  { name: '郑浩然', phone: '13612345609', address: '武汉市洪山区珞喻路 108 号 9 栋 303' },
  { name: '冯安然', phone: '13612345610', address: '厦门市思明区环岛东路 1811 号 5 号楼 702' },
  { name: '褚清扬', phone: '13612345611', address: '西安市雁塔区科技路 33 号高新国际商务中心 12F' },
  { name: '卫舒宁', phone: '13612345612', address: '长沙市岳麓区潇湘中路 328 号 7 栋 1604' },
  { name: '蒋书瑶', phone: '13612345613', address: '青岛市市南区香港中路 61 号 3 号楼 801' },
  { name: '沈亦舟', phone: '13612345614', address: '重庆市渝北区金开大道 99 号 1 幢 1002' },
  { name: '韩知夏', phone: '13612345615', address: '天津市南开区卫津路 92 号 4 号楼 605' },
  { name: '杨景行', phone: '13612345616', address: '宁波市鄞州区宁穿路 1811 号 2 幢 2104' },
  { name: '朱可欣', phone: '13612345617', address: '合肥市蜀山区潜山路 320 号 8 栋 1302' },
  { name: '秦以沫', phone: '13612345618', address: '福州市台江区江滨西大道 100 号 6 号楼 903' },
]

function createOrders(now: dayjs.Dayjs, count: number): OrderRecord[] {
  const random = createRandom(20261217)
  const channelPool: OrderChannel[] = ['online', 'online', 'online', 'store', 'store', 'wechat', 'wechat', 'wechat', 'douyin', 'douyin']
  const remarks = ['请工作日配送', '需要开具电子发票', '礼品包装，请勿放价格单', '送达前请电话联系', '']
  const orders: OrderRecord[] = []

  for (let index = 0; index < count; index += 1) {
    const daysAgo = Math.floor((index / count) * 84)
    let createdAt = now
      .subtract(daysAgo, 'day')
      .startOf('day')
      .add(8 + Math.floor(random() * 12), 'hour')
      .add(Math.floor(random() * 60), 'minute')
      .add(Math.floor(random() * 60), 'second')
    if (createdAt.isAfter(now)) {
      createdAt = now.subtract(16 + Math.floor(random() * 260), 'minute')
    }

    const product = PRODUCT_CATALOG[Math.floor(random() * PRODUCT_CATALOG.length)]
    const customer = CUSTOMERS[Math.floor(random() * CUSTOMERS.length)]
    const quantity = random() < 0.68 ? 1 : random() < 0.82 ? 2 : 3

    const r = random()
    let status: OrderStatus
    if (daysAgo <= 1) {
      status = r < 0.24 ? 'pending' : r < 0.62 ? 'paid' : r < 0.86 ? 'shipped' : 'completed'
    } else if (daysAgo <= 4) {
      status = r < 0.07 ? 'cancelled' : r < 0.14 ? 'pending' : r < 0.36 ? 'paid' : r < 0.62 ? 'shipped' : 'completed'
    } else {
      status = r < 0.065 ? 'cancelled' : r < 0.11 ? 'pending' : r < 0.16 ? 'paid' : r < 0.22 ? 'shipped' : 'completed'
    }

    const clampNow = (value: dayjs.Dayjs) => (value.isAfter(now) ? now : value)
    let paidAt: dayjs.Dayjs | undefined
    let shippedAt: dayjs.Dayjs | undefined
    let completedAt: dayjs.Dayjs | undefined
    let cancelledAt: dayjs.Dayjs | undefined

    if (['paid', 'shipped', 'completed'].includes(status)) {
      paidAt = clampNow(createdAt.add(8 + Math.floor(random() * 55), 'minute'))
    }
    if (['shipped', 'completed'].includes(status)) {
      shippedAt = clampNow((paidAt || createdAt).add(4 + Math.floor(random() * 22), 'hour'))
    }
    if (status === 'completed') {
      completedAt = clampNow((shippedAt || createdAt).add(1 + Math.floor(random() * 2), 'day'))
    }
    if (status === 'cancelled') {
      cancelledAt = clampNow(createdAt.add(20 + Math.floor(random() * 240), 'minute'))
    }

    const paymentR = random()
    const paymentMethod: PaymentMethod =
      paymentR < 0.45 ? 'wechat' : paymentR < 0.8 ? 'alipay' : paymentR < 0.94 ? 'card' : 'balance'
    const createdAtIso = createdAt.toISOString()

    orders.push({
      id: index + 1,
      orderNo: `AD${createdAt.format('YYYYMMDD')}${1000 + index}`,
      customerName: customer.name,
      customerPhone: customer.phone,
      address: customer.address,
      productName: product.value,
      sku: product.sku,
      quantity,
      unitPrice: product.unitPrice,
      amount: product.unitPrice * quantity,
      channel: channelPool[Math.floor(random() * channelPool.length)],
      status,
      paymentMethod,
      remark: remarks[Math.floor(random() * remarks.length)] || undefined,
      createdAt: createdAtIso,
      updatedAt: (completedAt || cancelledAt || shippedAt || paidAt || createdAt).toISOString(),
      paidAt: paidAt?.toISOString(),
      shippedAt: shippedAt?.toISOString(),
      completedAt: completedAt?.toISOString(),
      cancelledAt: cancelledAt?.toISOString(),
    })
  }

  return orders
}

function seedDatabase(): MockDb {
  const now = dayjs()
  const menus = createMenus()
  const roles = createRoles(menus.map((menu) => menu.id))
  const users = createUsers()
  roles.forEach((role) => {
    role.userCount = users.filter((user) => user.roleId === role.id).length
  })
  users.forEach((user) => {
    const role = roles.find((item) => item.id === user.roleId)
    user.roleName = role?.name || '未知角色'
  })

  return {
    version: DB_VERSION,
    users,
    roles,
    menus,
    orders: createOrders(now, ORDERS_COUNT),
    sequence: {
      user: 32,
      role: 8,
      menu: 3000,
      order: 1000 + ORDERS_COUNT - 1,
    },
  }
}

function persist(db: MockDb): void {
  memoryDb = db
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db))
  } catch {
    // localStorage 不可用（如隐私模式）时退化为内存数据
  }
}

export function getDb(): MockDb {
  if (memoryDb) return memoryDb
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as MockDb
      if (parsed.version === DB_VERSION) {
        memoryDb = parsed
        return parsed
      }
    }
  } catch {
    // 数据损坏则重新生成
  }
  const seeded = seedDatabase()
  persist(seeded)
  return seeded
}

export function saveDb(db: MockDb): void {
  persist(db)
}

/** 重置演示数据（同时清除登录态由调用方处理） */
export function resetMockDb(): MockDb {
  memoryDb = null
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // ignore
  }
  const seeded = seedDatabase()
  persist(seeded)
  return seeded
}
