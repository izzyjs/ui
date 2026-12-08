import { test, type Page } from '@playwright/test'
import { fileURLToPath } from 'node:url'

/**
 * Captures showcase screenshots (light + dark) into showcase/screenshots/.
 * Run with `pnpm --filter @izzyjs/ui-showcase screenshots`.
 */
const out = (name: string) => fileURLToPath(new URL(`../screenshots/${name}.png`, import.meta.url))

async function open(page: Page, path: string, theme: 'light' | 'dark') {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(`${path}?theme=${theme}`)
  await page.waitForFunction(() => customElements.get('izzy-menu') && (window as any).IzzyUI)
  // the flash toast is fixed-position: dismiss it so it does not float over the page
  await page
    .locator('izzy-toaster [data-izzy-part="close"]')
    .first()
    .click({ timeout: 2000 })
    .catch(() => {})
  await page.evaluate(() => document.fonts.ready)
}

for (const theme of ['light', 'dark'] as const) {
  test.describe(`screenshots (${theme})`, () => {
    test('full showcase page', async ({ page }) => {
      await open(page, '/', theme)
      await page.screenshot({ path: out(`showcase-${theme}`), fullPage: true })
    })

    test('sections', async ({ page }) => {
      await open(page, '/', theme)
      // element screenshots scroll the page: keep the sticky site header out of them
      await page.addStyleTag({ content: 'body > header { position: static !important; }' })
      for (const id of ['foundations', 'forms', 'overlays', 'navigation', 'data']) {
        await page.locator(`#${id}`).screenshot({ path: out(`section-${id}-${theme}`) })
      }
    })

    test('open overlays', async ({ page }) => {
      await open(page, '/', theme)
      await page.locator('#menu').scrollIntoViewIfNeeded()
      await page.locator('#menu-actions-trigger').click()
      await page.screenshot({ path: out(`overlay-menu-${theme}`) })
      await page.keyboard.press('Escape')

      await page.locator('[data-izzy-open="dialog-demo"]').first().click()
      await page.waitForTimeout(250)
      await page.screenshot({ path: out(`overlay-dialog-${theme}`) })
      await page.keyboard.press('Escape')
    })
  })
}
