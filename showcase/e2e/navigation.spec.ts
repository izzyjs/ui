import { expect, test } from '@playwright/test'
import { recordEvents, remount, value } from './utils.js'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.waitForFunction(() => customElements.get('izzy-tabs') && (window as any).IzzyUI)
})

test.describe('izzy-tabs', () => {
  test('APG tabs: automatic activation, wrap, Home/End, disabled skipped, roving tabindex, .value + events, x-model', async ({
    page,
  }) => {
    const tabs = page.locator('#tabs-line')
    const events = await recordEvents(page, '#tabs-line')
    const activity = tabs.getByRole('tab', { name: /Activity/ })
    await expect(activity).toHaveAttribute('aria-selected', 'true')
    await expect(tabs.getByRole('tabpanel')).toHaveText(/4 new events/)
    await expect(tabs.getByRole('tabpanel')).toHaveAccessibleName(/Activity/)
    await activity.focus()
    await page.keyboard.press('ArrowRight')
    const settings = tabs.getByRole('tab', { name: 'Settings' })
    await expect(settings).toBeFocused()
    await expect(settings).toHaveAttribute('aria-selected', 'true')
    await expect(tabs.getByRole('tabpanel')).toHaveText(/Rename the project/)
    expect(await value(page, '#tabs-line')).toBe('settings')
    expect(await events()).toEqual(['input', 'change'])
    await expect(page.locator('#tabs-state')).toHaveText('settings')
    await page.keyboard.press('ArrowRight') // Billing is disabled → wraps to Overview
    await expect(tabs.getByRole('tab', { name: 'Overview' })).toBeFocused()
    await page.keyboard.press('ArrowLeft')
    await expect(settings).toBeFocused()
    await page.keyboard.press('Home')
    await expect(tabs.getByRole('tab', { name: 'Overview' })).toHaveAttribute(
      'aria-selected',
      'true'
    )
    await page.keyboard.press('End')
    await expect(settings).toHaveAttribute('aria-selected', 'true')
    expect(await tabs.locator('[role="tab"][tabindex="0"]').count()).toBe(1)
    await tabs.getByRole('tab', { name: 'Billing' }).click({ force: true })
    await expect(settings).toHaveAttribute('aria-selected', 'true')
    await page.keyboard.press('Tab')
    await expect(tabs.getByRole('tabpanel')).toBeFocused()
  })

  test('vertical orientation uses ArrowUp/ArrowDown; .value setter and remount keep state', async ({
    page,
  }) => {
    const tabs = page.locator('#tabs-vertical')
    await expect(tabs.getByRole('tablist')).toHaveAttribute('aria-orientation', 'vertical')
    await tabs.getByRole('tab', { name: 'Profile' }).focus()
    await page.keyboard.press('ArrowDown')
    await expect(tabs.getByRole('tab', { name: 'Security' })).toHaveAttribute(
      'aria-selected',
      'true'
    )
    await page.keyboard.press('ArrowUp')
    await page.keyboard.press('ArrowUp')
    await expect(tabs.getByRole('tab', { name: 'Notifications' })).toHaveAttribute(
      'aria-selected',
      'true'
    )
    await page.evaluate(
      () => ((document.querySelector('#tabs-vertical') as any).value = 'security')
    )
    await expect(tabs.getByRole('tab', { name: 'Security' })).toHaveAttribute(
      'aria-selected',
      'true'
    )
    await expect(tabs).toHaveAttribute('value', 'security')
    await remount(page, '#tabs-vertical')
    await expect(tabs.getByRole('tab', { name: 'Security' })).toHaveAttribute(
      'aria-selected',
      'true'
    )
    await tabs.getByRole('tab', { name: 'Profile' }).click()
    expect(await value(page, '#tabs-vertical')).toBe('profile')
  })

  test('form-associated: FormData contains the selected tab and form.reset() restores it', async ({
    page,
  }) => {
    const data = await page.evaluate(async () => {
      const tabs = document.querySelector('#tabs-pill') as any
      tabs.setAttribute('name', 'period')
      const form = document.createElement('form')
      tabs.parentNode.insertBefore(form, tabs)
      form.append(tabs)
      const before = new FormData(form).get('period')
      ;(tabs.querySelectorAll('[role="tab"]')[1] as HTMLElement).click()
      const after = new FormData(form).get('period')
      form.reset()
      return { before, after, reset: new FormData(form).get('period'), value: tabs.value }
    })
    expect(data).toEqual({ before: 'Monthly', after: 'Yearly', reset: 'Monthly', value: 'Monthly' })
  })
})

test.describe('izzy-accordion', () => {
  test('single: opening one closes the others; keyboard moves between headers; disabled stays closed', async ({
    page,
  }) => {
    const acc = page.locator('#accordion-single')
    const first = acc.locator('summary').nth(0)
    const second = acc.locator('summary').nth(1)
    await expect(first).toHaveAttribute('aria-expanded', 'true')
    await second.click()
    await expect(second).toHaveAttribute('aria-expanded', 'true')
    await expect(acc.locator('details').nth(1)).toHaveAttribute('open', '')
    await expect(acc.locator('details').nth(0)).not.toHaveAttribute('open', '', { timeout: 2000 })
    await expect(first).toHaveAttribute('aria-expanded', 'false')
    await expect(acc.getByText('wire:model works directly')).toBeVisible()
    await second.focus()
    await page.keyboard.press('ArrowDown')
    await expect(acc.locator('summary').nth(2)).toBeFocused()
    await page.keyboard.press('End')
    await expect(acc.locator('summary').nth(3)).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(acc.locator('details').nth(3)).not.toHaveAttribute('open', '')
    await page.keyboard.press('Home')
    await expect(first).toBeFocused()
    await page.keyboard.press('Space')
    await expect(acc.locator('details').nth(0)).toHaveAttribute('open', '')
    await expect(acc.locator('details').nth(1)).not.toHaveAttribute('open', '', { timeout: 2000 })
  })

  test('multiple: several sections stay open; survives a remount', async ({ page }) => {
    const acc = page.locator('#accordion-multiple')
    await remount(page, '#accordion-multiple')
    await acc.locator('summary').nth(0).click()
    await acc.locator('summary').nth(1).click()
    await expect(acc.locator('details[open]')).toHaveCount(2)
    await acc.locator('summary').nth(0).click()
    await expect(acc.locator('details[open]')).toHaveCount(1, { timeout: 2000 })
  })
})

test.describe('static navigation', () => {
  test('breadcrumb and pagination markup', async ({ page }) => {
    const crumbs = page.getByRole('navigation', { name: 'Breadcrumb', exact: true })
    await expect(crumbs.locator('[aria-current="page"]')).toHaveText('Settings')
    await expect(crumbs.getByRole('link')).toHaveCount(3)
    const pagination = page.getByRole('navigation', { name: 'Pagination', exact: true })
    await expect(pagination.locator('[aria-current="page"]')).toHaveText('6')
    await expect(pagination.getByRole('link', { name: 'Page 7' })).toHaveAttribute(
      'href',
      '?sort=name&page=7'
    )
    await expect(pagination).toContainText('Showing 61–72 of 240')
    const wire = page.getByRole('navigation', { name: 'Livewire pagination' })
    await expect(wire.getByRole('button', { name: 'Page 3' })).toHaveAttribute(
      'wire:click',
      'gotoPage(3)'
    )
    await expect(page.getByRole('navigation', { name: 'Simple pagination' })).toContainText(
      'Page 3 of 9'
    )
  })
})
