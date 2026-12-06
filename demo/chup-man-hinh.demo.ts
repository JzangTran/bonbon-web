import { test, type Browser, type Page } from '@playwright/test'
import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

/**
 * Not a demo: walks every page of the web app at 1920×1080 and saves a full-page screenshot of each, with an index.html
 * to look through them, into demo/screens/. Public pages need nothing; seller pages need SELLER_EMAIL/SELLER_PASSWORD
 * (a seller with an approved shop shows the most), console and ops pages need ADMIN_EMAIL/ADMIN_PASSWORD.
 * ROOT is the site root in path mode, by default http://localhost:5173.
 */
const ROOT = (process.env.ROOT ?? 'http://localhost:5173').replace(/\/$/, '')
const OUT = fileURLToPath(new URL('./screens/', import.meta.url))
const shots: { group: string; file: string; title: string; url: string; note?: string }[] = []

test.use({ viewport: { width: 1920, height: 1080 }, headless: true, video: 'off', launchOptions: { slowMo: 0 } })
test.setTimeout(30 * 60_000)

const PUBLIC = [
  ['/', 'Trang chủ'],
  ['/guides/manage-your-shop', 'Hướng dẫn quản lý quán'],
  ['/blog', 'Blog'],
  ['/resources/design/components', 'Thư viện thành phần'],
  ['/help', 'Trung tâm trợ giúp'],
  ['/help/contact', 'Liên hệ'],
  ['/help/legal/SELLER_TERMS', 'Điều khoản người bán'],
  ['/help/legal/CUSTOMER_TERMS', 'Điều khoản khách hàng'],
  ['/help/legal/PRIVACY_POLICY', 'Chính sách quyền riêng tư'],
  ['/merchant/login', 'Người bán · đăng nhập'],
  ['/merchant/register', 'Người bán · đăng ký'],
  ['/forgot-password', 'Quên mật khẩu'],
  ['/reset-password', 'Đặt lại mật khẩu (thiếu mã)'],
  ['/verify-email', 'Xác thực email (thiếu mã)'],
  ['/console/login', 'Quản trị · đăng nhập'],
  ['/ops/login', 'Vận hành · đăng nhập'],
  ['/developers', 'Nhà phát triển · trang chủ'],
  ['/developers/request', 'Nhà phát triển · xin quyền'],
  ['/developers/login', 'Nhà phát triển · đăng nhập'],
  ['/khong-ton-tai', 'Trang không tồn tại (404)'],
] as const

const SELLER = [
  ['', 'Trang chủ người bán'],
  ['orders', 'Đơn hàng'],
  ['orders/cancelled', 'Đơn huỷ'],
  ['order-cases', 'Trả hàng/hoàn tiền'],
  ['menu', 'Thực đơn'],
  ['menu/options', 'Nhóm lựa chọn'],
  ['menu/new', 'Thêm món'],
  ['category-cases', 'Món sai ngành'],
  ['vouchers', 'Voucher'],
  ['chat', 'Chat'],
  ['reviews', 'Đánh giá'],
  ['statistics', 'Thống kê doanh thu'],
  ['performance', 'Hiệu quả hoạt động'],
  ['earnings', 'Thu nhập'],
  ['bank-account', 'Tài khoản ngân hàng'],
  ['shop', 'Hồ sơ quán'],
  ['shipping', 'Vận chuyển'],
  ['notifications', 'Hộp thư'],
  ['notification-settings', 'Cài đặt thông báo'],
  ['account', 'Tài khoản'],
  ['team', 'Đội ngũ'],
  ['team/roles', 'Vai trò'],
  ['team/shops', 'Các quán'],
  ['help', 'Trợ giúp'],
  ['support-tickets', 'Yêu cầu hỗ trợ'],
  ['support-tickets/new', 'Gửi yêu cầu hỗ trợ'],
  ['closing', 'Đóng quán'],
  ['/focus/open-shop', 'Mở quán (trang tập trung)'],
] as const

