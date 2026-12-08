import { defineConfig } from '@playwright/test'

const port = Number(process.env.PORT ?? 4178)

export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  fullyParallel: true,
  workers: 4,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${port}`,
    trace: 'off',
    viewport: { width: 1280, height: 900 },
    launchOptions: process.env.KORE_CHROMIUM ? { executablePath: process.env.KORE_CHROMIUM } : {},
  },
  webServer: {
    command: 'node serve.mjs',
    port,
    reuseExistingServer: true,
  },
})
