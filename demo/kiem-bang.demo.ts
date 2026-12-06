import { expect, test } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

/**
 * Checks the CRM table details on the shops list: grouping by province, selecting rows, and a Tính result. ADMIN_EMAIL and
 * ADMIN_PASSWORD come from the environment. Pictures go to demo/screens/bang/.
 */
const ROOT = (process.env.ROOT ?? 'http://localhost:5173').replace(/\/$/, '')
const OUT = fileURLToPath(new URL('./screens/bang/', import.meta.url))

test.use({ viewport: { width: 1920, height: 1080 }, launchOptions: { slowMo: 0, args: [] }, video: 'off', headless: true })

test('Bảng: nhóm, chọn dòng, hàng Tính', async ({ page }) => {
  mkdirSync(OUT, { recursive: true })
  await page.goto(`${ROOT}/console/login`)
  await page.getByLabel('Email').fill(process.env.ADMIN_EMAIL!)
  await page.getByLabel('Mật khẩu').fill(process.env.ADMIN_PASSWORD!)
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
  await page.waitForURL((url) => !url.pathname.endsWith('/login'), { timeout: 20_000 })
  await page.goto(`${ROOT}/console/merchants?status=ALL`)
  await page.getByRole('button', { name: 'Nhóm' }).click()
  await page.getByRole('menuitem', { name: 'Trạng thái' }).click()
  await page.getByRole('checkbox', { name: 'Chọn dòng' }).nth(1).check()
  await page.getByRole('checkbox', { name: 'Chọn dòng' }).nth(2).check()
  await expect(page.getByText('Đã chọn 2 dòng')).toBeVisible()
  await page.locator('tfoot').getByRole('button', { name: 'Tính' }).nth(4).click()
  await page.getByRole('menuitem', { name: 'Tổng' }).click()
  await page.locator('tfoot').scrollIntoViewIfNeeded()
  await page.screenshot({ path: `${OUT}01-nhom-chon-tinh.png` })
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.locator('main').evaluate((m) => m.querySelector('.overflow-y-auto')?.scrollTo(0, 0))
  await page.screenshot({ path: `${OUT}02-dau-bang.png` })
})
