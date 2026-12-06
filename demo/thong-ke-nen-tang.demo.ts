import { expect, test, type Page } from '@playwright/test'
import { caption } from './caption'

/**
 * Demo: an administrator reads the platform statistics: orders, gross sales and commission over time,
 * the shops ranked by sales, and new users. ADMIN_EMAIL and ADMIN_PASSWORD come from the environment.
 * CONSOLE_URL is the console root, by default http://localhost:5173/console.
 */
const root = (process.env.CONSOLE_URL ?? 'http://localhost:5173/console').replace(/\/?$/, '/')
const at = (path: string) => new URL(path, root).href

test('Quản trị viên xem thống kê nền tảng', async ({ page }) => {
  const email = process.env.ADMIN_EMAIL
  const password = process.env.ADMIN_PASSWORD
  if (!email || !password) throw new Error('Đặt ADMIN_EMAIL và ADMIN_PASSWORD trước khi chạy demo.')

  await page.goto(at('login'))
  await caption(page, '1. Quản trị viên đăng nhập trang quản trị')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Mật khẩu').fill(password)
  await page.locator('button[type="submit"]').click()
  await page.waitForURL((url) => !url.pathname.endsWith('/login'), { timeout: 20_000 })

  await page.goto(at('statistics'))
  await expect(page.getByRole('heading', { name: 'Thống kê hệ thống' })).toBeVisible({ timeout: 20_000 })
  await caption(page, '2. Tổng quan: đơn đã giao, doanh thu gộp, hoa hồng và số quán hoạt động', 3000)

  await choose(page, '90 ngày qua')
  await caption(page, '3. Đổi khoảng thời gian, biểu đồ cập nhật theo', 3000)
  await page.mouse.wheel(0, 500)
  await page.waitForTimeout(1500)

  await choose(page, 'Theo cửa hàng')
  await caption(page, '4. Xếp hạng các quán theo doanh thu gộp và hoa hồng', 3000)

  await choose(page, 'Người dùng mới')
  await caption(page, '5. Số khách và người bán mới theo thời gian', 3500)
})

/** A tab or a segment of the range picker, whichever role the control has. */
async function choose(page: Page, name: string) {
  await page.mouse.wheel(0, -2000)
  const control = page.getByRole('tab', { name, exact: true }).or(page.getByRole('radio', { name, exact: true })).or(page.getByRole('button', { name, exact: true }))
  await control.first().click()
  await page.waitForTimeout(800)
}
