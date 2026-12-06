import { test } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

/**
 * Screenshots of the administrator lists with their filter panel, each with a few filters applied through the address bar.
 * ADMIN_EMAIL and ADMIN_PASSWORD come from the environment. Pictures go to demo/screens/bo-loc/.
 */
const ROOT = (process.env.ROOT ?? 'http://localhost:5173').replace(/\/$/, '')
const OUT = fileURLToPath(new URL('./screens/bo-loc/', import.meta.url))

const PAGES: [string, string][] = (process.env.PAGES ? process.env.PAGES.split(',') : [
  'merchants?rating=4&sort=orders',
  'shop-review',
  'order-cases?shopResponse=DISPUTED',
  'refunds',
  'settlement?noPayoutDays=30',
  'penalties',
  'reviews?replied=false',
  'reports',
  'support-tickets',
  'contact-requests',
  'data-requests',
  'developer-access',
  'help-articles',
  'legal-documents',
  'admins',
  'category-moderation',
]).map((p, i) => [p, `${String(i + 1).padStart(2, '0')}-${p.split('?')[0].replace(/\//g, '-')}`])

test.use({ viewport: { width: 1920, height: 1080 }, launchOptions: { slowMo: 0, args: [] }, video: 'off', headless: true })

test('Chụp các danh sách quản trị kèm bộ lọc', async ({ page }) => {
  test.setTimeout(10 * 60_000)
  mkdirSync(OUT, { recursive: true })
  await page.goto(`${ROOT}/console/login`)
  await page.getByLabel('Email').fill(process.env.ADMIN_EMAIL!)
  await page.getByLabel('Mật khẩu').fill(process.env.ADMIN_PASSWORD!)
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
  await page.waitForURL((url) => !url.pathname.endsWith('/login'), { timeout: 20_000 })
  for (const [path, name] of PAGES) {
    await page.goto(`${ROOT}/console/${path}`)
    await page.waitForLoadState('networkidle').catch(() => {})
    await page.waitForTimeout(800)
    await page.screenshot({ path: `${OUT}${name}.png` })
  }
})
