import { expect, test } from '@playwright/test'
import { caption } from './caption'

/**
 * Demo: the seller signs in on the web, sees the order the customer just placed (mobile/demo/dat-mon.yaml) and accepts it.
 * SELLER_EMAIL and SELLER_PASSWORD come from the environment, never from this file.
 */
test('Người bán xác nhận đơn mới', async ({ page }) => {
  const email = process.env.SELLER_EMAIL
  const password = process.env.SELLER_PASSWORD
  if (!email || !password) throw new Error('Đặt SELLER_EMAIL và SELLER_PASSWORD trước khi chạy demo.')

  await page.goto('./login')
  await caption(page, '1. Người bán đăng nhập trang quản lý quán')
  await page.getByPlaceholder('Email').fill(email)
  await page.getByPlaceholder('Mật khẩu').fill(password)
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
  await page.waitForURL((url) => !url.pathname.endsWith('/login'), { timeout: 20_000 })

  await page.goto('./orders')
  await caption(page, '2. Đơn khách vừa đặt hiện ngay ở mục Mới')
  await page.getByRole('tab', { name: /Mới/ }).click()
  const newest = page.getByRole('button', { name: /^Mở đơn #/ }).first()
  await expect(newest).toBeVisible({ timeout: 30_000 })
  const label = (await newest.getAttribute('aria-label')) ?? ''
  await newest.click()

  await caption(page, '3. Xem chi tiết rồi nhận đơn')
  await page.getByRole('button', { name: 'Nhận đơn' }).last().click()

  await page.keyboard.press('Escape')
  await page.getByRole('tab', { name: /Đang làm/ }).click()
  await expect(page.getByRole('button', { name: label })).toBeVisible({ timeout: 15_000 })
  await caption(page, '4. Đơn chuyển sang Đang làm, khách thấy "Quán đã nhận đơn" trên điện thoại', 3500)
})