const CONSOLE = [
  ['', 'Tổng quan'],
  ['statistics', 'Thống kê hệ thống'],
  ['shop-review', 'Duyệt quán'],
  ['merchants', 'Danh sách quán'],
  ['settlement', 'Đối soát'],
  ['commission', 'Hoa hồng'],
  ['categories', 'Ngành hàng'],
  ['display-categories', 'Danh mục hiển thị'],
  ['category-moderation', 'Kiểm duyệt ngành hàng'],
  ['category-moderation/flag', 'Gắn cờ sai ngành'],
  ['delivery-radius', 'Bán kính giao'],
  ['penalties', 'Điểm phạt'],
  ['order-cases', 'Ca sự cố'],
  ['refunds', 'Hoàn tiền'],
  ['reviews', 'Đánh giá'],
  ['reports', 'Báo cáo vi phạm'],
  ['support-tickets', 'Yêu cầu hỗ trợ'],
  ['contact-requests', 'Yêu cầu liên hệ'],
  ['help-articles', 'Bài trợ giúp'],
  ['help-articles/new', 'Viết bài trợ giúp'],
  ['legal-documents', 'Văn bản pháp lý'],
  ['notifications', 'Thông báo'],
  ['lookup', 'Tra cứu'],
  ['data-requests', 'Yêu cầu dữ liệu cá nhân'],
  ['developer-access', 'Quyền nhà phát triển'],
  ['admins', 'Quản trị viên'],
] as const

/** List pages whose first row opens a detail page worth a screenshot of its own. */
const DETAILS: Record<string, string> = {
  'order-cases': 'Chi tiết ca sự cố',
  'support-tickets': 'Chi tiết yêu cầu hỗ trợ',
  'shop-review': 'Hồ sơ chờ duyệt',
  merchants: 'Chi tiết quán',
  settlement: 'Đối soát một quán',
  penalties: 'Điểm phạt một quán',
  reports: 'Chi tiết báo cáo',
  'contact-requests': 'Chi tiết liên hệ',
  'help-articles': 'Sửa bài trợ giúp',
  'legal-documents': 'Chi tiết văn bản',
  '/blog': 'Một bài blog',
  '/guides/manage-your-shop': 'Một bài hướng dẫn',
  '/help': 'Một bài trợ giúp',
}

async function shoot(page: Page, group: string, title: string, url: string) {
  let note: string | undefined
  try {
    const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30_000 })
    if (response && response.status() >= 400) note = `HTTP ${response.status()}`
    await page.waitForLoadState('networkidle', { timeout: 8_000 }).catch(() => undefined)
    await page.waitForTimeout(600)
  } catch (e) {
    note = String(e).split('\n')[0]
  }
  if (await page.getByText('Unexpected Application Error!').count()) note = 'Lỗi ứng dụng (màn hình lỗi của router)'
  const landed = page.url().replace(ROOT, '')
  if (landed !== url.replace(ROOT, '')) note = [note, `chuyển tới ${landed}`].filter(Boolean).join(' · ')
  const file = `${group}/${String(shots.filter((s) => s.group === group).length + 1).padStart(2, '0')}-${slug(title)}.png`
  mkdirSync(`${OUT}${group}`, { recursive: true })
  await page.screenshot({ path: OUT + file, fullPage: true }).catch(async () => page.screenshot({ path: OUT + file }))
  shots.push({ group, file, title, url: url.replace(ROOT, ''), note })
}

/** Follows the first link that goes one level below `base`, if the list has any rows. */
async function detail(page: Page, group: string, base: string, title: string) {
  const prefix = new URL(base, ROOT).pathname.replace(/\/$/, '') + '/'
  const hrefs = await page.locator(`a[href^="${prefix}"]`).evaluateAll((links) => links.map((a) => a.getAttribute('href')))
  const href = hrefs.find((h) => h && h !== prefix && !h.endsWith('/new') && !h.endsWith('/flag'))
  if (href) await shoot(page, group, title, ROOT + href)
}

