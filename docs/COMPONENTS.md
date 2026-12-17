# 组件与扩展 API

本文档是 [README](../README.md) 的组件级参考，覆盖 `SearchForm`、`ProTable`、`TablePagination`、`useTable`、权限指令、界面设置与请求层。

## SearchForm

源码：`src/components/SearchForm/index.vue`；类型：`src/components/SearchForm/types.ts`。

### 基础用法

```vue
<SearchForm
  :fields="fields"
  :model-value="query"
  :loading="loading"
  :collapsed="true"
  @search="handleSearch"
  @reset="handleReset"
/>
```

`search` 与 `reset` 事件都会携带完整的表单值对象；同时会触发 `update:modelValue`，因此既可以用 `:model-value`，也可以使用 `v-model` 监听输入。`modelValue` 的初始值同时作为重置目标；重置后可通过 `reset` 事件拿到新值写回页面查询条件。

### Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `fields` | `SearchField[]` | 必填 | 查询字段配置 |
| `modelValue` | `Record<string, any>` | `{}` | 初始查询值；同时作为重置时的默认值（输入变化通过 `update:modelValue` 通知父级） |
| `loading` | `boolean` | `false` | 查询按钮 loading |
| `collapsed` | `boolean` | `true` | 初始是否折叠 |
| `visibleCount` | `number` | 响应式 | 折叠时显示的字段数；默认桌面（≥1100px）3 个、平板（≥768px）2 个、手机 1 个 |
| `searchText` | `string` | `查询` | 查询按钮文案 |
| `resetText` | `string` | `重置` | 重置按钮文案 |

### Events

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `update:modelValue` | `values` | 表单值变化、查询、重置时触发 |
| `search` | `values` | 点击查询或输入框回车 |
| `reset` | `values` | 点击重置（值已恢复为初始值） |
| `toggle` | `expanded: boolean` | 展开 / 收起状态变化 |

### Expose

| 方法 | 说明 |
| --- | --- |
| `search()` | 触发一次查询 |
| `reset()` | 重置表单并发事件 |
| `getValues()` | 获取当前表单值副本 |
| `toggleExpanded()` | 展开 / 收起（可折叠时） |

### SearchField

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `prop` | `string` | 字段名，对应查询参数 |
| `label` | `string` | 标签文案 |
| `type` | `'input' \| 'select' \| 'date' \| 'dateRange' \| 'number'` | 控件类型，默认 `input` |
| `placeholder` | `string` | 占位文案；`dateRange` 时同时用于开始 / 结束占位 |
| `options` | `{ label, value, disabled? }[]` | `select` 选项 |
| `allowClear` | `boolean` | 是否可清空，默认 `true` |
| `valueFormat` | `string` | 日期值格式，默认 `YYYY-MM-DD` |
| `fieldProps` | `Record<string, unknown>` | 透传给 Ant Design 控件的 props |
| `slot` | `string` | 自定义字段插槽名称 |
| `defaultValue` | `unknown` | 初始值缺省时使用的默认值 |
| `hidden` | `boolean` | 隐藏该字段（配置级隐藏） |

`date` 值为格式化字符串；`dateRange` 值为 `[start, end]` 字符串数组，未选择时为 `undefined`。

### 自定义字段插槽

```vue
<template #custom-dept="{ field, model, value }">
  <a-tree-select v-model:value="model[field.prop]" :tree-data="deptTree" />
</template>
```

```ts
const fields = [{ prop: 'deptId', label: '部门', slot: 'custom-dept' }]
```

插槽作用域：`{ field, model, value }`。插槽内直接修改 `model[field.prop]` 即可，组件会同步发出 `update:modelValue`。

## ProTable

源码：`src/components/ProTable/index.vue`；类型：`src/components/ProTable/types.ts`；内部分页组件：`TablePagination.vue`。

### 基础用法

```vue
<ProTable
  v-model:selected-row-keys="selectedRowKeys"
  :columns="columns"
  :data-source="list"
  :loading="loading"
  :pagination="pagination"
  :actions="rowActions"
  :action-column="{ width: 180 }"
  selectable
  column-setting-key="user-list"
  @page-change="handlePageChange"
  @refresh="refresh"
  @selection-change="handleSelectionChange"
  @sort-change="handleSortChange"
>
  <template #toolbar>
    <a-button type="primary" @click="openCreate">新增用户</a-button>
  </template>
  <template #cell-user="{ record }">
    <span>{{ record.nickname }}</span>
  </template>
</ProTable>
```

### Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `columns` | `ProTableColumn[]` | 必填 | 列配置；操作列由 `actions` / `#action` 自动追加 |
| `dataSource` | `T[]` | 必填 | 表格数据；树形数据在行内提供 `children` |
| `loading` | `boolean` | `false` | 表格 loading |
| `rowKey` | `string \| (record) => Key` | `'id'` | 行唯一标识 |
| `pagination` | `{ current, pageSize, total } \| false` | `undefined` | 传入对象时在表格底部渲染 `TablePagination`；`false` 或省略不渲染 |
| `selectable` | `boolean` | `false` | 开启多选列 |
| `selectedRowKeys` | `(string \| number)[]` | `[]` | 多选受控值，配合 `v-model:selected-row-keys` |
| `actions` | `ProTableAction[] \| (record) => ProTableAction[]` | — | 操作栏配置；自动按 `permission` 过滤 |
| `actionColumn` | `{ title?, width?, fixed? } \| false` | `{ title: '操作', width: 160, fixed: 'right' }` | 操作列整体配置；`false` 关闭操作列 |
| `showRefresh` | `boolean` | `true` | 工具栏是否显示刷新按钮；点击触发 `refresh` 事件 |
| `showColumnSetting` | `boolean` | `true` | 工具栏是否显示列显隐设置 |
| `columnSettingKey` | `string` | `''` | 列设置 localStorage key；传入后持久化隐藏列 |
| `defaultExpandAllRows` | `boolean` | `false` | 树形表格默认展开全部；受控 `expandedRowKeys` 时无效 |
| `expandedRowKeys` | `Key[]` | `undefined` | 受控展开行，配合 `v-model:expanded-row-keys`；用全部 id 实现展开全部 / 收起全部 |

> 隐藏列设置只影响普通列，不会隐藏操作列。所有列都隐藏时表格为空属于预期行为，可通过列设置「恢复默认」恢复。

### Events

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `update:selectedRowKeys` | `keys` | 勾选变化 |
| `selectionChange` | `keys, rows` | 勾选变化（含当前页选中行对象） |
| `pageChange` | `page, pageSize` | 分页器页码 / 每页条数变化；交给 `useTable.handlePageChange` |
| `refresh` | — | 点击内置刷新按钮 |
| `sortChange` | `{ field?, order? }` | 点击列排序；交给 `useTable.handleSortChange` |
| `action` | `{ key, record }` | 内置操作按钮被点击（即使已在 `actions[].onClick` 处理） |
| `update:expandedRowKeys` | `keys` | 树形行展开变化 |

### Slots

| 插槽 | 作用域 | 说明 |
| --- | --- | --- |
| `toolbar` | — | 工具栏左侧（新增、批量删除、导出等） |
| `toolbar-right` | — | 工具栏右侧，位于内置刷新 / 列设置之前 |
| `cell-{slot}` | `{ record, text, index, column }` | 列配置 `slot` 对应的自定义单元格；插槽名即 `cell-${slot}` |
| `action` | `{ record, index, column }` | 完全自定义操作栏；启用后替代内置 `actions` 渲染 |

### ProTableColumn

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `title` | `string` | 列标题 |
| `dataIndex` | `string \| string[]` | 数据字段；也作为默认 key 与排序 field |
| `key` | `string` | 列 key；未填时取 `dataIndex` |
| `width` | `number \| string` | 列宽；推荐数字，用于计算横向滚动宽度 |
| `fixed` | `'left' \| 'right' \| boolean` | 固定列 |
| `align` | `'left' \| 'center' \| 'right'` | 对齐方式 |
| `ellipsis` | `boolean \| { showTitle?: boolean }` | 内容省略 |
| `sorter` | `boolean \| (a, b) => number` | `true` 表示服务端排序，触发 `sortChange` |
| `defaultSortOrder` | `'ascend' \| 'descend'` | 默认排序态 |
| `slot` | `string` | 自定义单元格插槽名（页面中使用 `#cell-${slot}`） |
| `className` | `string` | 列 class |

其余 Ant Design Vue 列属性会通过展开透传（如 `customCell` 等）。

### ProTableAction

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `key` | `string` | 唯一标识；同时用于 loading 状态 |
| `label` | `string \| (record) => string` | 按钮文案 |
| `danger` | `boolean` | 危险操作红色样式 |
| `disabled` | `boolean \| (record) => boolean` | 禁用状态 |
| `permission` | `string \| string[]` | 权限要求；数组满足任一即可；不满足时按钮不渲染 |
| `confirm` | `string \| (record) => string` | 提供时使用 `a-popconfirm` 气泡确认，文案即确认标题 |
| `onClick` | `(record, index) => void \| Promise<void>` | 点击处理；返回 Promise 时按钮显示 loading，结束后恢复；异常会被捕获并打印到控制台（HTTP 错误已全局提示） |

