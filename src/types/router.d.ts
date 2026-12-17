import 'vue-router'

declare module 'vue-router' {
  interface RouteMeta {
    title?: string
    icon?: string
    menuId?: number
    permission?: string
    activeMenu?: string
    hidden?: boolean
    affix?: boolean
    componentKey?: string
    public?: boolean
  }
}

export {}
