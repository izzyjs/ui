import { expect, test } from '@playwright/test'
import { activeText, remount } from './utils.js'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.waitForFunction(() => customElements.get('izzy-menu') && (window as any).IzzyUI)
})

test.describe('izzy-menu', () => {
  test('a full-width trigger stays inside a narrow container and truncates its text', async ({
    page,
  }) => {
    const box = await page.locator('#menu-narrow').boundingBox()
    const chip = await page.locator('#menu-chip [data-izzy-part="trigger"] button').boundingBox()
    expect(chip!.x + chip!.width).toBeLessThanOrEqual(box!.x + box!.width)
    const name = page.locator('#menu-chip [data-chip-name]')
    expect(await name.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true)
  })

  test('APG menu button: open with keyboard, wrap, Home/End, disabled skipped, typeahead, Escape restores focus', async ({
    page,
  }) => {
    const trigger = page.locator('#menu-actions-trigger')
    const panel = page.locator('#menu-actions [role="menu"][data-izzy-part="panel"]')
    await expect(trigger).toHaveAttribute('aria-haspopup', 'menu')
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
    await trigger.focus()
    await page.keyboard.press('ArrowDown')
    await expect(panel).toBeVisible()
    await expect(trigger).toHaveAttribute('aria-expanded', 'true')
    await expect(page.locator('#menu-actions')).toHaveAttribute('open', '')
    expect(await activeText(page)).toContain('Edit')
    await page.keyboard.press('ArrowUp') // wraps to the last item
    expect(await activeText(page)).toContain('Delete')
    await page.keyboard.press('Home')
    expect(await activeText(page)).toContain('Edit')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown') // skips the disabled "Archive"
    expect(await activeText(page)).toContain('Share')
    await page.keyboard.press('End')
    expect(await activeText(page)).toContain('Delete')
    await page.keyboard.press('d') // typeahead → Duplicate (wraps, then next "D…" after Delete)
    expect(await activeText(page)).toContain('Duplicate')
    await page.keyboard.press('Escape')
    await expect(panel).toBeHidden()
    await expect(trigger).toBeFocused()
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
    await page.keyboard.press('ArrowUp') // opens on the last item
    expect(await activeText(page)).toContain('Delete')
    await page.keyboard.press('Tab')
    await expect(panel).toBeHidden()
  })

  test('activating an item dispatches izzy:select and closes; submenus open with ArrowRight and close with ArrowLeft', async ({
    page,
  }) => {
    await page.locator('#menu-actions-trigger').click()
    await page.getByRole('menuitem', { name: 'Duplicate' }).click()
    await expect(page.locator('#menu-output')).toHaveText('duplicate')
    await expect(page.locator('#menu-actions-trigger')).toBeFocused()

    await page.keyboard.press('Enter')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    expect(await activeText(page)).toContain('Share')
    const share = page.getByRole('menuitem', { name: 'Share' })
    await expect(share).toHaveAttribute('aria-haspopup', 'menu')
    await page.keyboard.press('ArrowRight')
    await expect(share).toHaveAttribute('aria-expanded', 'true')
    await expect(page.getByRole('menu', { name: 'Share' })).toBeVisible()
    expect(await activeText(page)).toContain('Email link')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowRight') // nested "Export as"
    expect(await activeText(page)).toBe('PDF')
    await page.keyboard.press('ArrowLeft')
    expect(await activeText(page)).toContain('Export as')
    await page.keyboard.press('ArrowLeft')
    await expect(share).toBeFocused()
    await expect(page.getByRole('menu', { name: 'Share' })).toBeHidden()
    await page.keyboard.press('Enter') // Enter on a submenu trigger opens it
    expect(await activeText(page)).toContain('Email link')
    await page.keyboard.press('Enter')
    await expect(page.locator('#menu-output')).toHaveText('email')
    await expect(page.locator('#menu-actions [data-izzy-part="panel"]')).toBeHidden()
  })

  test('menuitemcheckbox / menuitemradio toggle aria-checked and keep the menu open; outside click closes', async ({
    page,
  }) => {
    await page.locator('#menu-view [data-izzy-part="trigger"] button').click()
    const sidebar = page.getByRole('menuitemcheckbox', { name: 'Sidebar' })
    await expect(sidebar).toHaveAttribute('aria-checked', 'false')
    await sidebar.click()
    await expect(sidebar).toHaveAttribute('aria-checked', 'true')
    await expect(page.locator('#menu-output')).toHaveText('sidebar ✓')
    await page.keyboard.press('Space')
    await expect(sidebar).toHaveAttribute('aria-checked', 'false')
    await page.getByRole('menuitemradio', { name: 'Compact' }).click()
    await expect(page.getByRole('menuitemradio', { name: 'Compact' })).toHaveAttribute(
      'aria-checked',
      'true'
    )
    await expect(page.getByRole('menuitemradio', { name: 'Comfortable' })).toHaveAttribute(
      'aria-checked',
      'false'
    )
    await expect(page.getByRole('menu', { name: 'View options' })).toBeVisible()
    await page.mouse.click(5, 300)
    await expect(page.getByRole('menu', { name: 'View options' })).toBeHidden()
  })

  test('open attribute reflects state and survives a simulated morph', async ({ page }) => {
    await page.evaluate(() => document.querySelector('#menu-view')!.setAttribute('open', ''))
    await expect(page.getByRole('menu', { name: 'View options' })).toBeVisible()
    await page.evaluate(() => document.querySelector('#menu-view')!.removeAttribute('open'))
    await expect(page.getByRole('menu', { name: 'View options' })).toBeHidden()
    await remount(page, '#menu-view')
    await page.locator('#menu-view [data-izzy-part="trigger"] button').click()
    await expect(page.getByRole('menu', { name: 'View options' })).toBeVisible()
  })
})