内置操作列在没有任何可见操作时显示 `—`。

### TablePagination

源码：`src/components/ProTable/TablePagination.vue`。由 `ProTable` 在表格底部渲染，一般无需单独使用。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `current` | `number` | 必填 | 当前页 |
| `pageSize` | `number` | 必填 | 每页条数 |
| `total` | `number` | 必填 | 总条数 |
| `pageSizeOptions` | `string[]` | `['10','20','50','100']` | 每页条数选项 |
| `showQuickJumper` | `boolean` | `true` | 显示快速跳转 |
| `selectedCount` | `number` | `0` | 已选数量，> 0 时在左侧显示 |

事件：`change(page, pageSize)`。

分页在 `total = 0` 时只展示左侧总条数，不展示页码器。

## useTable

源码：`src/composables/useTable.ts`。

### Options

| 选项 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `fetcher` | `(params) => Promise<{ list, total }>` | 必填 | 请求函数；`params` 包含查询条件、`pageNum`、`pageSize` 以及可选 `sortField` / `sortOrder` |
| `defaultQuery` | `Record<string, any>` | `{}` | 初始查询条件与重置目标（深拷贝） |
| `defaultPageSize` | `number` | `10` | 初始每页条数 |
| `immediate` | `boolean` | `true` | 是否在 `onMounted` 自动请求 |
| `transform` | `(query) => object` | — | 请求前转换查询参数（如拆分 `dateRange`） |

### 返回值

| 名称 | 类型 | 说明 |
| --- | --- | --- |
| `query` | `Ref<Record<string, any>>` | 当前查询条件（传给 SearchForm 的 `:model-value`） |
| `list` | `Ref<T[]>` | 当前页数据 |
| `loading` | `Ref<boolean>` | 请求状态 |
| `pagination` | `reactive<{ current, pageSize, total }>` | 传给 ProTable 的 `:pagination` |
| `sort` | `reactive<{ field?, order? }>` | 当前排序状态 |
| `selectedRowKeys` | `Ref<Key[]>` | 当前勾选 key；配合 `v-model:selected-row-keys` |
| `fetchData(retry?)` | `async () => void` | 按当前条件 / 页 / 排序重新请求（带并发序号保护） |
| `refresh` | `async () => void` | 刷新当前页（绑定 `@refresh`） |
| `reload` | `async () => void` | 回到第 1 页并刷新 |
| `handleSearch(values)` | `async (values) => void` | 更新查询条件、回到第 1 页、清空勾选并请求（绑定 `@search`） |
| `handleReset(values?)` | `async (values?) => void` | 恢复默认查询条件并请求（绑定 `@reset`） |
| `handlePageChange(page, pageSize)` | `async` | 分页变化（绑定 `@page-change`） |
| `handleSortChange(payload)` | `async` | 排序变化（绑定 `@sort-change`） |
| `handleSelectionChange(keys)` | `void` | 勾选变化（绑定 `@selection-change`） |
| `clearSelection()` | `void` | 清空勾选 |

行为细节：

- 每次请求自增序号，过期响应会被丢弃。
- 删除最后一页全部数据后，如果 `total > 0` 且当前页为空，自动回退到有效页码并重试一次。
- 搜索 / 重置 / 排序变化会自动回到第 1 页并清空勾选；翻页保留跨页勾选（便于批量删除）。
- 请求错误不会在 `useTable` 内弹提示（交给 HTTP 拦截器），只恢复 loading。

## 权限

### `v-permission`

```vue
<a-button v-permission="'system:user:add'">新增</a-button>
<a-button v-permission="['system:user:edit', 'system:user:add']">编辑</a-button>
```

- 单字符串：要求拥有该权限；数组：满足任意一个即可。
- 无权限时通过 `display: none` 隐藏元素（保留 DOM 以便权限变化时恢复）。
- 超级管理员（权限包含 `*:*:*`）总是放行。
- 该指令在按钮、链接、任意原生元素上均可使用；不适合控制大块区域（请使用 `v-if="hasPermission(...)"`）。

### `usePermission()`

```ts
import { usePermission } from '@/composables/usePermission'
const { hasPermission } = usePermission()
if (hasPermission('business:order:export')) { /* ... */ }
```

### 其他

`useAuthStore()` 还提供 `hasPermission`、`hasRole`、`isSuperAdmin`、`roles`、`permissions` 与当前 `user`。

## 界面设置

设置类型定义：`src/config/theme.ts` 的 `AppSettings`；状态：`src/stores/app.ts`。

