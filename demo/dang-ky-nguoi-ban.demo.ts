import { expect, test, type Page } from '@playwright/test'
import { caption } from './caption'
import { linkFromMail } from './mailpit'

/**
 * Demo: a new seller signs up on the web, opens the verification mail and signs in for the first time.
 * SELLER_EMAIL, SELLER_PASSWORD and SELLER_NAME come from the environment; the email must not be registered yet.
 * Locally the mail is read from Mailpit; elsewhere set MAILPIT_URL or open the mail by hand when the caption asks.
 */
test('Người bán đăng ký tài khoản', async ({ page }) => {
  const email = process.env.SELLER_EMAIL
  const password = process.env.SELLER_PASSWORD
  const name = process.env.SELLER_NAME ?? 'Nguyễn Thị Lan'
  if (!email || !password) throw new Error('Đặt SELLER_EMAIL và SELLER_PASSWORD (tài khoản chưa đăng ký) trước khi chạy demo.')

  await page.goto('./register')
  await caption(page, '1. Người bán mở trang đăng ký và nhập email')
  await page.getByRole('textbox', { name: 'Email' }).fill(email)
  await page.getByRole('button', { name: 'Tiếp theo' }).click()

  await caption(page, '2. Đặt họ tên và mật khẩu riêng cho tài khoản bán hàng')
  await page.getByLabel('Họ tên').fill(name)
  await page.getByLabel('Mật khẩu', { exact: true }).fill(password)
  await page.getByRole('checkbox', { name: /Tôi đồng ý/ }).check()
  await solveCaptcha(page)
  await page.getByRole('button', { name: 'Đăng ký', exact: true }).last().click()
  await expect(page.getByText('Kiểm tra hộp thư của bạn')).toBeVisible({ timeout: 20_000 })
  await caption(page, '3. Hệ thống gửi email xác thực', 2500)

  await caption(page, '4. Mở thư và bấm liên kết xác thực')
  const link = await linkFromMail(page, email, /https?:\/\/[^\s"'<>]*verify-email[^\s"'<>]*/)
  await page.waitForTimeout(2000)
  await page.goto(link)
  await caption(page, '5. Email đã được xác thực', 2500)

  await page.goto('./login')
  await caption(page, '6. Đăng nhập lần đầu vào trang quản lý quán')
  await page.getByPlaceholder('Email').fill(email)
  await page.getByPlaceholder('Mật khẩu').fill(password)
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
  await page.waitForURL((url) => !url.pathname.endsWith('/login'), { timeout: 20_000 })
  await caption(page, '7. Tài khoản sẵn sàng, bước tiếp theo là mở quán', 3500)
})

/** The local build shows a stand-in box; a real reCAPTCHA is left to the presenter. */
async function solveCaptcha(page: Page) {
  const standIn = page.getByRole('checkbox', { name: /Tôi không phải robot/ })
  if (await standIn.count()) {
    await standIn.check()
    return
  }
  await caption(page, 'Người trình bày bấm xác nhận "Tôi không phải robot"', 1500)
  await page.waitForTimeout(20_000)
}
