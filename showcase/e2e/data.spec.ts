import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.waitForFunction(() => customElements.get('izzy-copy') && (window as any).Izzy)
})

test.describe('izzy-copy', () => {
  test('copies a value or a target text and announces it', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    const token = page.locator('izzy-copy#copy-token')
    await token.getByRole('button').click()
    await expect(token).toHaveAttribute('data-izzy-copied', '')
    await expect(token.locator('[data-izzy-part="status"]')).toHaveText('Copied')
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('izzy_live_7f3a9c')
    await expect(token).not.toHaveAttribute('data-izzy-copied', '', { timeout: 3000 })

    await page.locator('izzy-copy#copy-install').getByRole('button').click()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      'node ace izzy:add --all'
    )
  })
})