```ts
interface AppSettings {
  primaryColor: string      // 品牌主色，hex
  menuTheme: 'dark' | 'light'
  showTabs: boolean
  tabsStyle: 'card' | 'line'
  persistTabs: boolean
  fontSize: number          // 12-16
  fontFamily: 'system' | 'pingfang' | 'sourceHan' | 'mono'
  componentSize: 'small' | 'middle' | 'large'
  borderRadius: number      // 2-14
  showBreadcrumb: boolean
}
```

在组件内读取 / 修改：

```ts
import { useAppStore } from '@/stores/app'
const appStore = useAppStore()
appStore.settings.primaryColor
appStore.updateSettings({ menuTheme: 'light' }) // 自动持久化
appStore.resetSettings()
```

`App.vue` 会基于设置生成 `ConfigProvider` 的 `theme.token` / `components`，并在 `<html>` 上设置：

```css
--color-primary
--primary-rgb
--app-font-size
--app-font-family
--app-radius
```

业务页面直接使用这些 CSS 变量即可跟随主题变化；不要写死主色。`html[data-menu-theme]`、`html[data-tabs-style]` 也同步设置，便于扩展选择器。

持久化 key：

| key | 内容 |
| --- | --- |
| `ant-admin:settings` | 界面设置 JSON |
| `ant-admin:sidebar-collapsed` | 侧栏折叠状态 |
| `ant-admin:tabs` | 已打开标签页（`persistTabs=true` 时） |
| `ant-admin:columns:<columnSettingKey>` | ProTable 隐藏列 |
| `ant-admin:remember-username` | 记住的登录账号 |
| `ant-admin:token` | 登录凭证（记住我 → localStorage；否则 sessionStorage） |
| `ant-admin:mock-db` | Mock 数据（仅演示） |

## HTTP / Mock

源码：`src/utils/http.ts`；Mock：`src/mock/index.ts`。

### 请求封装

```ts
import { http } from '@/utils/http'

http.get<T>(url, params?, config?)
http.post<T>(url, data?, config?)
http.put<T>(url, data?, config?)
http.delete<T>(url, data?, config?)
```

`config` 兼容 Axios 配置，并额外支持 `silent?: boolean`（为 true 时不弹全局错误提示）。返回类型是解包后的 `T`。

```ts
try {
  const result = await getOrderListApi(params)
} catch (error) {
  // 全局已经提示；只需恢复局部 loading 等状态
}
```

### Mock 机制

- `setupMockAdapter()` 在 `VITE_USE_MOCK=true` 时动态加载 `src/mock/index.ts`，将其作为 Axios Adapter；应用挂载前已 await 完成。
- 每次请求模拟 160–440ms 延迟，便于观察 loading。
- Mock 数据首次访问时由 `src/mock/db.ts` 生成并写入 `localStorage`；后续读写均持久化。
- 业务错误以 `{ code: 400/401/403/404/500, message }` 形式返回，由 HTTP 拦截器统一处理。
- 所有写接口都会根据当前登录用户校验权限；管理员为 `*:*:*`；`operator` / `viewer` 的只读与操作范围由角色 `menuIds` 决定。
- `resetMockDb()` 可重置数据；界面入口在头像菜单 →「重置演示数据」。

### 新增一个 Mock 接口

1. 在 `src/types/` 定义请求 / 响应类型。
2. 在 `src/api/xxx.ts` 添加函数。
3. 在 `src/mock/handlers.ts` 的 `mockRoutes` 数组中增加一条 `{ method, pattern, handler }`；需要权限时调用 `assertPermission(ctx, 'xxx:yyy:zzz')`；需要登录用户时使用 `requireUser(ctx)`；通过 `getDb()` / `saveDb(db)` 读写数据。
4. 注意路由顺序：固定路径（如 `/orders/batch`）放在动态参数路径（如 `/orders/:id`）之前。

### 对接真实后端清单

- `VITE_USE_MOCK=false`、`VITE_API_BASE_URL` 与 `VITE_PROXY_TARGET`；
- 响应信封 `{ code, message, data }`；
- 401 状态或 `code=401` 均会触发登录失效流程；
- 删除 / 批量删除接口的 body 传参约定：`DELETE /users/batch`、`DELETE /orders/batch`，body 为 `{ ids: number[] }`；
- 分页响应 `{ list, total }`，分页参数 `pageNum`、`pageSize`；
- 菜单树结构见 `src/types/menu.ts`，用户菜单接口 `/auth/menus` 只返回目录与页面节点；
- 角色 `menuIds` 为菜单 / 按钮节点 id 数组；`PUT /roles/:id/permissions` 提交该数组。
- 权限标识允许在「页面」与「按钮 / 隐藏详情页」之间复用（例如 `business:order:add` 同时用于创建订单入口与新增按钮），同一节点类型内保持唯一。