async function signedIn(browser: Browser, loginUrl: string, fill: (page: Page) => Promise<void>) {
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } })
  const page = await context.newPage()
  await page.goto(loginUrl)
  await fill(page)
  await page.waitForURL((url) => !url.pathname.endsWith('/login'), { timeout: 20_000 })
  return page
}

const slug = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

test('Chụp mọi màn hình web', async ({ browser }) => {
  const visitor = await (await browser.newContext({ viewport: { width: 1920, height: 1080 } })).newPage()
  for (const [path, title] of PUBLIC) {
    await shoot(visitor, '1-cong-khai', title, ROOT + path)
    if (DETAILS[path]) await detail(visitor, '1-cong-khai', path === '/help' ? '/help/articles' : path, DETAILS[path])
  }

  if (process.env.SELLER_EMAIL && process.env.SELLER_PASSWORD) {
    const seller = await signedIn(browser, `${ROOT}/merchant/login`, async (page) => {
      await page.getByPlaceholder('Email').fill(process.env.SELLER_EMAIL!)
      await page.getByPlaceholder('Mật khẩu').fill(process.env.SELLER_PASSWORD!)
      await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
    })
    for (const [path, title] of SELLER) {
      const url = path.startsWith('/') ? ROOT + path : `${ROOT}/merchant/${path}`
      await shoot(seller, '2-nguoi-ban', title, url)
      if (DETAILS[path]) await detail(seller, '2-nguoi-ban', `/merchant/${path}`, DETAILS[path])
    }
  }

  if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
    const admin = await signedIn(browser, `${ROOT}/console/login`, async (page) => {
      await page.getByLabel('Email').fill(process.env.ADMIN_EMAIL!)
      await page.getByLabel('Mật khẩu').fill(process.env.ADMIN_PASSWORD!)
      await page.locator('button[type="submit"]').click()
    })
    for (const [path, title] of CONSOLE) {
      await shoot(admin, '3-quan-tri', title, `${ROOT}/console/${path}`)
      if (DETAILS[path]) await detail(admin, '3-quan-tri', `/console/${path}`, DETAILS[path])
    }
    await shoot(admin, '4-van-hanh', 'Trạng thái hệ thống', `${ROOT}/ops`)
    await shoot(admin, '4-van-hanh', 'Cấu hình ứng dụng', `${ROOT}/ops/app-config`)
  }

  writeFileSync(`${OUT}index.html`, gallery())
})

function gallery() {
  const groups = [...new Set(shots.map((s) => s.group))]
  const names: Record<string, string> = { '1-cong-khai': 'Công khai', '2-nguoi-ban': 'Người bán', '3-quan-tri': 'Quản trị', '4-van-hanh': 'Vận hành' }
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
  return `<!doctype html><html lang="vi"><meta charset="utf-8"><title>Ảnh chụp màn hình web</title>
<style>
body{font:14px system-ui,sans-serif;margin:24px;background:#f6f6f6;color:#222}
h1{font-size:22px} h2{margin-top:32px;border-bottom:2px solid #FF8A00;padding-bottom:4px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(360px,1fr));gap:16px}
figure{margin:0;background:#fff;border:1px solid #ddd;border-radius:8px;overflow:hidden}
figure img{display:block;width:100%;height:220px;object-fit:cover;object-position:top}
figcaption{padding:8px 10px} code{color:#666;font-size:12px} .note{color:#b00020;font-weight:600}
</style>
<h1>Ảnh chụp màn hình web, 1920×1080, ${shots.length} trang</h1>
<p>Bấm vào ảnh để xem đủ chiều dài trang.</p>
${groups
  .map(
    (g) => `<h2>${names[g] ?? g}</h2><div class="grid">${shots
      .filter((s) => s.group === g)
      .map(
        (s) => `<figure><a href="${s.file}" target="_blank"><img src="${s.file}" loading="lazy" alt=""></a><figcaption><b>${esc(s.title)}</b><br><code>${esc(s.url)}</code>${s.note ? `<br><span class="note">${esc(s.note)}</span>` : ''}</figcaption></figure>`,
      )
      .join('')}</div>`,
  )
  .join('\n')}
</html>`
}
