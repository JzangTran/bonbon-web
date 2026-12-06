import { defineConfig } from '@playwright/test'

/**
 * Scripted demos (not tests): a visible browser, slowed down so the audience can follow, with a video kept as a fallback.
 * DEMO_URL is the merchant site root, e.g. http://localhost:5173/merchant or https://merchant.<domain>.
 */
export default defineConfig({
  testDir: '.',
  testMatch: '*.demo.ts',
  timeout: 5 * 60_000,
  workers: 1,
  reporter: 'list',
  use: {
    // trailing slash so './login' resolves under the merchant root
    baseURL: (process.env.DEMO_URL ?? 'http://localhost:5173/merchant').replace(/\/?$/, '/'),
    headless: false,
    viewport: { width: 1440, height: 900 },
    video: 'on',
    // a step that cannot find its button fails within seconds instead of waiting out the whole demo
    actionTimeout: 20_000,
    launchOptions: { slowMo: Number(process.env.DEMO_SLOWMO ?? 600), args: ['--start-maximized'] },
  },
  outputDir: './recordings',
})
