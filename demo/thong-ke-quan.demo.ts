import { expect, test, type Page } from '@playwright/test'
import { caption } from './caption'

/**
 * Demo: the seller reads the shop's revenue, delivered orders, average order value and best-selling dishes.
 * SELLER_EMAIL and SELLER_PASSWORD come from the environment, never from this file.
 */
test('Người bán xem thống kê quán', async ({ page }) => {
  const email = process.env.SELLER_EMAIL
  const password = process.env.SELLER_PASSWORD
  if (!email || !password) throw new Error('Đặt SELLER_EMAIL và SELLER_PASSWORD trước khi chạy demo.')

  await page.goto('./login')
  await caption(page, '1. Người bán đăng nhập trang quản lý quán')
  await page.getByPlaceholder('Email').fill(email)
  await page.getByPlaceholder('Mật khẩu').fill(password)
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
  await page.waitForURL((url) => !url.pathname.endsWith('/login'), { timeout: 20_000 })

  await page.goto('./statistics')
  await expect(page.getByRole('heading', { name: 'Doanh thu', level: 1 })).toBeVisible({ timeout: 20_000 })
  await caption(page, '2. Doanh thu, số đơn đã giao và giá trị đơn trung bình', 3000)

  await choose(page, '30 ngày qua')
  await caption(page, '3. Chọn khoảng 30 ngày, so với kỳ trước', 2500)
  const compare = page.getByRole('checkbox', { name: /So với kỳ trước/ }).or(page.getByRole('switch', { name: /So với kỳ trước/ }))
  if (await compare.count()) await compare.first().check()
  await page.waitForTimeout(1500)

  await page.getByText('Món bán chạy').first().scrollIntoViewIfNeeded()
  await caption(page, '4. Món bán chạy nhất theo số phần và doanh thu', 3500)
})

async function choose(page: Page, name: string) {
  const control = page.getByRole('radio', { name, exact: true }).or(page.getByRole('button', { name, exact: true })).or(page.getByRole('tab', { name, exact: true }))
  await control.first().click()
  await page.waitForTimeout(800)
}
