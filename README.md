# Ant Admin

[![Vue 3](https://img.shields.io/badge/Vue-3.5-42b883?logo=vuedotjs&logoColor=white)](https://vuejs.org/)
[![Ant Design Vue](https://img.shields.io/badge/Ant%20Design%20Vue-4.x-1677ff)](https://antdv.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![GitHub stars](https://img.shields.io/github/stars/294290569/ant-admin?style=social)](https://github.com/294290569/ant-admin)

> 基于 **Vue 3 + TypeScript + Vite + Ant Design Vue** 的开箱即用企业中后台前端框架。
> 内置登录鉴权、动态菜单、按钮权限、多标签页、主题配置与可复用的查询 / 表格组件，不依赖后端即可完整体验。

一套面向中后台场景的前端基座：把「菜单、权限、布局、主题、列表页、表单页、详情页、请求层」这些每个项目都要重做一遍的事情提前做好；业务开发只需要写页面、配置菜单、接真实接口。

**在线体验（GitHub Pages）**：<https://294290569.github.io/ant-admin/>  
**GitHub 仓库**：<https://github.com/294290569/ant-admin>  
> 在线演示使用前端 Mock 与浏览器本地存储，无需任何后端；打开后可用下方演示账号直接登录。建议使用桌面端浏览器获得完整体验。

![控制台](docs/screenshots/dashboard.png)

## 目录

- [特性一览](#特性一览)
- [快速开始](#快速开始)
- [演示账号](#演示账号)
- [功能地图](#功能地图)
- [界面预览](#界面预览)
- [项目结构](#项目结构)
- [二次开发指南](#二次开发指南)
  - [新增一个页面](#1-新增一个页面)
  - [菜单与权限配置](#2-菜单与权限配置)
  - [按钮级权限](#3-按钮级权限)
  - [SearchForm 查询区](#4-searchform-查询区)
  - [ProTable 表格](#5-protable-表格)
  - [useTable 列表逻辑](#6-usetable-列表逻辑)
  - [统一 HTTP 与 API](#7-统一-http-与-api)
  - [主题与布局配置](#8-主题与布局配置)
- [接入真实后端](#接入真实后端)
- [接口约定](#接口约定)
- [验证与质量](#验证与质量)
- [常见问题](#常见问题)
- [开源协议与贡献](#开源协议与贡献)

## 特性一览

| 能力 | 说明 |
| --- | --- |
| 登录 / 退出 | 登录表单校验、记住账号、登录态持久化、退出确认、401 自动清理并带 `redirect` 回跳、登录态访问限制 |
| 动态菜单 | 菜单由角色权限驱动，后端返回菜单树后动态注册路由；支持二级菜单、目录递归嵌套、隐藏页面、路由参数与 `activeMenu` |
| 按钮权限 | `v-permission` 指令、`usePermission()`、`ProTable action.permission` 三种方式；超级管理员 `*:*:*` 自动放行 |
| 菜单管理 | 树形表格 + 新增 / 编辑 / 删除，支持目录 / 页面 / 按钮三种类型、图标选择、页面组件路径、隐藏菜单、高亮菜单、排序与状态 |
| 角色管理 | 角色 CRUD + 可视化权限树分配；保存后菜单与按钮权限即时写入角色，重新登录（或刷新）生效 |
| 可复用列表组件 | `SearchForm` 可折叠查询区 + `ProTable` 表格（内嵌分页、列设置、多选、排序、可配置操作栏、插槽扩展） |
| 页面示例 | 控制台、用户列表 / 详情、角色列表、菜单管理、订单列表 / 详情 / 创建表单、个人中心、404 |
| 可配置界面 | 多标签页开关与风格、深 / 浅菜单、品牌主色 + 自定义色、字体与字号、按钮 / 控件尺寸、圆角、面包屑；实时生效并本地持久化 |
| 统一请求层 | Axios 实例封装、请求 / 响应拦截、业务码处理、全局错误提示、401 单例处理、泛型 `http.get/post/put/delete` |
| 前端 Mock | 浏览器端 Axios Adapter 拦截，无后端即可运行；数据持久化到 localStorage，支持一键重置；所有增删改查真实生效 |
| 工程化 | Vue 3.5 `<script setup lang="ts">`、Vite 5、严格 TypeScript、按需加载页面、构建分包、Playwright 冒烟测试 |

## 快速开始

环境要求：

- Node.js ≥ 18（本项目使用本机默认 **Node v22.22.2** 开发与构建）
- 包管理器使用 **yarn**（项目提供 `yarn.lock`，请勿用 npm 安装依赖）

```bash
cd ant-admin
yarn install       # 安装依赖
yarn dev           # 启动开发环境，默认 http://localhost:5173
```

生产构建与本地预览：

```bash
yarn build         # vue-tsc 类型检查 + vite build，输出 dist/
yarn preview       # 预览构建产物，默认 http://localhost:4173
yarn screenshots   # 可选：重新生成 docs/screenshots 界面截图（需先 yarn build）
```

> 演示构建默认开启前端 Mock（`.env.production` 中 `VITE_USE_MOCK=true`），所以 `yarn preview` 无需任何后端即可完整使用。
> 接入真实后端只需将 `VITE_USE_MOCK` 改为 `false`，详见[接入真实后端](#接入真实后端)。

## 演示账号

登录页提供三张快捷填充卡片，点击即可填入账号密码：

| 角色 | 账号 | 密码 | 能做什么 |
| --- | --- | --- | --- |
| 超级管理员 | `admin` | `admin123` | 全部菜单、全部按钮、系统配置能力 |
| 运营管理员 | `operator` | `123456` | 只能看到「工作台 / 业务中心」，可增删改查订单、导出与创建订单；看不到系统管理 |
| 只读访客 | `viewer` | `123456` | 只能看到「工作台 / 业务中心」，订单页仅有「查看」操作，无新增 / 编辑 / 删除 / 导出按钮 |

> 账号与密码仅用于内置 Mock 演示。接入真实后端后，请删除登录页的演示账号区或替换为真实初始化账号。

可以在右上角头像菜单 → **重置演示数据** 恢复初始菜单、角色、用户和订单，并自动退出登录。

## 功能地图

```
登录 /login
工作台 /dashboard                         经营 KPI、趋势图、渠道占比、热销商品、最近订单、待办事项
系统管理（目录）
  ├─ 用户管理 /system/user                列表 + 查询 + 增删改查 + 状态切换 + 批量删除 + CSV 导出
  ├─ 角色管理 /system/role                角色 CRUD + 权限树分配
  ├─ 菜单管理 /system/menu                树表 + 目录 / 页面 / 按钮配置
  └─ 用户详情 /system/user/:id           隐藏菜单，详情页示例
业务中心（目录）
  ├─ 订单管理 /business/order             列表 + 查询 + 排序 + 新增 / 编辑 / 删除 / 导出
  ├─ 创建订单 /business/form              独立表单页示例（分区表单 + 吸顶金额摘要）
  └─ 订单详情 /business/order/:id         隐藏菜单，状态步骤条 + 信息明细 + 操作
个人中心 /profile                         头像菜单进入，维护个人资料与登录密码
404                                     无权限 / 路由不存在时的兜底页
```

界面支持 1440 桌面、平板与 390 手机宽度；侧边栏在 ≤ 991px 时切换为抽屉式导航。

## 界面预览

### 登录页

![登录页](docs/screenshots/login.png)

### 用户管理

![用户管理](docs/screenshots/user-list.png)

### 订单管理

![订单管理](docs/screenshots/order-list.png)

### 界面设置

![界面设置](docs/screenshots/settings.png)

### 更多页面

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/role-permission.png" alt="角色权限分配" /><br /><sub>角色权限分配 · 目录 / 页面 / 按钮三类权限节点</sub></td>
    <td width="50%"><img src="docs/screenshots/menu-list.png" alt="菜单管理" /><br /><sub>菜单管理 · 树形表格与目录 / 页面 / 按钮配置</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/user-detail.png" alt="用户详情" /><br /><sub>用户详情 · 个人资料、账号信息与登录动态</sub></td>
    <td width="50%"><img src="docs/screenshots/order-detail.png" alt="订单详情" /><br /><sub>订单详情 · 状态步骤条、明细、金额汇总与订单动态</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/order-form.png" alt="创建订单" /><br /><sub>创建订单 · 分区表单 + 吸顶金额摘要</sub></td>
    <td width="50%"><img src="docs/screenshots/role-list.png" alt="角色管理" /><br /><sub>角色管理 · 内置角色保护与用户数统计</sub></td>
  </tr>
</table>

移动端 390×844：

<p>
  <img src="docs/screenshots/mobile-login.png" alt="移动端登录" width="290" />
  &nbsp;&nbsp;
  <img src="docs/screenshots/mobile-dashboard.png" alt="移动端控制台" width="290" />
</p>

## 项目结构

```text
ant-admin/
├─ docs/
│  ├─ COMPONENTS.md            # SearchForm / ProTable / useTable 等详细 API
│  └─ screenshots/             # 界面截图
├─ public/favicon.svg
├─ scripts/
│  ├─ smoke.mjs                # Playwright 冒烟测试
│  ├─ capture.mjs              # README 界面截图生成
│  └─ helpers.mjs              # Chromium 查找与 preview 启动辅助
├─ src/
│  ├─ api/                     # 按业务域拆分的接口文件（auth / user / role / menu / order / dashboard）
│  ├─ components/
│  │  ├─ SearchForm/           # 可折叠查询区组件（配置 + 插槽）
│  │  ├─ ProTable/             # 数据表格（内嵌 TablePagination、列设置、操作栏、多选、排序）
│  │  ├─ PageHeader/           # 页面标题与说明
│  │  └─ BrandLogo/            # 品牌标识
│  ├─ composables/
│  │  ├─ useTable.ts           # 列表页数据 / 分页 / 排序 / 多选逻辑
│  │  └─ usePermission.ts      # 脚本内权限判断
│  ├─ config/
│  │  ├─ app.ts                # 应用名、演示账号、部门等
│  │  ├─ icons.ts              # 菜单图标注册表
│  │  ├─ order.ts              # 订单状态、渠道、商品目录
│  │  └─ theme.ts              # 默认界面设置、主题色预设、字体选项
│  ├─ directives/permission.ts # v-permission 指令
│  ├─ layouts/
│  │  ├─ index.vue             # 整体布局（侧栏 + 顶栏 + 标签栏 + 内容区）
│  │  └─ components/           # Sidebar / HeaderBar / Breadcrumb / TabsBar / SettingsDrawer / UserDropdown
│  ├─ mock/
│  │  ├─ index.ts              # 浏览器端 Mock Adapter 与鉴权
│  │  ├─ db.ts                 # 种子数据与 localStorage 持久化
│  │  ├─ handlers.ts           # 全部接口实现与权限 / 校验逻辑
│  │  └─ dashboard.ts          # 控制台聚合统计
│  ├─ router/
│  │  ├─ index.ts              # 静态路由
│  │  ├─ guard.ts              # 登录态 / 动态路由 / 标签页 / 标题守卫
│  │  └─ componentMap.ts       # import.meta.glob 自动注册 views 组件
│  ├─ stores/                  # app（界面设置）/ auth / permission（动态路由）/ tabs
│  ├─ styles/index.less        # 设计 token、重置、Ant 细节与全局工具类
│  ├─ types/                   # 业务类型与 API 类型
│  ├─ utils/                   # http / auth / 格式化 / CSV 导出 / 树工具
│  └─ views/                   # 页面
├─ .env.development
├─ .env.production
├─ .env.example
├─ vite.config.ts
└─ package.json
```

## 二次开发指南

### 1. 新增一个页面

以新增「公告管理」为例，三步即可接入框架：

**① 新建页面文件** `src/views/example/notice/index.vue`

```vue
<script setup lang="ts">
import { ref } from 'vue'
import type { ProTableColumn } from '@/components/ProTable/types'

const columns: ProTableColumn[] = [
  { title: '标题', dataIndex: 'title', width: 260 },
  { title: '发布时间', dataIndex: 'createdAt', width: 180 },
]
const list = ref([{ id: 1, title: '系统升级公告', createdAt: '2026-12-17 10:00' }])
</script>

<template>
  <div class="page">
    <ProTable :columns="columns" :data-source="list" />
  </div>
</template>
```

> `src/router/componentMap.ts` 通过 `import.meta.glob('/src/views/**/*.vue')` 自动发现页面，无需手动改路由表、无需手动 import 页面。

**② 在菜单管理中配置菜单**

登录 `admin` → 系统管理 → 菜单管理 → 新增菜单：

- 类型：`页面`
- 上级：选择某个目录（或根节点）
- 菜单名称：`公告管理`
- 路由地址：`/example/notice`
- 页面组件：`example/notice/index`
- 权限标识：`example:notice:list`
- 图标：任选（在 `src/config/icons.ts` 中注册）

如果还需要按钮权限，在该页面菜单下继续新增 `按钮` 类型子节点，例如 `example:notice:add`。

**③ 给角色分配权限**

系统管理 → 角色管理 → 某角色 → 分配权限 → 勾选「公告管理」及对应按钮 → 保存。
拥有该角色的账号重新登录（或刷新页面）后即可看到菜单与按钮；`admin` 超级管理员始终拥有全部菜单与按钮。

真实项目中也可以直接改后端菜单数据；只要 `/auth/menus` 返回结构一致的菜单树，前端就会自动注册路由。

### 2. 菜单与权限配置

菜单节点统一建模为 `MenuItem`（`src/types/menu.ts`）：

| 字段 | 说明 |
| --- | --- |
| `type` | `directory` 目录 / `menu` 页面 / `button` 按钮 |
| `parentId` | 上级节点 id，根节点为 `0`；目录可挂根或目录，页面可挂根或目录，按钮必须挂在页面下 |
| `title` / `icon` | 菜单名称与图标（图标为 `src/config/icons.ts` 中的注册名） |
| `path` | 路由地址，例如 `/system/user`、`/business/order/:id`；目录和页面必填且唯一 |
| `component` | 页面组件路径，相对于 `src/views` 且不含 `.vue`，例如 `business/order/index` |
| `permission` | 权限标识，例如 `system:user:add`；按钮必填；同类型节点内唯一（页面与其关联按钮可共用同一权限，如「创建订单」页面与「新增订单」按钮） |
| `sort` | 同级排序（升序） |
| `status` | `1` 启用 / `0` 停用；停用后不参与菜单、路由与权限计算 |
| `hidden` | 页面是否在侧栏隐藏（用于详情页等） |
| `activeMenu` | 隐藏页面时高亮的侧栏菜单路径，例如 `/business/order` |

权限与路由的工作方式：

1. 登录后守卫调用 `/auth/user-info` 获取用户、角色与权限标识，调用 `/auth/menus` 获取该用户可见的菜单树。
2. `permission` store 展平菜单中的 `menu` 节点并动态 `router.addRoute('Root', ...)`；`hidden` 页面也会注册路由，只是不出现在侧栏。
3. `permissions` 是角色已选菜单 / 按钮节点上去重后的 `permission` 值；超级管理员为 `*:*:*`。
4. 侧边栏、面包屑、标签页标题与图标均由菜单树和路由 `meta` 驱动。
5. 不存在的路由或当前角色不可访问的页面会进入 `404` 页面（文案同时提示「不存在或暂无访问权限」）。

隐藏详情页示例已经内置：

- 用户详情：菜单 `用户详情`，类型页面，路径 `/system/user/:id`，组件 `system/user/detail`，隐藏，高亮菜单 `/system/user`。
- 订单详情：路径 `/business/order/:id`，隐藏，高亮菜单 `/business/order`。

新增隐藏详情页时按同样方式配置，并把对应详情菜单与查看按钮一起分配给角色；否则角色即使有列表权限也无法打开详情。

菜单管理保存或删除后，会调用 `permissionStore.refreshAccess()` 重新拉取菜单与权限并重建路由，无需整页刷新；如果当前所在页面被删除，会跳转到第一个可访问页面或 404。

### 3. 按钮级权限

**方式一：指令**（无权限时隐藏元素；支持单个权限或数组，数组满足任意一个即可）

```vue
<a-button type="primary" v-permission="'system:user:add'">新增用户</a-button>
<a-button v-permission="['system:user:edit', 'system:user:add']">编辑</a-button>
```

**方式二：脚本 / 模板表达式**

```ts
import { usePermission } from '@/composables/usePermission'

const { hasPermission } = usePermission()
const canExport = hasPermission('business:order:export')
```

**方式三：ProTable 操作栏配置**（`actions[].permission` 自动过滤，见下节）

```ts
const actions = [
  { key: 'edit', label: '编辑', permission: 'system:user:edit', onClick: openEdit },
  { key: 'delete', label: '删除', danger: true, confirm: '确认删除该用户吗？', permission: 'system:user:delete', onClick: remove },
]
```

> 超级管理员拥有 `*:*:*`，`hasPermission` 对任意权限返回 `true`。
> Mock 层同时会校验写操作对应的权限标识，防止仅隐藏按钮而绕过接口；接入真实后端时也应在后端做同样的鉴权。

### 4. SearchForm 查询区

顶部可折叠查询区，配置驱动 + 插槽扩展。示例（用户列表）：

```vue
<SearchForm
  :fields="searchFields"
  :model-value="query"
  :loading="loading"
  @search="handleSearch"
  @reset="handleReset"
/>
```

```ts
import type { SearchField } from '@/components/SearchForm/types'

const searchFields: SearchField[] = [
  { prop: 'keyword', label: '关键词', placeholder: '姓名 / 账号 / 手机号 / 邮箱' },
  { prop: 'roleId', label: '角色', type: 'select', options: roleOptions },
  {
    prop: 'status',
    label: '状态',
    type: 'select',
    options: [
      { label: '启用', value: 1 },
      { label: '停用', value: 0 },
    ],
  },
  { prop: 'dateRange', label: '创建时间', type: 'dateRange' },
]
```

内置类型：`input`（默认）、`select`、`date`、`dateRange`、`number`。`dateRange` 在表单中的值形如 `['2026-11-01', '2026-12-01']`。

特性：

- 自动响应式：桌面折叠 3 个字段、平板 2 个、手机 1 个；点击「展开 / 收起」显示其余字段。
- 查询按钮 loading、Enter 触发查询、重置恢复初始值并触发 `reset`。
- `modelValue` 通过 `v-model` 或 `:model-value` 传入；查询 / 重置事件都会携带完整表单值。
- 字段支持 `fieldProps` 透传 Ant Design 控件属性，例如 `{ allowClear: false, disabledDate }`。
- 扩展内置类型之外的控件：给字段设置 `slot`，页面提供同名插槽：

```vue
<SearchForm :fields="fields" :model-value="query" @search="handleSearch" @reset="handleReset">
  <template #custom-dept="{ model, field }">
    <a-tree-select v-model:value="model[field.prop]" tree-data="..." placeholder="请选择部门" />
  </template>
</SearchForm>
```

完整 Props / Events 见 [docs/COMPONENTS.md](docs/COMPONENTS.md#searchform)。

### 5. ProTable 表格

表格 + 工具栏 + 内嵌分页都在 `ProTable` 内部；分页由独立组件 `TablePagination` 渲染在表格底部，不需要页面额外拼装分页器。示例（订单列表精简版）：

```vue
<ProTable
  v-model:selected-row-keys="selectedRowKeys"
  :columns="columns"
  :data-source="list"
  :loading="loading"
  :pagination="pagination"
  :actions="rowActions"
  :action-column="{ width: 168 }"
  selectable
  column-setting-key="order-list"
  @page-change="handlePageChange"
  @refresh="refresh"
  @selection-change="handleSelectionChange"
  @sort-change="handleSortChange"
>
  <template #toolbar>
    <a-button type="primary" v-permission="'business:order:add'" @click="openCreate">
      新增订单
    </a-button>
  </template>
  <template #cell-status="{ record }">
    <span class="order-status">{{ ORDER_STATUS_META[record.status].label }}</span>
  </template>
</ProTable>
```

```ts
import type { ProTableColumn, ProTableAction } from '@/components/ProTable/types'

const columns: ProTableColumn[] = [
  { title: '订单号', dataIndex: 'orderNo', width: 186, slot: 'orderNo' },
  { title: '客户', dataIndex: 'customerName', width: 150 },
  { title: '金额', dataIndex: 'amount', width: 130, align: 'right', sorter: true, slot: 'amount' },
  { title: '状态', dataIndex: 'status', width: 110, slot: 'status' },
  { title: '下单时间', dataIndex: 'createdAt', width: 170 },
]

const rowActions: ProTableAction[] = [
  { key: 'view', label: '查看', permission: 'business:order:view', onClick: (record) => router.push(`/business/order/${record.id}`) },
  { key: 'edit', label: '编辑', permission: 'business:order:edit', onClick: (record) => openEdit(record) },
  { key: 'delete', label: '删除', danger: true, permission: 'business:order:delete', confirm: '确认删除该订单吗？删除后不可恢复。', onClick: (record) => remove(record) },
]
```

能力清单：

- **配置列**：`columns` 支持 `title`、`dataIndex`、`width`、`align`、`fixed`、`ellipsis`、`sorter`、`defaultSortOrder`、`slot`、`className`。
- **自定义单元格**：列配置 `slot: 'status'` 后，在 `#cell-status="{ record, text, index }"` 中渲染任意内容。
- **操作栏扩展**：`actions` 支持静态数组或 `(record) => actions[]`，内置权限过滤、危险态、禁用态、气泡确认、异步 loading，以及 `@action` 事件；`actions[].onClick` 可直接处理事件。复杂操作可用 `#action="{ record, index }"` 完全接管操作栏。
- **多选与批量操作**：`selectable` + `v-model:selected-row-keys`，`@selection-change` 同步勾选行；底部展示已选数量。
- **分页内置**：传 `pagination`（`{ current, pageSize, total }`）即可，`@page-change` 交给 `useTable.handlePageChange`；大小切换、快速跳转、总条数、已选统计由 `TablePagination` 组件完成。
- **服务端排序**：列设置 `sorter: true`，监听 `@sort-change="handleSortChange"`，`useTable` 自动附加 `sortField / sortOrder`。
- **列设置**：工具栏右侧内置列显隐设置；传入 `column-setting-key` 可持久化到 localStorage。
- **工具栏**：`#toolbar` 放新增 / 批量删除 / 导出等中间层按钮；`#toolbar-right` 追加自定义按钮；内置刷新与列设置。
- **刷新 / 重载**：点击内置刷新触发 `@refresh`（通常绑定 `useTable.refresh`）。
- **树形表格**：传 `:pagination="false"` 和带 `children` 的数据即可；用 `v-model:expanded-row-keys` 控制展开（菜单管理即使用此模式）。
- **分页关闭**：`:pagination="false"`。`actionColumn` 可配置标题 / 宽度 / 固定方向，或传 `false` 去掉操作列。

完整 Props / Events / Slots 见 [docs/COMPONENTS.md](docs/COMPONENTS.md#protable)。

### 6. useTable 列表逻辑

```ts
import { useTable } from '@/composables/useTable'
import { getOrderListApi, deleteOrderApi } from '@/api/order'
import type { OrderQuery, OrderRecord } from '@/types'

const {
  query,
  list,
  loading,
  pagination,
  sort,
  selectedRowKeys,
  handleSearch,
  handleReset,
  handlePageChange,
  handleSortChange,
  handleSelectionChange,
  refresh,
  reload,
  clearSelection,
} = useTable<OrderRecord>({
  fetcher: (params) => getOrderListApi(params as OrderQuery),
  defaultQuery: { keyword: '', status: undefined, channel: undefined, dateRange: undefined },
  defaultPageSize: 10,
  transform: (values) => {
    const { dateRange, ...rest } = values
    return { ...rest, startDate: dateRange?.[0], endDate: dateRange?.[1] }
  },
})
```

- 自动在 `onMounted` 发起首次请求（`immediate: false` 可关闭）。
- 搜索、重置自动回到第 1 页并清空勾选。
- 页码 / 每页条数变化、排序变化统一调用 `fetchData`；删除最后一页全部数据后自动回退到有效页。
- 并发请求带序号保护，旧响应不会覆盖新结果。
- 请求错误由 HTTP 拦截器统一提示；`useTable` 只负责恢复 loading。

### 7. 统一 HTTP 与 API

```text
页面 / Store → src/api/*.ts → src/utils/http.ts → Axios → Mock Adapter / 真实后端
```

- 实例：`src/utils/http.ts` 中的 Axios 实例 `baseURL = VITE_API_BASE_URL`，超时 15s。
- 请求拦截：自动从 `localStorage` / `sessionStorage` 注入 `Authorization: Bearer <token>`。
- 响应约定：`{ code: number, message: string, data: T }`；`code === 0` 成功；非 0 时全局 `message.error`（除非请求配置 `silent: true`）并 reject `ApiError`。
- `401`：单例处理，清理登录态、动态路由、标签页，跳转 `/login?redirect=当前地址`，并提示登录失效。
- 网络错误 / 超时 / HTTP 4xx、5xx：转换为可读中文提示并 reject。
- API 函数按域拆在 `src/api/`：`auth.ts`、`user.ts`、`role.ts`、`menu.ts`、`order.ts`、`dashboard.ts`，统一从 `@/utils/http` 导入 `http`。

新增接口示例：

```ts
// src/api/notice.ts
import { http } from '@/utils/http'
import type { PageResult } from '@/types'

export interface NoticeQuery { pageNum: number; pageSize: number; keyword?: string }
export interface NoticeItem { id: number; title: string; createdAt: string }

export function getNoticeListApi(params: NoticeQuery): Promise<PageResult<NoticeItem>> {
  return http.get<PageResult<NoticeItem>>('/notices', params)
}

export function createNoticeApi(data: Omit<NoticeItem, 'id' | 'createdAt'>): Promise<NoticeItem> {
  return http.post<NoticeItem>('/notices', data)
}
```

页面里直接 `await getNoticeListApi(...)`，不需要再写 loading 错误弹窗与 token 处理。Mock 场景下需要在 `src/mock/handlers.ts` 增加同路径的 handler；接真实后端时由后端实现即可。

### 8. 主题与布局配置

点击顶栏右侧 **设置** 图标，或头像菜单 → **界面设置**，打开设置抽屉；所有项实时生效并自动保存到 `localStorage["ant-admin:settings"]`：

| 配置 | key | 可选值 | 效果 |
| --- | --- | --- | --- |
| 主题色 | `primaryColor` | 6 个预设 + 自定义取色 | Ant Design token、CSS 变量 `--color-primary / --primary-rgb`、选中菜单、标签、图表主色联动 |
| 菜单风格 | `menuTheme` | `dark` / `light` | 侧边导航深色 / 浅色风格 |
| 多标签页 | `showTabs` | `true / false` | 顶部标签栏显示 / 隐藏 |
| 标签页风格 | `tabsStyle` | `card` / `line` | 卡片标签 / 下划线线条标签 |
| 保留标签页 | `persistTabs` | `true / false` | 浏览器刷新后恢复已打开标签 |
| 字体 | `fontFamily` | 系统默认 / 苹方黑体 / 思源黑体 / 等宽字体 | 全局字体栈（CSS 变量 + Ant token） |
| 字号 | `fontSize` | 12–16 px | 基础正文与 Ant Design 组件字号 |
| 按钮与控件尺寸 | `componentSize` | 紧凑 28px / 标准 36px / 宽松 44px | Ant Design 按钮、输入框、下拉框等控件与表格密度 |
| 圆角 | `borderRadius` | 2–14 px | 按钮、输入框、弹窗、卡片等圆角 |
| 面包屑 | `showBreadcrumb` | `true / false` | 顶栏面包屑显示 / 隐藏 |

实现要点：

- `src/App.vue` 将设置映射为 Ant Design Vue `ConfigProvider` 的 `theme.token`、`components`、`componentSize` 与 `locale`，并同步写 CSS 变量。
- 新增主题预设：修改 `src/config/theme.ts` 的 `THEME_PRESETS`。
- 标签页：`stores/tabs.ts` 维护标签列表、刷新序号，`TabsBar.vue` 负责关闭当前 / 其他 / 左侧 / 右侧 / 全部、右键菜单与刷新当前页；固定标签（工作台）不可关闭。
- 刷新页面保留标签时，如角色权限变更导致某标签路由不存在，`permission` store 会自动清除失效标签。
- 恢复默认：抽屉底部「恢复默认设置」，或在头像菜单中重置演示数据。

所有设置项均可在 `src/config/theme.ts` 中扩展默认值与持久化校验逻辑。

## 接入真实后端

1. 修改环境变量：

   ```dotenv
   # .env.development
   VITE_API_BASE_URL=/api
   VITE_USE_MOCK=false
   VITE_PROXY_TARGET=http://localhost:8080

   # .env.production
   VITE_API_BASE_URL=https://api.example.com
   VITE_USE_MOCK=false
   ```

2. 开发环境在 `vite.config.ts` 中把 `/api` 代理到后端，并按需修改 `rewrite`。
3. 后端实现[接口约定](#接口约定)中的接口，保持响应结构与字段名一致。若后端字段不同，只需调整 `src/api/*.ts` 与 `src/types/*.ts` 的映射，页面无需改动。
4. 删除或替换登录页演示账号区（`src/config/app.ts` 中的 `DEMO_ACCOUNTS`），并隐藏「重置演示数据」菜单项（自动根据 `VITE_USE_MOCK` 控制）。
5. `src/mock/**` 不会在 `VITE_USE_MOCK=false` 时被加载（`http.ts` 中按需 `import('@/mock')`），但构建产物中仍会作为独立异步 chunk 存在，可按需删除该目录与对应动态导入。

> `http.ts` 的响应拦截默认后端返回业务信封 `{ code, message, data }`。如果后端直接返回数据或使用其他包装方式，调整 `src/utils/http.ts` 中的响应拦截器即可。

## 接口约定

所有接口返回 `{ code, message, data }`，`code = 0` 代表成功。接口基址为 `VITE_API_BASE_URL`（默认 `/api`），下述路径不含基址。除登录 / 退出外都需要 `Authorization: Bearer <token>`。

| 模块 | 方法 & 路径 | 说明 |
| --- | --- | --- |
| 认证 | `POST /auth/login` | 入参 `{ username, password, remember? }`，返回 `{ token, expiresIn }` |
|  | `POST /auth/logout` | 退出登录 |
|  | `GET /auth/user-info` | 当前用户、角色编码、权限标识数组 |
|  | `GET /auth/menus` | 当前用户可见菜单树（仅目录 + 页面，含隐藏页面） |
|  | `PUT /auth/profile` | 更新当前用户资料 |
|  | `PUT /auth/password` | 修改密码 `{ oldPassword, newPassword }` |
| 用户 | `GET /users` | 分页列表；支持 `keyword / roleId / status / startDate / endDate / pageNum / pageSize` |
|  | `GET /users/:id` | 详情（含动态记录） |
|  | `POST /users`、`PUT /users/:id`、`DELETE /users/:id` | 增改删 |
|  | `DELETE /users/batch` | 批量删除，body `{ ids }` |
|  | `PUT /users/:id/status` | 启用 / 停用 |
|  | `POST /users/:id/reset-password` | 重置密码为 `123456` |
| 角色 | `GET /roles`、`GET /roles/options` | 分页列表、下拉选项 |
|  | `POST /roles`、`PUT /roles/:id`、`DELETE /roles/:id` | 增改删（系统角色与有用户的角色受保护） |
|  | `PUT /roles/:id/permissions` | body `{ menuIds }`，保存菜单 / 按钮权限 |
| 菜单 | `GET /menus/tree` | 完整菜单树（含按钮） |
|  | `POST /menus`、`PUT /menus/:id`、`DELETE /menus/:id` | 增改删（有子节点不可删） |
| 订单 | `GET /orders` | 分页列表；支持 `keyword / status / channel / startDate / endDate / sortField / sortOrder / pageNum / pageSize` |
|  | `GET /orders/:id`、`POST /orders`、`PUT /orders/:id`、`DELETE /orders/:id` | 详情 / 增 / 改 / 删 |
|  | `DELETE /orders/batch` | body `{ ids }` |
| 控制台 | `GET /dashboard/overview?range=7\|30` | 经营统计聚合数据 |

字段与响应类型以 `src/types/` 为准；Mock 后端同时演示了参数校验、唯一性校验、当前用户保护、系统角色保护等实践，可作为真实后端实现的参考。

## 验证与质量

```bash
yarn typecheck     # vue-tsc --noEmit，严格类型检查
yarn build         # 类型检查 + 生产构建
yarn test:smoke    # Playwright 冒烟测试（需要先 yarn build；脚本会自动启动 preview）
yarn screenshots   # 重新生成 README 截图（需要先 yarn build）
```

冒烟测试覆盖：

- 登录页渲染与演示账号快捷填充；管理员登录进入控制台；
- 控制台：KPI / 图表 / 最近订单 / 待办渲染，7 天 ↔ 30 天统计周期切换与刷新；
- 用户管理：查询区展开 / 收起、关键词过滤、重置、翻页、用户详情、新增弹窗校验；
- 角色管理与权限抽屉；菜单树表的全部展开 / 收起与新增弹窗；
- 订单管理：1440 视口无横向滚动、查询 / 重置、金额排序、新增弹窗校验、详情页与创建表单页；
- 多标签页：关闭当前、刷新当前页、关闭其他与标签切换；
- 界面设置：主题色、浅色菜单、按钮尺寸、线条标签的实时切换、刷新持久化与恢复默认；
- 退出登录；只读访客（`viewer`）菜单隔离、订单页仅可查看且无写操作；无权限路由进入 404；
- 运营管理员（`operator`）可见订单新增 / 批量删除 / 导出及行操作，但不可进入系统管理；
- 移动端 390×844：登录页、控制台无横向溢出，抽屉导航可开合；
- 全程无 console error / pageerror。

本次交付时，已在本机默认 Node v22.22.2 + yarn 1.22.21 下完成 `yarn build`、`yarn typecheck`、`yarn test:smoke`（11 项检查全部通过），并在 Chromium 1440×900 / 390×844 视口做过页面走查；用户 / 角色 / 订单 CRUD、角色权限变更后重新登录生效、菜单新增 → 动态路由 → 删除、个人资料与密码修改、重置演示数据等加深流程也已单独验证。

仓库内置 GitHub Actions：`CI` 在每次 push / PR 时执行类型检查与生产构建；`Deploy Demo to GitHub Pages` 自动将演示站点部署到 <https://294290569.github.io/ant-admin/>。

## 常见问题

**Q：为什么看不到系统管理菜单？**
A：当前账号不是超级管理员。`operator` 与 `viewer` 仅被分配了工作台与业务中心；这是动态菜单 + 权限控制生效的正常表现。用 `admin / admin123` 登录即可看到完整菜单。

**Q：修改了角色权限，为什么当前账号没有变化？**
A：角色权限修改作用于该角色下的账号，当前登录的超级管理员不受影响。让对应角色账号重新登录 / 刷新即可；超级管理员修改菜单后，当前会话会立即刷新路由。

**Q：可以配置三级菜单吗？**
A：可以。`MenuItem` 与路由构建、侧边栏菜单、菜单管理表单均按递归树实现。为保持导航简洁，种子数据使用两级结构；新增目录时选择上级目录即可形成更深层级。按钮必须挂在页面节点下。

**Q：为什么我新增的菜单在侧边栏不显示？**
A：依次检查：菜单状态是否为启用；是否存在「页面」类型且页面组件的相对路径正确（例如 `example/notice/index`）；当前账号的角色是否在「分配权限」中勾选了该页面；隐藏页面不会显示在侧栏，但路由可访问。`admin` 始终拥有全部菜单。

**Q：列表数据保存在哪里？如何清空？**
A：演示数据保存在浏览器 `localStorage["ant-admin:mock-db"]`。头像菜单 →「重置演示数据」会恢复所有种子数据并退出登录；修改 `src/mock/db.ts` 中的 `DB_VERSION` 也会在下次启动时重新生成数据。

**Q：如何接入权限接口返回的按钮权限而不是菜单树？**
A：当前方案从角色已选菜单 / 按钮节点的 `permission` 字段汇总权限；如后端直接返回权限列表，只需让 `/auth/user-info` 的 `permissions` 返回该列表，并保持按钮编码一致。菜单树仍用于路由与侧边栏。

**Q：想换成自己的品牌名 / Logo？**
A：修改 `src/config/app.ts` 的 `APP_NAME`、`public/favicon.svg` 与 `src/components/BrandLogo/index.vue` 中的文字和 SVG；页面 Logo 自动复用该组件。

更多组件级 API、类型定义与扩展示例请见 [docs/COMPONENTS.md](docs/COMPONENTS.md)。

## 开源协议与贡献

本项目基于 [MIT License](LICENSE) 开源，可自由用于个人学习、内部系统与商业项目，请保留版权与许可声明。

欢迎提交 Issue 反馈问题或提出建议，也欢迎 Fork 后提交 Pull Request 一起完善：

- 复现 Bug 时请说明浏览器、Node / yarn 版本与操作步骤；
- 提交代码前建议先运行 `yarn typecheck`、`yarn build` 与 `yarn test:smoke`；
- 新增通用组件或改动数据结构时，请同步更新 [docs/COMPONENTS.md](docs/COMPONENTS.md) 与示例页面。

如果这个项目对你的工作有帮助，欢迎点一个 ⭐ Star，让更多人发现它。
