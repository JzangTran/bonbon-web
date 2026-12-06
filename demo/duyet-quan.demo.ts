import { expect, test } from '@playwright/test'
import { caption } from './caption'

/**
 * Demo: an administrator signs in to the console, opens the oldest shop application waiting for review, looks through it and
 * approves it. ADMIN_EMAIL and ADMIN_PASSWORD come from the environment; SHOP (optional) picks one application by name.
 * CONSOLE_URL is the console root, by default http://localhost:5173/console.
 */
const root = (process.env.CONSOLE_URL ?? 'http://localhost:5173/console').replace(/\/?$/, '/')
const at = (path: string) => new URL(path, root).href

test('Quản trị viên duyệt quán', async ({ page }) => {
  const email = process.env.ADMIN_EMAIL
  const password = process.env.ADMIN_PASSWORD
  if (!email || !password) throw new Error('Đặt ADMIN_EMAIL và ADMIN_PASSWORD trước khi chạy demo.')

  await page.goto(at('login'))
  await caption(page, '1. Quản trị viên đăng nhập trang quản trị')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Mật khẩu').fill(password)
  await page.locator('button[type="submit"]').click()
  await page.waitForURL((url) => !url.pathname.endsWith('/login'), { timeout: 20_000 })

  await page.goto(at('shop-review'))
  await caption(page, '2. Danh sách hồ sơ mở quán đang chờ duyệt, hồ sơ gửi sớm nhất ở trên cùng')
  const shop = process.env.SHOP
  if (shop) {
    await page.getByLabel('Tìm cửa hàng').fill(shop)
    await page.waitForTimeout(800)
  }
  const open = page.getByRole('link', { name: 'Xem hồ sơ' }).first()
  await expect(open).toBeVisible({ timeout: 20_000 })
  await open.click()

  await caption(page, '3. Kiểm tra thông tin quán, giấy tờ và tài khoản nhận tiền', 2500)
  for (let i = 0; i < 4; i++) {
    await page.mouse.wheel(0, 500)
    await page.waitForTimeout(700)
  }

  await caption(page, '4. Thông tin hợp lệ, duyệt quán')
  await page.getByRole('button', { name: 'Duyệt cửa hàng' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Duyệt', exact: true }).click()

  await expect(page.getByText('Đã duyệt').first()).toBeVisible({ timeout: 15_000 })
  await caption(page, '5. Quán được duyệt, người bán nhận email và quán hiện với khách khi có món đang bán', 3500)
})
