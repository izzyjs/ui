import { test } from '@japa/runner'
import { render } from './helpers.js'

/**
 * Render tests: data display.
 */
test.group('render · data display', () => {
  test('avatar: initials, accessible name and status', async ({ assert }) => {
    const { $, $$ } = await render(
      `@!kore.avatar({ name: 'Ada Lovelace', status: 'online', size: 'lg', shape: 'circle' })\n@!kore.avatar()`
    )
    const avatar = $('[data-kore="avatar"]')
    assert.equal(avatar.getAttribute('role'), 'img')
    assert.equal(avatar.getAttribute('aria-label'), 'Ada Lovelace (Online)')
    assert.include(avatar.textContent, 'AL')
    assert.include(avatar.className, 'size-12')
    assert.exists($('[data-kore-part="status"]'))
    assert.equal($$('[data-kore="avatar"]')[1].getAttribute('aria-hidden'), 'true')
  })

  test('progress: determinate, indeterminate and ring', async ({ assert }) => {
    const { $ } = await render(
      `@!kore.progress({ value: 30, max: 60, label: 'Upload', showValue: true, tone: 'success' })`
    )
    const bar = $('[role="progressbar"]')
    assert.equal(bar.getAttribute('aria-valuenow'), '30')
    assert.equal(bar.getAttribute('aria-valuemax'), '60')
    assert.equal(bar.getAttribute('aria-labelledby'), $('[id$="-label"]').id)
    assert.include($('[data-kore-part="bar"]').getAttribute('style'), '50%')
    assert.include($('[data-kore="progress"]').textContent, '50%')
    const busy = await render(`@!kore.progress({ label: 'Loading' })`)
    const busyBar = busy.$('[role="progressbar"]')
    assert.equal(busyBar.getAttribute('aria-busy'), 'true')
    assert.isNull(busyBar.getAttribute('aria-valuenow'))
    assert.include(busy.$('[data-kore-part="bar"]').className, 'animate-kore-indeterminate')
    const ring = await render(`@!kore.progressRing({ value: 72, label: 'Storage', size: 'lg' })`)
    const ringEl = ring.$('[data-kore="progress-ring"]')
    assert.equal(ringEl.getAttribute('role'), 'progressbar')
    assert.equal(ringEl.getAttribute('aria-label'), 'Storage')
    assert.equal(ringEl.getAttribute('aria-valuenow'), '72')
    assert.include(ringEl.textContent, '72%')
  })

  test('skeleton, spinner and empty-state', async ({ assert }) => {
    const { $, $$ } = await render(`@!kore.skeleton({ lines: 3, label: 'Loading posts' })`)
    assert.equal($('[data-kore="skeleton"]').getAttribute('role'), 'status')
    assert.lengthOf($$('[aria-hidden="true"]'), 3)
    assert.include($('[data-kore="skeleton"]').textContent, 'Loading posts')
    const circle = await render(`@!kore.skeleton({ shape: 'circle', width: 'size-12' })`)
    assert.include(circle.$('[aria-hidden="true"]').className, 'rounded-full')
    const empty =
      await render(`@kore.emptyState({ icon: 'lucide:inbox', title: 'No messages', description: 'All caught up' })
@slot('actions')
<button>New message</button>
@end
@end`)
    assert.equal(empty.$('[data-kore="empty-state"] h3').textContent.trim(), 'No messages')
    assert.include(empty.$('[data-kore="empty-state"]').textContent, 'All caught up')
    assert.equal(empty.$('button').textContent, 'New message')
  })

  test('copy-button wraps a button in <kore-copy>', async ({ assert }) => {
    const { $ } = await render(
      `@!kore.copyButton({ value: 'pnpm add kore', iconOnly: true, label: 'Copy command' })`
    )
    const copy = $('kore-copy')
    assert.equal(copy.getAttribute('data-kore'), 'copy-button')
    assert.equal(copy.getAttribute('value'), 'pnpm add kore')
    assert.equal($('button').getAttribute('aria-label'), 'Copy command')
    assert.equal($('[data-kore-part="status"]').getAttribute('role'), 'status')
    const target = await render(`@!kore.copyButton({ target: '#token' })`)
    assert.equal(target.$('kore-copy').getAttribute('target'), '#token')
    assert.include(target.$('button').textContent, 'Copy')
  })
})
