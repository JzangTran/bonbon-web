import { expect, test } from '@playwright/test'
import { caption } from './caption'

/**
 * Demo: the seller takes the order accepted in xac-nhan-don.demo.ts through the kitchen and sends it out.
 * ORDER picks the order number (for example ORDER=1024); without it the first order in "Đang làm" is used.
 * SELLER_EMAIL and SELLER_PASSWORD come from the environment, never from this file.
 */
test('Người bán chuẩn bị và giao đơn', async ({ page }) => {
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
  await page.getByRole('tab', { name: /Đang làm/ }).click()
  const row = process.env.ORDER
    ? page.getByRole('button', { name: `Mở đơn #${process.env.ORDER}` })
    : page.getByRole('button', { name: /^Mở đơn #/ }).first()
  await expect(row).toBeVisible({ timeout: 30_000 })
  await caption(page, '2. Mở đơn đã nhận ở mục Đang làm')
  await row.click()

  await caption(page, '3. Bắt tay vào làm món')
  await page.getByRole('button', { name: 'Bắt đầu chuẩn bị' }).last().click()
  await expect(page.getByRole('button', { name: 'Giao đi' }).last()).toBeVisible({ timeout: 15_000 })
  await caption(page, 'Khách thấy "Đang chuẩn bị" trên điện thoại', 2500)

  await caption(page, '4. Món xong, giao cho khách')
  await page.getByRole('button', { name: 'Giao đi' }).last().click()
  await expect(page.getByRole('button', { name: 'Đã giao xong' }).last()).toBeVisible({ timeout: 15_000 })
  await caption(page, '5. Đơn đang giao, chờ khách bấm "Đã nhận được món" trên điện thoại', 3500)
})
