import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.waitForFunction(() => customElements.get('kore-copy') && (window as any).Kore)
})

test.describe('kore-copy', () => {
  test('copies a value or a target text and announces it', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    const token = page.locator('kore-copy#copy-token')
    await token.getByRole('button').click()
    await expect(token).toHaveAttribute('data-kore-copied', '')
    await expect(token.locator('[data-kore-part="status"]')).toHaveText('Copied')
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('kore_live_7f3a9c')
    await expect(token).not.toHaveAttribute('data-kore-copied', '', { timeout: 3000 })

    await page.locator('kore-copy#copy-install').getByRole('button').click()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      'node ace kore:add --all'
    )
  })
})