test.describe('izzy-popover & izzy-tooltip', () => {
  test('popover: focus moves inside, Escape closes and restores focus, outside click closes', async ({
    page,
  }) => {
    const trigger = page.locator('#popover-demo [data-izzy-part="trigger"] button')
    await trigger.click()
    const panel = page.getByRole('dialog', { name: 'Share this document' })
    await expect(panel).toBeVisible()
    await expect(trigger).toHaveAttribute('aria-expanded', 'true')
    await expect(panel.getByRole('textbox')).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(panel).toBeHidden()
    await expect(trigger).toBeFocused()
    await trigger.click()
    await expect(panel).toBeVisible()
    await page.mouse.click(5, 5)
    await expect(panel).toBeHidden()
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
  })

  test('tooltip: hover with delay, focus, Escape, aria-describedby', async ({ page }) => {
    const button = page.locator('#tooltip-save').getByRole('button', { name: 'Save', exact: true })
    const bubble = page.locator('#tooltip-save [role="tooltip"]')
    const id = await bubble.getAttribute('id')
    await expect(button).toHaveAttribute('aria-describedby', id!)
    await button.hover()
    await expect(bubble).toBeVisible()
    await expect(button).toHaveAccessibleDescription('Save changes ⌘S')
    await page.mouse.move(0, 0)
    await expect(bubble).toBeHidden()
    await button.focus()
    await expect(bubble).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(bubble).toBeHidden()
  })
})

test.describe('izzy-dialog', () => {
  test('opens from a trigger, traps focus (showModal), Escape closes and restores focus, scroll lock', async ({
    page,
  }) => {
    const trigger = page.locator('[data-izzy-open="dialog-demo"]')
    await trigger.click()
    const dialog = page.getByRole('dialog', { name: 'Invite people' })
    await expect(dialog).toBeVisible()
    await expect(page.locator('#dialog-demo')).toHaveAttribute('open', '')
    await expect(page.locator('#invite-email')).toBeFocused()
    expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('hidden')
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(trigger).toBeFocused()
    await expect(page.locator('#dialog-demo')).not.toHaveAttribute('open', '')
    expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('')
  })

  test('backdrop click closes; close buttons and data-izzy-close close; izzy:open / izzy:close events', async ({
    page,
  }) => {
    await page.evaluate(() => {
      ;(window as any).__dialogEvents = []
      for (const type of ['izzy:open', 'izzy:close'])
        document.addEventListener(type, (event) =>
          (window as any).__dialogEvents.push(type + ':' + (event.target as HTMLElement).id)
        )
    })
    await page.locator('[data-izzy-open="dialog-demo"]').click()
    await page.mouse.click(10, 450)
    await expect(page.getByRole('dialog', { name: 'Invite people' })).toBeHidden()
    await page.locator('[data-izzy-open="dialog-demo"]').click()
    await page
      .getByRole('dialog', { name: 'Invite people' })
      .getByRole('button', { name: 'Close', exact: true })
      .click()
    await expect(page.getByRole('dialog', { name: 'Invite people' })).toBeHidden()
    await page.locator('[data-izzy-open="dialog-demo"]').click()
    await page.getByRole('button', { name: 'Send invites' }).click()
    await expect(page.getByRole('dialog', { name: 'Invite people' })).toBeHidden()
    expect(await page.evaluate(() => (window as any).__dialogEvents)).toEqual([
      'izzy:open:dialog-demo',
      'izzy:close:dialog-demo',
      'izzy:open:dialog-demo',
      'izzy:close:dialog-demo',
      'izzy:open:dialog-demo',
      'izzy:close:dialog-demo',
    ])
  })

  test('persistent dialogs ignore Escape and backdrop clicks', async ({ page }) => {
    await page.locator('[data-izzy-open="dialog-persistent"]').click()
    const dialog = page.getByRole('dialog', { name: 'Unsaved changes' })
    await page.keyboard.press('Escape')
    await page.mouse.click(10, 450)
    await expect(dialog).toBeVisible()
    await dialog.getByRole('button', { name: 'Got it' }).click()
    await expect(dialog).toBeHidden()
  })

  test('IzzyUI.dialog.open/close, window events and the open attribute', async ({ page }) => {
    await page.evaluate(() => (window as any).IzzyUI.dialog.open('dialog-sm'))
    const dialog = page.getByRole('dialog', { name: 'Opened from JavaScript' })
    await expect(dialog).toBeVisible()
    await page.evaluate(() => (window as any).IzzyUI.dialog.close('dialog-sm'))
    await expect(dialog).toBeHidden()
    await page.evaluate(() =>
      window.dispatchEvent(new CustomEvent('izzy:dialog-open', { detail: { id: 'dialog-sm' } }))
    )
    await expect(dialog).toBeVisible()
    await page.evaluate(() =>
      window.dispatchEvent(new CustomEvent('izzy:dialog-close', { detail: { id: 'dialog-sm' } }))
    )
    await expect(dialog).toBeHidden()
    await page.evaluate(() => document.getElementById('dialog-sm')!.setAttribute('open', ''))
    await expect(dialog).toBeVisible()
    await page.evaluate(() => document.getElementById('dialog-sm')!.removeAttribute('open'))
    await expect(dialog).toBeHidden()
  })

  test('confirm dialog: alertdialog, cancel is focused, confirm runs its handler and closes; survives remount', async ({
    page,
  }) => {
    await remount(page, '#confirm-delete')
    await page.locator('[data-izzy-open="confirm-delete"]').click()
    const dialog = page.getByRole('alertdialog')
    await expect(dialog).toBeVisible()
    await expect(dialog).toHaveAccessibleName('Delete “Website redesign”?')
    await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused()
    await dialog.getByRole('button', { name: 'Delete project' }).click()
    await expect(page.locator('#confirm-output')).toHaveText('confirmed')
    await expect(dialog).toBeHidden()
    await expect(page.locator('[data-izzy-open="confirm-delete"]')).toBeFocused()
  })
})

