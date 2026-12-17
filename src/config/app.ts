export interface DemoAccount {
  role: string
  username: string
  password: string
  description: string
  color: string
}

/** 演示账号（内置 Mock 使用；接入真实后端后可删除） */
export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    role: '超级管理员',
    username: 'admin',
    password: 'admin123',
    description: '拥有全部菜单与按钮权限',
    color: '#1677ff',
  },
  {
    role: '运营管理员',
    username: 'operator',
    password: '123456',
    description: '可管理订单，无法进入系统管理',
    color: '#0ea5a4',
  },
  {
    role: '只读访客',
    username: 'viewer',
    password: '123456',
    description: '仅可查看订单，无操作按钮',
    color: '#8b5cf6',
  },
]

export const DEPARTMENT_OPTIONS = [
  '产品研发部',
  '设计中心',
  '市场运营部',
  '客户成功部',
  '财务部',
  '供应链中心',
]

export const APP_NAME = 'Ant Admin'
export const APP_SUBTITLE = '企业级中后台框架'
export const APP_VERSION = 'v1.0.0'
