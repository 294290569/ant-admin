import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { launchBrowser, ROOT, startPreview } from './helpers.mjs'

const passed = []
let browser
let preview

async function step(name, fn) {
  process.stdout.write(`\n▸ ${name} ... `)
  try {
    await fn()
    passed.push(name)
    console.log('PASS')
  } catch (error) {
    console.log('FAIL')
    throw error
  }
}

function attachErrorCollector(page, errors) {
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`[console] ${message.text()}`)
  })
  page.on('pageerror', (error) => errors.push(`[pageerror] ${error.message}`))
}

async function main() {
  await mkdir(join(ROOT, 'tests/artifacts'), { recursive: true })
  preview = await startPreview()
  browser = await launchBrowser()

  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    locale: 'zh-CN',
    timezoneId: 'Asia/Shanghai',
    acceptDownloads: true,
  })
  const page = await context.newPage()
  const errors = []
  attachErrorCollector(page, errors)
  page.setDefaultTimeout(20000)

  const base = preview.url

  async function pause(ms) {
    await page.waitForTimeout(ms)
  }

  async function loginAs(username) {
    await page.goto(`${base}/login`, { waitUntil: 'networkidle' })
    await page.locator(`.demo-account[data-demo="${username}"]`).click()
    await page.locator('.login-submit').click()
    await page.waitForURL('**/dashboard', { timeout: 15000 })
    await page.locator('h1').filter({ hasText: '林知远' }).waitFor({ timeout: 15000 }).catch(() => {})
    await page.waitForFunction(() => {
      const el = document.querySelector('.dashboard')
      return el && el.getAttribute('aria-busy') !== 'true'
    }, null, { timeout: 15000 }).catch(() => {})
    await pause(700)
  }

  async function logout() {
    await page.locator('button[aria-label="用户菜单"]').click()
    await pause(400)
    await page
      .locator('.user-dropdown-panel .ant-dropdown-menu-item')
      .filter({ hasText: '退出登录' })
      .click()
    await pause(500)
    await page.locator('.ant-modal-confirm-btns .ant-btn-primary').click()
    await page.waitForURL('**/login', { timeout: 10000 })
    await pause(500)
  }

  async function openMenu(group, item) {
    const menuItem = page.locator('.sidebar .ant-menu-item').filter({ hasText: item }).first()
    if (!(await menuItem.isVisible().catch(() => false))) {
      await page
        .locator('.sidebar .ant-menu-submenu-title')
        .filter({ hasText: group })
        .first()
        .click()
      await pause(450)
    }
    await menuItem.click()
    await pause(1100)
  }

  async function waitList() {
    await page.waitForFunction(() => {
      const rows = document.querySelectorAll('.pro-table .ant-table-tbody tr.ant-table-row')
      const loading = document.querySelector('.pro-table .ant-spin-spinning')
      return rows.length > 0 && !loading
    }, null, { timeout: 15000 })
    await pause(250)
  }

  try {
    await step('登录页：渲染、演示账号、校验式快捷填充、管理员登录', async () => {
      await page.goto(`${base}/login`, { waitUntil: 'networkidle' })
      assert.match(await page.title(), /登录/)
      assert.equal(await page.locator('.demo-account').count(), 3)
      assert.match(await page.locator('.auth-title').innerText(), /欢迎回来/)

      await page.locator('.demo-account[data-demo="admin"]').click()
      assert.equal(await page.locator('#login-username').inputValue(), 'admin')
      assert.equal(await page.locator('#login-password').inputValue(), 'admin123')
      await page.locator('.login-submit').click()
      await page.waitForURL('**/dashboard', { timeout: 15000 })
      await page.locator('h1').filter({ hasText: '林知远' }).waitFor({ timeout: 15000 })
      await page.waitForFunction(() => {
        const el = document.querySelector('.dashboard')
        return el && el.getAttribute('aria-busy') !== 'true'
      }, null, { timeout: 15000 })

      const sidebarText = await page.locator('.sidebar').innerText()
      for (const text of ['工作台', '系统管理', '业务中心']) {
        assert.ok(sidebarText.includes(text), `侧边栏缺少 ${text}`)
      }
      assert.equal(await page.locator('.tab-item').count(), 1, '登录后应只有工作台标签')
      assert.match(await page.locator('.tab-item.is-active').innerText(), /工作台/)
    })

    await step('控制台：KPI、图表、最近订单、待办与 30 天切换', async () => {
      const content = await page.locator('.layout-content').innerText()
      for (const text of ['销售额', '有效订单', '成交客户', '平均客单价', '收入与订单趋势', '渠道成交占比', '热销商品', '最近订单', '待办事项', '快捷入口']) {
        assert.ok(content.includes(text), `控制台缺少模块：${text}`)
      }
      assert.ok((await page.locator('.layout-content canvas').count()) >= 2, '应渲染至少 2 个 ECharts 图表')

      const before = (await page.locator('.layout-content').innerText()).match(/统计周期：\s*([\d-]+)\s*至\s*([\d-]+)/)
      assert.ok(before, '应展示统计周期')
      await page.locator('.hero__range .ant-segmented-item').filter({ hasText: '近 30 天' }).click()
      await pause(1300)
      assert.match(
        await page.locator('.hero__range .ant-segmented-item-selected').innerText(),
        /近 30 天/,
      )
      const after = (await page.locator('.layout-content').innerText()).match(/统计周期：\s*([\d-]+)\s*至\s*([\d-]+)/)
      assert.ok(after && after[1] !== before[1], '切换 30 天后统计周期起始日应变化')

      await page.locator('button').filter({ hasText: '刷新数据' }).click()
      await pause(900)
      assert.equal(
        await page.locator('.dashboard__notice').count(),
        0,
        '刷新后不应出现错误提示条',
      )
    })

    await step('用户管理：折叠查询、关键词过滤、重置、分页与详情页', async () => {
      await openMenu('系统管理', '用户管理')
      await page.waitForURL('**/system/user')
      await waitList()
      assert.equal(await page.locator('h1').filter({ hasText: '用户管理' }).count(), 1)
      assert.equal(await page.locator('.search-form__label').count(), 3, '默认折叠应显示 3 个查询字段')

      await page.locator('.search-form__toggle').click()
      await pause(400)
      assert.ok((await page.locator('.search-form__label').allInnerTexts()).includes('创建时间'))
      await page.locator('#search-field-keyword').fill('叶清欢')
      await page.locator('.search-form__actions button').filter({ hasText: '查询' }).click()
      await pause(1100)
      await waitList()
      const rows = page.locator('.pro-table .ant-table-tbody tr.ant-table-row')
      assert.equal(await rows.count(), 1, '关键词过滤后应只剩 1 条')
      assert.match(await rows.first().innerText(), /叶清欢/)

      await page.locator('.search-form__actions button').filter({ hasText: '重置' }).click()
      await pause(1100)
      await waitList()
      assert.equal(await page.locator('.search-form__label').count(), 3, '重置后应恢复折叠')
      assert.equal(await rows.count(), 10, '重置后第一页应为 10 条')

      const firstRowText = await rows.first().innerText()
      await page.locator('.ant-pagination-item-2').click()
      await pause(1000)
      await waitList()
      assert.notEqual(await rows.first().innerText(), firstRowText, '翻页后首行应变化')
      await page.locator('.ant-pagination-item-1').click()
      await pause(900)
      await waitList()

      await rows.first().locator('button').filter({ hasText: '查看' }).click()
      await page.waitForURL(/\/system\/user\/\d+$/, { timeout: 10000 })
      await pause(900)
      assert.equal(await page.locator('h1').filter({ hasText: '用户详情' }).count(), 1)
      const detailText = await page.locator('.layout-content').innerText()
      for (const text of ['基本资料', '账号信息', '登录与操作动态']) {
        assert.ok(detailText.includes(text), `用户详情缺少：${text}`)
      }
      await page.locator('button').filter({ hasText: '返回用户列表' }).click()
      await page.waitForURL('**/system/user')
      await waitList()

      await page.locator('.pro-table__toolbar button').filter({ hasText: '新增用户' }).click()
      await pause(650)
      const modal = page.locator('.ant-modal-content:visible').last()
      await modal.locator('.ant-modal-footer .ant-btn-primary').click()
      await pause(650)
      assert.ok(
        (await modal.locator('.ant-form-item-explain-error').allInnerTexts()).includes('请输入登录账号'),
        '空表单提交应出现登录账号校验提示',
      )
      await modal.locator('.ant-modal-footer button').filter({ hasText: /取\s*消/ }).click()
      await pause(500)
      assert.equal(await page.locator('.ant-modal-content:visible').count(), 0)
    })

    await step('角色管理：列表、权限树抽屉与关闭', async () => {
      await openMenu('系统管理', '角色管理')
      await page.waitForURL('**/system/role')
      await waitList()
      const roleRows = page.locator('.pro-table .ant-table-tbody tr.ant-table-row')
      assert.equal(await roleRows.count(), 8, '应展示 8 个内置角色')
      const viewerRow = roleRows.filter({ hasText: '数据观察员' }).first()
      await viewerRow.locator('button').filter({ hasText: '分配权限' }).click()
      await pause(900)
      const drawer = page.locator('.ant-drawer-content:visible').last()
      await drawer.waitFor({ timeout: 5000 })
      const drawerText = await drawer.innerText()
      assert.ok(drawerText.includes('分配权限') && drawerText.includes('数据观察员'))
      assert.equal(await drawer.locator('.ant-tree-checkbox').count(), 28, '权限树应有 28 个节点')
      await drawer.locator('.ant-drawer-close').click()
      await pause(500)
      assert.equal(await page.locator('.ant-drawer-content:visible').count(), 0)
    })

    await step('菜单管理：树表、全部展开/收起与新增弹窗', async () => {
      await openMenu('系统管理', '菜单管理')
      await page.waitForURL('**/system/menu')
      await waitList()
      const content = await page.locator('.layout-content').innerText()
      assert.ok(content.includes('28 个节点'), '菜单概览应显示 28 个节点')
      const rows = page.locator('.pro-table .ant-table-tbody tr.ant-table-row')
      const expandedCount = await rows.count()
      assert.ok(expandedCount >= 20, '默认应展开树表')
      await page.locator('.pro-table__toolbar button').filter({ hasText: '全部收起' }).click()
      await pause(500)
      const collapsedCount = await rows.count()
      assert.ok(collapsedCount < expandedCount, '全部收起后可见行应减少')
      await page.locator('.pro-table__toolbar button').filter({ hasText: '全部展开' }).click()
      await pause(500)
      assert.ok((await rows.count()) >= expandedCount, '全部展开后应恢复树表')

      await page.locator('.pro-table__toolbar button').filter({ hasText: '新增菜单' }).click()
      await pause(700)
      const modal = page.locator('.ant-modal-content:visible').last()
      assert.equal(await modal.locator('.ant-modal-title').innerText(), '新增菜单')
      assert.ok((await modal.innerText()).includes('页面组件'))
      await modal.locator('.ant-modal-footer button').filter({ hasText: /取\s*消/ }).click()
      await pause(500)
      assert.equal(await page.locator('.ant-modal-content:visible').count(), 0)
    })

    await step('订单管理：无横向滚动、查询、排序、新增弹窗、详情与表单页', async () => {
      await openMenu('业务中心', '订单管理')
      await page.waitForURL('**/business/order')
      await waitList()
      const tableMetrics = await page.evaluate(() => {
        const el = document.querySelector('.pro-table .ant-table-content')
        return el ? { scrollWidth: el.scrollWidth, clientWidth: el.clientWidth } : null
      })
      assert.ok(tableMetrics && tableMetrics.scrollWidth <= tableMetrics.clientWidth + 1, '1440 视口下订单表不应横向滚动')
      const headers = await page.locator('.pro-table .ant-table-thead th').allInnerTexts()
      for (const title of ['订单状态', '创建时间', '操作', '订单金额']) {
        assert.ok(headers.some((text) => text.includes(title)), `订单表头缺少：${title}`)
      }

      await page.locator('.search-form__toggle').click()
      await pause(400)
      assert.ok((await page.locator('.search-form__label').allInnerTexts()).includes('创建时间'))
      const targetOrderNo = (await page.locator('.order-no__link').first().innerText()).trim()
      assert.match(targetOrderNo, /^AD\d+/)
      await page.locator('#search-field-keyword').fill(targetOrderNo)
      await page.locator('.search-form__actions button').filter({ hasText: '查询' }).click()
      await pause(1100)
      await waitList()
      assert.equal(await page.locator('.pro-table .ant-table-tbody tr.ant-table-row').count(), 1)
      assert.ok((await page.locator('.pro-table .ant-table-tbody').innerText()).includes(targetOrderNo))
      await page.locator('.search-form__actions button').filter({ hasText: '重置' }).click()
      await pause(1100)
      await waitList()
      assert.equal(await page.locator('.pro-table .ant-table-tbody tr.ant-table-row').count(), 10)

      const amountHeader = page.locator('.pro-table .ant-table-thead th').filter({ hasText: '订单金额' }).first()
      await amountHeader.locator('.ant-table-column-sorters').click()
      await pause(1000)
      assert.equal(await amountHeader.getAttribute('aria-sort'), 'ascending')
      await amountHeader.locator('.ant-table-column-sorters').click()
      await pause(1000)
      assert.equal(await amountHeader.getAttribute('aria-sort'), 'descending')

      await page.locator('.pro-table__toolbar button').filter({ hasText: '新增订单' }).click()
      await pause(700)
      const modal = page.locator('.ant-modal-content:visible').last()
      assert.equal(await modal.locator('.ant-modal-title').innerText(), '新增订单')
      await modal.locator('.ant-modal-footer .ant-btn-primary').click()
      await pause(650)
      assert.ok((await modal.locator('.ant-form-item-explain-error').allInnerTexts()).includes('请输入客户姓名'))
      await modal.locator('.ant-modal-footer button').filter({ hasText: /取\s*消/ }).click()
      await pause(500)

      await page
        .locator('.pro-table .ant-table-tbody tr.ant-table-row')
        .first()
        .locator('button')
        .filter({ hasText: '查看' })
        .click()
      await page.waitForURL(/\/business\/order\/\d+$/, { timeout: 10000 })
      await pause(900)
      assert.equal(await page.locator('h1').filter({ hasText: '订单详情' }).count(), 1)
      const detail = await page.locator('.layout-content').innerText()
      for (const text of ['订单信息', '客户信息', '商品明细', '金额汇总']) {
        assert.ok(detail.includes(text), `订单详情缺少：${text}`)
      }
      await page.locator('button').filter({ hasText: '返回订单列表' }).click()
      await page.waitForURL('**/business/order')
      await waitList()

      await openMenu('业务中心', '创建订单')
      await page.waitForURL('**/business/form')
      await pause(700)
      assert.equal(await page.locator('h1').filter({ hasText: '创建订单' }).count(), 1)
      const formText = await page.locator('.layout-content').innerText()
      for (const text of ['客户信息', '商品信息', '金额摘要', '提交订单']) {
        assert.ok(formText.includes(text), `创建订单页缺少：${text}`)
      }
      await page.locator('button').filter({ hasText: '提交订单' }).click()
      await pause(650)
      assert.ok(
        (await page.locator('.ant-form-item-explain-error').allInnerTexts()).includes('请输入客户姓名'),
        '创建订单空提交应显示校验提示',
      )
    })

    await step('界面设置：主题色、浅色菜单、按钮尺寸、线条标签、持久化与恢复默认', async () => {
      await page.locator('button[aria-label="界面设置"]').click()
      await pause(650)
      const drawer = page.locator('.ant-drawer-content:visible').last()
      await drawer.waitFor({ timeout: 5000 })

      await page.locator('button[aria-label="主题色 极光青"]').click()
      await page.locator('button').filter({ hasText: '浅色导航' }).click()
      const sizeRow = drawer.locator('.setting-row').filter({ hasText: '按钮与控件尺寸' }).first()
      await sizeRow.locator('.switcher button').filter({ hasText: '紧凑' }).click()
      await drawer.locator('.switcher button').filter({ hasText: '线条' }).click()
      await pause(600)

      const themeState = await page.evaluate(() => ({
        primary: getComputedStyle(document.documentElement).getPropertyValue('--color-primary').trim(),
        menuTheme: document.documentElement.dataset.menuTheme,
        componentSize: document.documentElement.dataset.componentSize,
        tabsStyle: document.documentElement.dataset.tabsStyle,
        sidebarLight: document.querySelector('.sidebar')?.classList.contains('is-light'),
        tabsLine: Boolean(document.querySelector('.tabs-bar.is-line')),
      }))
      assert.equal(themeState.primary.toLowerCase(), '#0ea5a4')
      assert.equal(themeState.menuTheme, 'light')
      assert.equal(themeState.componentSize, 'small')
      assert.equal(themeState.tabsStyle, 'line')
      assert.equal(themeState.sidebarLight, true)
      assert.equal(themeState.tabsLine, true)

      await drawer.locator('.ant-drawer-close').click()
      await pause(450)
      await page.reload({ waitUntil: 'networkidle' })
      await pause(1100)
      const persisted = await page.evaluate(() => ({
        primary: getComputedStyle(document.documentElement).getPropertyValue('--color-primary').trim(),
        menuTheme: document.documentElement.dataset.menuTheme,
        componentSize: document.documentElement.dataset.componentSize,
      }))
      assert.equal(persisted.primary.toLowerCase(), '#0ea5a4')
      assert.equal(persisted.menuTheme, 'light')
      assert.equal(persisted.componentSize, 'small')

      await page.locator('button[aria-label="界面设置"]').click()
      await pause(600)
      await page.locator('.ant-drawer-content:visible').last().locator('button').filter({ hasText: '恢复默认设置' }).click()
      await pause(700)
      assert.equal(
        (await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--color-primary').trim())).toLowerCase(),
        '#1677ff',
      )
      assert.equal(await page.evaluate(() => document.documentElement.dataset.menuTheme), 'dark')
      await page.locator('.ant-drawer-content:visible').last().locator('.ant-drawer-close').click()
      await pause(450)
    })

    await step('多标签页：关闭当前、刷新、关闭其他与切换', async () => {
      const tabBefore = await page.locator('.tab-item').count()
      assert.ok(tabBefore >= 3, '此时应有多个已打开标签')
      const activeTitle = (await page.locator('.tab-item.is-active').innerText()).trim()
      await page.locator('.tab-item.is-active .tab-item__close').click()
      await pause(600)
      assert.ok((await page.locator('.tab-item').count()) < tabBefore, '关闭标签后数量应减少')
      assert.ok(
        !(await page.locator('.tab-item.is-active').innerText()).includes(activeTitle),
        '关闭当前标签后应切到相邻标签',
      )

      const beforeReload = await page.locator('h1').first().innerText()
      await page.locator('.tabs-bar__more').click()
      await pause(350)
      await page.locator('.ant-dropdown-menu-item').filter({ hasText: '刷新页面' }).click()
      await pause(1000)
      assert.equal(await page.locator('h1').first().innerText(), beforeReload, '刷新当前页后应保留当前页面')

      await page.locator('.tabs-bar__more').click()
      await pause(350)
      await page.locator('.ant-dropdown-menu-item').filter({ hasText: '关闭其他' }).click()
      await pause(600)
      assert.ok((await page.locator('.tab-item').count()) <= 2, '关闭其他后只保留固定标签与当前标签')

      await page.locator('.tab-item').filter({ hasText: '工作台' }).first().click()
      await page.waitForURL('**/dashboard')
      await pause(900)
      assert.match(await page.locator('h1').first().innerText(), /林知远/)
    })

    await step('退出登录与只读访客：菜单隐藏、按钮权限、订单查看与 404', async () => {
      await logout()
      assert.match(page.url(), /\/login$/)
      await loginAs('viewer')
      const sidebarItems = await page.locator('.sidebar .ant-menu-item').allInnerTexts()
      assert.deepEqual(sidebarItems.map((text) => text.trim()), ['工作台', '订单管理'])
      assert.equal(await page.locator('.sidebar .ant-menu-submenu-title').filter({ hasText: '系统管理' }).count(), 0)

      await openMenu('业务中心', '订单管理')
      await waitList()
      const viewerToolbar = await page.locator('.pro-table__toolbar button').allInnerTexts()
      assert.ok(!viewerToolbar.some((text) => /新增订单|批量删除|导出 CSV/.test(text)), '只读访客不应看到写操作按钮')
      assert.equal(await page.locator('.pro-table__toolbar .ant-btn-primary').count(), 0, '只读访客不应看到主操作按钮')
      const row = page.locator('.pro-table .ant-table-tbody tr.ant-table-row').first()
      assert.ok((await row.locator('button').allInnerTexts()).some((text) => text.includes('查看')))
      assert.ok(!(await row.locator('button').allInnerTexts()).some((text) => /编辑|删除/.test(text)))

      await page.goto(`${base}/system/user`)
      await page.locator('.not-found').waitFor({ timeout: 8000 })
      const notFound = await page.locator('.not-found').innerText()
      assert.ok(notFound.includes('这片页面暂时走丢了'))
      assert.ok(notFound.includes('没有访问权限'))
      await page.locator('button').filter({ hasText: '返回工作台' }).click()
      await page.waitForURL('**/dashboard')
      await pause(800)

      await logout()
    })

    await step('运营管理员：订单按钮权限与系统管理隔离', async () => {
      await loginAs('operator')
      const sidebarItems = await page.locator('.sidebar .ant-menu-item').allInnerTexts()
      assert.ok(sidebarItems.some((text) => text.includes('订单管理')))
      assert.ok(sidebarItems.some((text) => text.includes('创建订单')))
      assert.ok(!sidebarItems.some((text) => text.includes('用户管理') || text.includes('角色管理') || text.includes('菜单管理')))

      await openMenu('业务中心', '订单管理')
      await waitList()
      const toolbarTexts = await page.locator('.pro-table__toolbar button').allInnerTexts()
      assert.ok(toolbarTexts.some((text) => text.includes('新增订单')))
      assert.ok(toolbarTexts.some((text) => text.includes('批量删除')))
      assert.ok(toolbarTexts.some((text) => text.includes('导出 CSV')))
      const row = page.locator('.pro-table .ant-table-tbody tr.ant-table-row').first()
      const actionTexts = await row.locator('button').allInnerTexts()
      for (const text of ['查看', '编辑', '删除']) {
        assert.ok(actionTexts.some((action) => action.includes(text)), `运营管理员行操作缺少：${text}`)
      }
      await logout()
    })

    await step('移动端 390×844：登录、无横向溢出、抽屉导航', async () => {
      const mobileContext = await browser.newContext({
        viewport: { width: 390, height: 844 },
        locale: 'zh-CN',
        timezoneId: 'Asia/Shanghai',
      })
      const mobilePage = await mobileContext.newPage()
      const mobileErrors = []
      attachErrorCollector(mobilePage, mobileErrors)
      await mobilePage.goto(`${base}/login`, { waitUntil: 'networkidle' })
      assert.match(await mobilePage.locator('.auth-title').innerText(), /欢迎回来/)
      assert.ok(
        await mobilePage.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
        '移动端登录页不应横向溢出',
      )
      await mobilePage.locator('.demo-account[data-demo="admin"]').click()
      await mobilePage.locator('.login-submit').click()
      await mobilePage.waitForURL('**/dashboard', { timeout: 15000 })
      await pause(1700)
      assert.ok(await mobilePage.locator('h1').filter({ hasText: '林知远' }).count())
      assert.ok(
        await mobilePage.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
        '移动端控制台不应横向溢出',
      )
      await mobilePage.locator('.header-bar__toggle').click()
      await pause(600)
      assert.ok(await mobilePage.locator('.layout.is-mobile-open').count(), '移动端点击菜单应打开侧栏')
      assert.ok(await mobilePage.locator('.layout__overlay').isVisible())
      await mobilePage.locator('.layout__overlay').click({ position: { x: 360, y: 700 } })
      await pause(500)
      assert.equal(await mobilePage.locator('.layout.is-mobile-open').count(), 0)
      assert.deepEqual(mobileErrors, [], `移动端出现错误：\n${mobileErrors.join('\n')}`)
      await mobileContext.close()
    })

    assert.deepEqual(errors, [], `浏览器控制台出现错误：\n${errors.join('\n')}`)
    console.log(`\n✅ 全部通过：${passed.length} 项冒烟检查`)
    for (const name of passed) console.log(`   ✓ ${name}`)
  } catch (error) {
    console.error('\n冒烟测试失败：', error)
    if (errors.length) console.error('浏览器错误：\n' + errors.join('\n'))
    try {
      await page.screenshot({ path: join(ROOT, 'tests/artifacts/smoke-failure.png'), fullPage: true })
      console.error('失败截图已保存：tests/artifacts/smoke-failure.png')
    } catch {
      // ignore
    }
    process.exitCode = 1
  } finally {
    await context.close().catch(() => {})
    await browser?.close().catch(() => {})
    await preview?.stop().catch(() => {})
  }
}

void main()
