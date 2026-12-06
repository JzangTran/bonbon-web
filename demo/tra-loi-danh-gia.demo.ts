import { expect, test } from '@playwright/test'
import { caption } from './caption'

/**
 * Demo: the seller answers the review the customer just left (mobile/demo/danh-gia.yaml).
 * ORDER picks the review by order number; without it the newest unanswered review is used.
 * REPLY sets the text. SELLER_EMAIL and SELLER_PASSWORD come from the environment, never from this file.
 */
test('Quán trả lời đánh giá của khách', async ({ page }) => {
  const email = process.env.SELLER_EMAIL
  const password = process.env.SELLER_PASSWORD
  if (!email || !password) throw new Error('Đặt SELLER_EMAIL và SELLER_PASSWORD trước khi chạy demo.')
  const reply = process.env.REPLY ?? 'Cảm ơn bạn đã ủng hộ quán! Hẹn gặp lại bạn ở đơn sau nhé.'

  await page.goto('./login')
  await caption(page, '1. Người bán đăng nhập trang quản lý quán')
  await page.getByPlaceholder('Email').fill(email)
  await page.getByPlaceholder('Mật khẩu').fill(password)
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
  await page.waitForURL((url) => !url.pathname.endsWith('/login'), { timeout: 20_000 })

  await page.goto('./reviews')
  await caption(page, '2. Đánh giá mới của khách nằm ở mục Chưa phản hồi')
  await page.getByRole('tab', { name: /Chưa phản hồi/ }).click()
  const rows = page.getByRole('row').filter({ has: page.getByRole('button', { name: 'Phản hồi', exact: true }) })
  const card = process.env.ORDER ? rows.filter({ hasText: `#${process.env.ORDER}` }) : rows.first()
  await expect(card).toBeVisible({ timeout: 30_000 })
  await card.scrollIntoViewIfNeeded()

  await caption(page, '3. Viết phản hồi công khai cho khách')
  await card.getByRole('button', { name: 'Phản hồi', exact: true }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('textbox').fill(reply)
  await dialog.getByRole('button', { name: 'Gửi phản hồi' }).click()

  await page.getByRole('tab', { name: 'Tất cả' }).click()
  await expect(page.getByText(reply).first()).toBeVisible({ timeout: 15_000 })
  await page.getByText(reply).first().scrollIntoViewIfNeeded()
  await caption(page, '4. Phản hồi hiện dưới đánh giá trên trang quán, khách nhận được thông báo', 3500)
})
