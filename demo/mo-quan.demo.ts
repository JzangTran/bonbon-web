import { expect, test, type Page } from '@playwright/test'
import { fileURLToPath } from 'node:url'
import { caption } from './caption'

/**
 * Demo: the seller from dang-ky-nguoi-ban.demo.ts fills in the five steps of the shop application and sends it for review.
 * The next demo is duyet-quan.demo.ts, where an administrator approves it.
 *
 * Everything personal comes from the environment, never from this file:
 *   SELLER_EMAIL, SELLER_PASSWORD   the seller account
 *   CCCD_IMAGE                      path to a front photo of a chip CCCD; its QR code fills the number and the name
 *   OWNER_ID_NUMBER                 without CCCD_IMAGE: a 12-digit CCCD number for the demo owner (placeholder photo)
 *   TAX_CODE                        10 digits, or the same 12 digits as OWNER_ID_NUMBER
 *   BANK_ACCOUNT                    6–19 digits
 * OWNER_NAME is also the bank account holder, so with CCCD_IMAGE it must match the name on the card.
 * Optional: SHOP_NAME, OWNER_NAME, SHOP_PHONE, PROVINCE, WARD, ADDRESS, BANK.
 */
const fixture = (name: string) => fileURLToPath(new URL(`./fixtures/${name}`, import.meta.url))
const need = (key: string) => {
  const value = process.env[key]
  if (!value) throw new Error(`Đặt ${key} trước khi chạy demo mở quán.`)
  return value
}

