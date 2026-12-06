import { expect, test } from '@playwright/test'
import { caption } from './caption'

/**
 * Demo: the seller reads the customer's message (mobile/demo/chat-voi-quan.yaml) and answers it.
 * MESSAGE is the customer's question, REPLY the answer; the defaults match the mobile flow.
 * CUSTOMER picks the conversation by the customer's name; without it the first unread conversation is used.
 * SELLER_EMAIL and SELLER_PASSWORD come from the environment, never from this file.
 */
test('Quán trả lời tin nhắn của khách', async ({ page }) => {
  const email = process.env.SELLER_EMAIL
  const password = process.env.SELLER_PASSWORD
  if (!email || !password) throw new Error('Đặt SELLER_EMAIL và SELLER_PASSWORD trước khi chạy demo.')
  const message = process.env.MESSAGE ?? 'Quán ơi, cơm tấm có thêm được trứng ốp la không ạ?'
  const reply = process.env.REPLY ?? 'Dạ được ạ, bạn ghi chú khi đặt món, quán thêm trứng cho bạn nhé!'

  await page.goto('./login')
  await caption(page, '1. Người bán đăng nhập trang quản lý quán')
  await page.getByPlaceholder('Email').fill(email)
  await page.getByPlaceholder('Mật khẩu').fill(password)
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
  await page.waitForURL((url) => !url.pathname.endsWith('/login'), { timeout: 20_000 })

  await page.goto('./chat')
  await caption(page, '2. Tin nhắn mới của khách hiện trong hộp thư của quán')
  const conversation = process.env.CUSTOMER
    ? page.getByRole('button', { name: new RegExp(process.env.CUSTOMER) }).first()
    : page.getByRole('button').filter({ has: page.getByLabel('Chưa đọc') }).first()
  await expect(conversation).toBeVisible({ timeout: 60_000 })
  await conversation.click()
  await expect(page.getByText(message).last()).toBeVisible({ timeout: 15_000 })

  await caption(page, '3. Quán trả lời ngay trên web')
  await page.getByPlaceholder(/Nhập tin nhắn/).fill(reply)
  await page.getByRole('button', { name: 'Gửi', exact: true }).click()
  await expect(page.getByText(reply).last()).toBeVisible({ timeout: 15_000 })
  await caption(page, '4. Khách nhận được câu trả lời tức thì trên điện thoại', 3500)
})
