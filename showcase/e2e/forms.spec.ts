import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.waitForFunction(() => customElements.get('izzy-field-tools') && (window as any).IzzyUI)
})

test.describe('field tools, autosize, dismiss', () => {
  test('clear, reveal and copy', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    const search = page.locator('#input-search')
    const clear = page.locator('izzy-field-tools:has(#input-search) [data-izzy-part="clear"]')
    await expect(clear).toBeVisible()
    await clear.click()
    await expect(search).toHaveValue('')
    await expect(search).toBeFocused()
    await expect(clear).toBeHidden()
    await search.fill('abc')
    await expect(clear).toBeVisible()

    const reveal = page.locator('izzy-field-tools:has(#input-password) [data-izzy-part="reveal"]')
    await reveal.click()
    await expect(page.locator('#input-password')).toHaveAttribute('type', 'text')
    await expect(reveal).toHaveAttribute('aria-pressed', 'true')
    await expect(reveal).toHaveAttribute('aria-label', 'Hide password')

    const copy = page.locator('izzy-field-tools:has(#input-copy) [data-izzy-part="copy"]')
    await copy.click()
    await expect(copy).toHaveAttribute('data-izzy-copied', '')
    await expect(
      page.locator('izzy-field-tools:has(#input-copy) [data-izzy-part="status"]')
    ).toHaveText('Copied')
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('izzy_live_3f9a2c71d4')
  })

  test('textarea autosize grows and caps at maxRows, counter updates', async ({ page }) => {
    const textarea = page.locator('#textarea-autosize')
    const initial = await textarea.evaluate((el) => el.getBoundingClientRect().height)
    await textarea.fill('one\ntwo\nthree\nfour')
    const grown = await textarea.evaluate((el) => el.getBoundingClientRect().height)
    expect(grown).toBeGreaterThan(initial + 30)
    await textarea.fill(Array.from({ length: 20 }, (_, i) => `line ${i}`).join('\n'))
    const capped = await textarea.evaluate((el) => ({
      h: el.getBoundingClientRect().height,
      overflow: getComputedStyle(el).overflowY,
    }))
    expect(capped.h).toBeLessThan(6 * 24 + 40)
    expect(capped.overflow).toBe('auto')
    await expect(
      page.locator('izzy-autosize:has(#textarea-autosize) [data-izzy-part="count"]')
    ).toHaveText(String(await textarea.evaluate((el: HTMLTextAreaElement) => el.value.length)))
  })

  test('alert and badge dismiss', async ({ page }) => {
    const alert = page.locator('#alert-dismissible')
    await alert.getByRole('button', { name: 'Dismiss' }).click()
    await expect(alert).toBeHidden()
    const badge = page.locator('#badge-removable')
    await badge.getByRole('button', { name: 'Remove' }).click()
    await expect(badge).toBeHidden()
  })
})

test.describe('native forms', () => {
  test('FormData contains the control values; submit and reset work natively', async ({ page }) => {
    const data = () =>
      page.evaluate(() =>
        Array.from(new FormData(document.getElementById('demo-form') as HTMLFormElement).entries())
      )
    expect(await data()).toEqual(
      expect.arrayContaining([
        ['email', 'ada@ui.dev'],
        ['country', 'fr'],
        ['size', 'm'],
        ['newsletter', 'on'],
        ['stack', 'adonis'],
      ])
    )
    await page.locator('#form-country').selectOption('jp')
    await page.locator('#demo-form').getByText('L', { exact: true }).click()
    await page.locator('#demo-form').getByText('Livewire', { exact: true }).click()
    await page.locator('#form-newsletter').uncheck()
    await page.locator('#demo-form-submit').click()
    const output = JSON.parse((await page.locator('#demo-form-output').textContent())!)
    expect(output).toEqual(
      expect.arrayContaining([
        ['country', 'jp'],
        ['size', 'l'],
        ['stack', 'adonis'],
        ['stack', 'livewire'],
      ])
    )
    expect(output.find((entry: string[]) => entry[0] === 'newsletter')).toBeUndefined()
    await page.locator('#demo-form-reset').click()
    expect(await data()).toEqual(
      expect.arrayContaining([
        ['country', 'fr'],
        ['size', 'm'],
        ['newsletter', 'on'],
      ])
    )
  })
})

test.describe('Alpine coexistence', () => {
  test('x-model binds to Izzy form controls', async ({ page }) => {
    await page.waitForFunction(() => (window as any).Alpine)
    await expect(page.locator('#alpine-state')).toHaveText('{"fruit":"b","notify":true}')
    await page.locator('#alpine-select').selectOption('c')
    await page.locator('#alpine-switch').uncheck()
    await expect(page.locator('#alpine-state')).toHaveText('{"fruit":"c","notify":false}')
  })
})
