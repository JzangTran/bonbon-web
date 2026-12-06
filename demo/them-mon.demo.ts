import { expect, test } from '@playwright/test'
import { fileURLToPath } from 'node:url'
import { caption } from './caption'

/**
 * Demo: the seller of an approved shop adds a dish with a photo, and it shows on the menu at once.
 * DISH_NAME, DISH_PRICE, DISH_DESC and CATEGORY (the visible name of a leaf category) are optional.
 * SELLER_EMAIL and SELLER_PASSWORD come from the environment, never from this file.
 */
test('Người bán thêm món vào thực đơn', async ({ page }) => {
  const email = process.env.SELLER_EMAIL
  const password = process.env.SELLER_PASSWORD
  if (!email || !password) throw new Error('Đặt SELLER_EMAIL và SELLER_PASSWORD trước khi chạy demo.')
  const name = process.env.DISH_NAME ?? `Bún bò Huế đặc biệt ${new Date().getHours()}h${new Date().getMinutes()}`

  await page.goto('./login')
  await caption(page, '1. Người bán đăng nhập trang quản lý quán')
  await page.getByPlaceholder('Email').fill(email)
  await page.getByPlaceholder('Mật khẩu').fill(password)
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
  await page.waitForURL((url) => !url.pathname.endsWith('/login'), { timeout: 20_000 })

  await page.goto('./menu')
  await caption(page, '2. Thực đơn hiện tại của quán')
  const empty = page.getByText('Thực đơn đang trống')
  await expect(empty.or(page.getByRole('button', { name: 'Thêm mục thực đơn' })).first()).toBeVisible({ timeout: 15_000 })
  if (await empty.isVisible()) {
    // a new shop has no menu section yet, and every dish belongs to one
    await caption(page, 'Quán mới: tạo mục thực đơn đầu tiên')
    await page.getByRole('button', { name: 'Thêm mục thực đơn' }).click()
    await page.getByPlaceholder('Tên mục, ví dụ Cơm').fill(process.env.SECTION ?? 'Bún, phở')
    await page.getByRole('button', { name: 'Thêm', exact: true }).click()
    await expect(empty).toBeHidden({ timeout: 15_000 })
  }
  await page.goto('./menu/new')
  const sheet = page.getByRole('dialog')
  await expect(sheet.getByLabel('Tên món')).toBeVisible({ timeout: 15_000 })

  await caption(page, '3. Nhập tên, mô tả, giá và ảnh món')
  await sheet.getByLabel('Tên món').fill(name)
  await sheet.getByLabel('Mô tả nếu có').fill(process.env.DISH_DESC ?? 'Nước dùng hầm xương 12 tiếng, chả cua, giò heo.')
  await sheet.locator('#dish-price').fill(process.env.DISH_PRICE ?? '55000')
  const category = sheet.locator('#dish-category')
  if (process.env.CATEGORY) await category.selectOption({ label: process.env.CATEGORY })
  else await category.selectOption({ index: 1 })
  await sheet.locator('#dish-photo').setInputFiles(fileURLToPath(new URL('./fixtures/mon-an-mau.png', import.meta.url)))
  await page.waitForTimeout(1000)

  await caption(page, '4. Lưu món')
  await sheet.getByRole('button', { name: /^(Thêm món|Lưu món)$/ }).last().click()
  await expect(sheet).toBeHidden({ timeout: 20_000 })
  await expect(page.getByText(name).first()).toBeVisible({ timeout: 15_000 })
  await page.getByText(name).first().scrollIntoViewIfNeeded()
  await caption(page, '5. Món mới có ngay trên thực đơn, khách thấy trên trang quán', 3500)
})