test('Người bán gửi hồ sơ mở quán', async ({ page }) => {
  const email = need('SELLER_EMAIL')
  const password = need('SELLER_PASSWORD')
  const shopName = process.env.SHOP_NAME ?? 'Bếp Nhà Lan'
  const owner = process.env.OWNER_NAME ?? 'Nguyễn Thị Lan'

  await page.goto('./login')
  await caption(page, '1. Người bán đăng nhập, tài khoản mới chưa có quán')
  await page.getByPlaceholder('Email').fill(email)
  await page.getByPlaceholder('Mật khẩu').fill(password)
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
  await page.waitForURL((url) => !url.pathname.endsWith('/login'), { timeout: 20_000 })
  await page.goto('./open-shop')
  // a saved draft reopens at the step it stopped on; the demo always walks from the first step
  await page.getByRole('list', { name: 'Các bước' }).getByRole('button').first().click()

  // 1 · Thông tin quán
  await expect(page.getByRole('heading', { name: '1 · Thông tin quán' })).toBeVisible({ timeout: 20_000 })
  await caption(page, '2. Bước 1: tên quán, địa chỉ và vị trí trên bản đồ')
  await page.getByLabel('Tên cửa hàng').fill(shopName)
  await pickUnits(page, process.env.PROVINCE ?? 'Hồ Chí Minh', process.env.WARD ?? 'Bến Thành')
  await page.getByLabel('Địa chỉ chi tiết').fill(process.env.ADDRESS ?? '12 Lê Lợi')
  await page.getByRole('button', { name: 'Định vị', exact: true }).click()
  const map = page.getByRole('dialog')
  await expect(map.getByRole('application', { name: 'Bản đồ chọn vị trí cửa hàng' })).toBeVisible()
  await page.waitForTimeout(1500)
  await map.getByRole('button', { name: 'Xác nhận' }).click()
  await expect(page.getByText(/Đã định vị/)).toBeVisible()
  await page.getByLabel('Số điện thoại cửa hàng').fill(process.env.SHOP_PHONE ?? '0912345678')
  await page.getByLabel('Email cửa hàng').fill(email)
  await next(page)

  // 2 · Giao hàng và thời gian
  await expect(page.getByRole('heading', { name: '2 · Giao hàng và thời gian' })).toBeVisible({ timeout: 15_000 })
  await caption(page, '3. Bước 2: bán kính giao, phí giao và giờ mở cửa')
  await page.getByLabel('Bán kính giao, km').fill('3')
  await page.getByLabel('Phí giao hàng').fill('15000')
  await page.getByLabel('Đơn tối thiểu, không bắt buộc').fill('30000')
  if ((await page.getByLabel(/mở cửa$/).count()) === 0) {
    await page.getByRole('button', { name: 'Thêm khung' }).first().click()
    await page.getByRole('button', { name: 'Cả tuần' }).first().click()
  }
  await next(page)

  // 3 · Thuế & tài khoản nhận tiền
  await expect(page.getByRole('heading', { name: '3 · Thuế & tài khoản nhận tiền' })).toBeVisible({ timeout: 15_000 })
  await caption(page, '4. Bước 3: mã số thuế và tài khoản nhận tiền')
  await page.getByRole('radio', { name: 'Cá nhân' }).check()
  await page.getByLabel('Địa chỉ đăng ký kinh doanh').fill(process.env.BUSINESS_ADDRESS ?? '12 Lê Lợi, phường Bến Thành, TP. Hồ Chí Minh')
  await page.getByLabel('Mã số thuế').fill(need('TAX_CODE'))
  await page.getByLabel('Email hoá đơn 1').fill(email)
  await page.getByRole('combobox', { name: /Ngân hàng/ }).click()
  await page.getByLabel('Tìm ngân hàng').fill(process.env.BANK ?? 'VCB')
  await page.getByRole('listbox', { name: 'Ngân hàng' }).getByRole('option').first().click()
  await page.getByLabel('Số tài khoản').fill(need('BANK_ACCOUNT'))
  await page.getByLabel('Chủ tài khoản').fill(owner)
  await next(page)

  // 4 · Định danh chủ cửa hàng
  await expect(page.getByRole('heading', { name: '4 · Định danh chủ cửa hàng' })).toBeVisible({ timeout: 15_000 })
  await caption(page, '5. Bước 4: giấy tờ tuỳ thân của chủ quán, lưu mã hoá')
  await page.getByRole('radio', { name: 'CCCD' }).check()
  const files = page.locator('input[type="file"]')
  const card = process.env.CCCD_IMAGE
  if (card) {
    // a real chip CCCD photo: the number and the name come from its QR code
    await caption(page, 'Tải ảnh mặt trước CCCD, số và họ tên tự điền từ mã QR')
    await files.nth(0).setInputFiles(card)
    await expect(page.getByText(/Đã điền số và họ tên từ mã QR/)).toBeVisible({ timeout: 20_000 })
    await page.waitForTimeout(2500)
  } else {
    await files.nth(0).setInputFiles(fixture('giay-to-mau.png'))
    await page.getByLabel('Số giấy tờ').fill(need('OWNER_ID_NUMBER'))
    await page.getByLabel('Họ tên như trên giấy tờ').fill(owner)
  }
  await expect(page.getByText(/Đã tải tệp lên/).first()).toBeVisible({ timeout: 15_000 })
  await files.nth(1).setInputFiles(fixture('chan-dung-mau.png'))
  await page.waitForTimeout(1500)
  await page.getByRole('checkbox', { name: /cam kết/ }).check()
  for (const consent of [/Tôi đồng ý với/, /xử lý dữ liệu định danh/]) {
    const box = page.getByRole('checkbox', { name: consent })
    if (await box.count()) await box.check()
  }
  await next(page)

  // 5 · Xác nhận & gửi duyệt
  await expect(page.getByRole('heading', { name: '5 · Xác nhận & gửi duyệt' })).toBeVisible({ timeout: 15_000 })
  await caption(page, '6. Bước 5: xem lại hồ sơ rồi gửi duyệt')
  await page.getByRole('button', { name: 'Gửi duyệt' }).click()
  await expect(page.getByText('Hồ sơ đang chờ duyệt')).toBeVisible({ timeout: 20_000 })
  await caption(page, '7. Hồ sơ chờ quản trị viên duyệt, người bán nhận email khi có kết quả', 3500)
})

async function next(page: Page) {
  await page.getByRole('button', { name: 'Lưu & tiếp tục' }).click()
}

/** The province and ward picker: a popover with a search box on each of its two tabs. */
async function pickUnits(page: Page, province: string, ward: string) {
  await page.getByRole('button', { name: /Tỉnh\/Thành phố, Phường\/Xã/ }).click()
  // with a saved address the picker opens on the ward tab
  await page.getByRole('tablist', { name: 'Cấp hành chính' }).getByRole('tab').first().click()
  await page.getByLabel('Tìm Tỉnh/Thành phố').fill(province)
  await page.getByRole('listbox', { name: 'Tỉnh/Thành phố' }).getByRole('option').first().click()
  await page.getByLabel('Tìm Phường/Xã').fill(ward)
  await page.getByRole('listbox', { name: 'Phường/Xã' }).getByRole('option').first().click()
}
