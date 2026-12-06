import { test } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

/**
 * Screenshots of the seller's list pages on the web. SELLER_EMAIL and SELLER_PASSWORD come from the environment.
 * Pictures go to demo/screens/nguoi-ban/.
 */
const OUT = fileURLToPath(new URL('./screens/nguoi-ban/', import.meta.url))
const PAGES = (process.env.PAGES ? process.env.PAGES.split(',') : ['orders', 'orders/cancelled', 'reviews', 'statistics', 'earnings', 'vouchers', 'order-cases', 'support-tickets', 'menu', 'category-cases', 'performance', 'team']).map(
  (p, i) => [p, `${String(i + 1).padStart(2, '0')}-${p.split('?')[0].replace(/\//g, '-')}`] as const,
)

test.use({ viewport: { width: 1920, height: 1080 }, launchOptions: { slowMo: 0, args: [] }, video: 'off', headless: true })

test('Chụp các danh sách của người bán', async ({ page }) => {
  test.setTimeout(10 * 60_000)
  mkdirSync(OUT, { recursive: true })
  await page.goto('./login')
  await page.getByPlaceholder('Email').fill(process.env.SELLER_EMAIL!)
  await page.getByPlaceholder('Mật khẩu').fill(process.env.SELLER_PASSWORD!)
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
  await page.waitForURL((url) => !url.pathname.endsWith('/login'), { timeout: 20_000 })
  for (const [path, name] of PAGES) {
    await page.goto(`./${path}`)
    await page.waitForLoadState('networkidle').catch(() => {})
    await page.waitForTimeout(800)
    await page.screenshot({ path: `${OUT}${name}.png` })
  }
})
