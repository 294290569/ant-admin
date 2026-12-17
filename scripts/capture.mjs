/**
 * 生成 README 使用的界面截图：
 *   yarn build && yarn screenshots
 * 输出目录：docs/screenshots/
 */
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { launchBrowser, ROOT, startPreview } from './helpers.mjs'

const OUT_DIR = join(ROOT, 'docs/screenshots')

async function main() {
  await mkdir(OUT_DIR, { recursive: true })
  const preview = await startPreview(4318)
  const browser = await launchBrowser()
  const base = preview.url

  try {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1,
      locale: 'zh-CN',
      timezoneId: 'Asia/Shanghai',
    })
    const page = await context.newPage()
    page.setDefaultTimeout(20000)
    const errors = []
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(`[console] ${message.text()}`)
    })
    page.on('pageerror', (error) => errors.push(`[pageerror] ${error.message}`))

    const pause = (ms) => page.waitForTimeout(ms)
    const shot = async (name) => {
      await pause(450)
      await page.screenshot({ path: join(OUT_DIR, name), fullPage: false })
      console.log(`captured ${name}`)
    }
    const openMenu = async (group, item) => {
      const target = page.locator('.sidebar .ant-menu-item').filter({ hasText: item }).first()
      if (!(await target.isVisible().catch(() => false))) {
        await page.locator('.sidebar .ant-menu-submenu-title').filter({ hasText: group }).first().click()
        await pause(400)
      }
      await target.click()
      await pause(1000)
    }
    const waitList = async () => {
      await page.waitForFunction(() => {
        const rows = document.querySelectorAll('.pro-table .ant-table-tbody tr.ant-table-row')
        return rows.length > 0 && !document.querySelector('.pro-table .ant-spin-spinning')
      }, null, { timeout: 15000 })
      await pause(450)
    }

    // 1. 登录页
    await page.goto(`${base}/login`, { waitUntil: 'networkidle' })
    await pause(1700)
    await shot('login.png')

    // 2. 管理员登录 -> 控制台
    await page.locator('.demo-account[data-demo="admin"]').click()
    await page.locator('.login-submit').click()
    await page.waitForURL('**/dashboard', { timeout: 15000 })
    await page.waitForFunction(() => {
      const el = document.querySelector('.dashboard')
      return el && el.getAttribute('aria-busy') !== 'true'
    }, null, { timeout: 15000 })
    await pause(1800)
    await shot('dashboard.png')

    // 3. 用户管理
    await openMenu('系统管理', '用户管理')
    await waitList()
    await shot('user-list.png')

    // 4. 用户详情
    await page.locator('.pro-table .ant-table-tbody tr.ant-table-row').first().locator('button').filter({ hasText: '查看' }).click()
    await page.waitForURL(/\/system\/user\/\d+$/)
    await pause(1100)
    await shot('user-detail.png')
    await page.locator('button').filter({ hasText: '返回用户列表' }).click()
    await page.waitForURL('**/system/user')
    await waitList()

    // 5. 角色管理 + 权限抽屉
    await openMenu('系统管理', '角色管理')
    await waitList()
    await shot('role-list.png')
    const viewerRow = page.locator('.pro-table .ant-table-tbody tr.ant-table-row').filter({ hasText: '数据观察员' }).first()
    await viewerRow.locator('button').filter({ hasText: '分配权限' }).click()
    await pause(1000)
    await page.locator('.ant-drawer-content:visible').last().waitFor()
    await shot('role-permission.png')
    await page.locator('.ant-drawer-content:visible').last().locator('.ant-drawer-close').click()
    await pause(500)

    // 6. 菜单管理
    await openMenu('系统管理', '菜单管理')
    await waitList()
    await shot('menu-list.png')

    // 7. 订单管理 / 详情 / 创建表单
    await openMenu('业务中心', '订单管理')
    await waitList()
    await shot('order-list.png')
    await page
      .locator('.pro-table .ant-table-tbody tr.ant-table-row')
      .first()
      .locator('button')
      .filter({ hasText: '查看' })
      .click()
    await page.waitForURL(/\/business\/order\/\d+$/)
    await pause(1200)
    await shot('order-detail.png')
    await page.locator('button').filter({ hasText: '返回订单列表' }).click()
    await page.waitForURL('**/business/order')
    await waitList()
    await openMenu('业务中心', '创建订单')
    await pause(900)
    await shot('order-form.png')

    // 8. 界面设置（回到工作台打开抽屉）
    await page.locator('.tab-item').filter({ hasText: '工作台' }).first().click()
    await page.waitForURL('**/dashboard')
    await pause(1600)
    await page.locator('button[aria-label="界面设置"]').click()
    await pause(800)
    await page.locator('.ant-drawer-content:visible').last().waitFor()
    await shot('settings.png')
    await page.locator('.ant-drawer-content:visible').last().locator('.ant-drawer-close').click()
    await pause(400)

    // 9. 404
    await page.goto(`${base}/404`)
    await pause(1100)
    await shot('404.png')

    if (errors.length) {
      console.warn('页面错误：\n' + errors.join('\n'))
    }
    await context.close()

    // 10. 移动端登录 + 控制台
    const mobileContext = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      locale: 'zh-CN',
      timezoneId: 'Asia/Shanghai',
    })
    const mobilePage = await mobileContext.newPage()
    await mobilePage.goto(`${base}/login`, { waitUntil: 'networkidle' })
    await mobilePage.waitForTimeout(1400)
    await mobilePage.screenshot({ path: join(OUT_DIR, 'mobile-login.png') })
    console.log('captured mobile-login.png')
    await mobilePage.locator('.demo-account[data-demo="admin"]').click()
    await mobilePage.locator('.login-submit').click()
    await mobilePage.waitForURL('**/dashboard', { timeout: 15000 })
    await mobilePage.waitForTimeout(2600)
    await mobilePage.screenshot({ path: join(OUT_DIR, 'mobile-dashboard.png') })
    console.log('captured mobile-dashboard.png')
    await mobileContext.close()
  } finally {
    await browser.close().catch(() => {})
    await preview.stop().catch(() => {})
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
