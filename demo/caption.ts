import type { Page } from '@playwright/test'

/** Shows a caption at the bottom of the page for a few seconds, so the audience knows which step is running. */
export async function caption(page: Page, text: string, ms = 1800) {
  await page.evaluate((t) => {
    let el = document.getElementById('demo-caption')
    if (!el) {
      el = document.createElement('div')
      el.id = 'demo-caption'
      el.setAttribute('style', [
        'position:fixed', 'left:50%', 'bottom:32px', 'transform:translateX(-50%)', 'z-index:2147483647',
        'padding:12px 22px', 'border-radius:12px', 'background:#FF8A00', 'color:#1a1a1a',
        'font:600 20px/1.3 system-ui,sans-serif', 'box-shadow:0 6px 24px rgba(0,0,0,.25)', 'pointer-events:none',
      ].join(';'))
      document.body.appendChild(el)
    }
    el.textContent = t
  }, text)
  await page.waitForTimeout(ms)
}
