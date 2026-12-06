import type { Page } from '@playwright/test'

/** Local mail catcher from deploy/compose.dev.yaml. On the demo servers mail goes to a real inbox instead. */
export const MAILPIT_URL = process.env.MAILPIT_URL ?? 'http://localhost:8025'

/**
 * Waits for the newest mail to `to` whose text contains `pattern`, shows the Mailpit inbox for a moment,
 * and returns the first link matching it.
 */
export async function linkFromMail(page: Page, to: string, pattern: RegExp, timeoutMs = 30_000): Promise<string> {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    const search = await page.request.get(`${MAILPIT_URL}/api/v1/search`, { params: { query: `to:"${to}"`, limit: '5' } })
    if (search.ok()) {
      const { messages } = (await search.json()) as { messages: { ID: string }[] }
      for (const m of messages ?? []) {
        const body = await (await page.request.get(`${MAILPIT_URL}/api/v1/message/${m.ID}`)).json()
        const text = `${body.HTML ?? ''} ${body.Text ?? ''}`.replaceAll('&amp;', '&')
        const link = text.match(pattern)?.[0]
        if (link) {
          await page.goto(`${MAILPIT_URL}/view/${m.ID}`)
          return link
        }
      }
    }
    await page.waitForTimeout(1000)
  }
  throw new Error(`Không thấy thư gửi tới ${to} trong ${MAILPIT_URL}.`)
}