test.describe('izzy-toaster', () => {
  test('server flash toast is shown on load; IzzyUI.toast adds toasts with tone/title; close button dismisses', async ({
    page,
  }) => {
    const list = page.locator('izzy-toaster [data-izzy-part="list"]')
    await expect(list.getByText('Welcome back! Your workspace is ready.')).toBeVisible()
    await page.evaluate(() =>
      (window as any).IzzyUI.toast('Profile updated', {
        tone: 'success',
        title: 'Saved',
        duration: 0,
      })
    )
    const toast = list.locator('[data-izzy-part="toast"]', { hasText: 'Profile updated' })
    await expect(toast).toBeVisible()
    await expect(toast).toHaveAttribute('data-tone', 'success')
    await expect(toast).toHaveAttribute('role', 'status')
    await expect(toast.locator('[data-izzy-part="title"]')).toHaveText('Saved')
    await expect(toast.locator('[data-izzy-tone-icon]')).toHaveCount(1)
    await toast.getByRole('button', { name: 'Dismiss notification' }).click()
    await expect(toast).toHaveCount(0)
  })

  test('izzy:toast window events (Livewire / Alpine), danger uses role=alert, auto-dismiss pauses on hover', async ({
    page,
  }) => {
    await page.evaluate(() =>
      window.dispatchEvent(
        new CustomEvent('izzy:toast', {
          detail: { message: 'Could not save', tone: 'danger', duration: 600 },
        })
      )
    )
    const toast = page.locator('[data-izzy-part="toast"]', { hasText: 'Could not save' })
    await expect(toast).toHaveAttribute('role', 'alert')
    await toast.hover()
    await page.waitForTimeout(900)
    await expect(toast).toBeVisible()
    await page.mouse.move(5, 5)
    await expect(toast).toHaveCount(0, { timeout: 3000 })
    await page.locator('#toaster').scrollIntoViewIfNeeded()
    await page.getByRole('button', { name: 'Alpine $dispatch' }).click()
    await expect(
      page.locator('[data-izzy-part="toast"]', { hasText: 'Dispatched from Alpine' })
    ).toBeVisible()
  })

  test('keeps at most 5 toasts and survives a remount', async ({ page }) => {
    await remount(page, 'izzy-toaster')
    await page.evaluate(() => {
      for (let i = 1; i <= 7; i++) (window as any).IzzyUI.toast('Toast ' + i, { duration: 0 })
    })
    await expect(page.locator('[data-izzy-part="toast"]:not([data-izzy-leaving])')).toHaveCount(5)
    await expect(page.locator('[data-izzy-part="toast"]', { hasText: 'Toast 7' })).toBeVisible()
    await expect(page.locator('[data-izzy-part="toast"]', { hasText: 'Toast 2' })).toHaveCount(0)
    // the server flash toast is not shown twice after the remount
    await expect(page.getByText('Welcome back! Your workspace is ready.')).toHaveCount(0)
  })
})
