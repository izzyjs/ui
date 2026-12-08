import { test } from '@japa/runner'
import { render } from './helpers.js'

/**
 * Render tests: data display.
 */
test.group('render · data display', () => {
  test('avatar: initials, accessible name and status', async ({ assert }) => {
    const { $, $$ } = await render(
      `@!izzy.avatar({ name: 'Ada Lovelace', status: 'online', size: 'lg', shape: 'circle' })\n@!izzy.avatar()`
    )
    const avatar = $('[data-izzy="avatar"]')
    assert.equal(avatar.getAttribute('role'), 'img')
    assert.equal(avatar.getAttribute('aria-label'), 'Ada Lovelace (Online)')
    assert.include(avatar.textContent, 'AL')
    assert.include(avatar.className, 'size-12')
    assert.exists($('[data-izzy-part="status"]'))
    assert.equal($$('[data-izzy="avatar"]')[1].getAttribute('aria-hidden'), 'true')
  })

  test('progress: determinate, indeterminate and ring', async ({ assert }) => {
    const { $ } = await render(
      `@!izzy.progress({ value: 30, max: 60, label: 'Upload', showValue: true, tone: 'success' })`
    )
    const bar = $('[role="progressbar"]')
    assert.equal(bar.getAttribute('aria-valuenow'), '30')
    assert.equal(bar.getAttribute('aria-valuemax'), '60')
    assert.equal(bar.getAttribute('aria-labelledby'), $('[id$="-label"]').id)
    assert.include($('[data-izzy-part="bar"]').getAttribute('style'), '50%')
    assert.include($('[data-izzy="progress"]').textContent, '50%')
    const busy = await render(`@!izzy.progress({ label: 'Loading' })`)
    const busyBar = busy.$('[role="progressbar"]')
    assert.equal(busyBar.getAttribute('aria-busy'), 'true')
    assert.isNull(busyBar.getAttribute('aria-valuenow'))
    assert.include(busy.$('[data-izzy-part="bar"]').className, 'animate-izzy-indeterminate')
    const ring = await render(`@!izzy.progressRing({ value: 72, label: 'Storage', size: 'lg' })`)
    const ringEl = ring.$('[data-izzy="progress-ring"]')
    assert.equal(ringEl.getAttribute('role'), 'progressbar')
    assert.equal(ringEl.getAttribute('aria-label'), 'Storage')
    assert.equal(ringEl.getAttribute('aria-valuenow'), '72')
    assert.include(ringEl.textContent, '72%')
  })

  test('skeleton, spinner and empty-state', async ({ assert }) => {
    const { $, $$ } = await render(`@!izzy.skeleton({ lines: 3, label: 'Loading posts' })`)
    assert.equal($('[data-izzy="skeleton"]').getAttribute('role'), 'status')
    assert.lengthOf($$('[aria-hidden="true"]'), 3)
    assert.include($('[data-izzy="skeleton"]').textContent, 'Loading posts')
    const circle = await render(`@!izzy.skeleton({ shape: 'circle', width: 'size-12' })`)
    assert.include(circle.$('[aria-hidden="true"]').className, 'rounded-full')
    const empty =
      await render(`@izzy.emptyState({ icon: 'lucide:inbox', title: 'No messages', description: 'All caught up' })
@slot('actions')
<button>New message</button>
@end
@end`)
    assert.equal(empty.$('[data-izzy="empty-state"] h3').textContent.trim(), 'No messages')
    assert.include(empty.$('[data-izzy="empty-state"]').textContent, 'All caught up')
    assert.equal(empty.$('button').textContent, 'New message')
  })

  test('copy-button wraps a button in <izzy-copy>', async ({ assert }) => {
    const { $ } = await render(
      `@!izzy.copyButton({ value: 'pnpm add izzy', iconOnly: true, label: 'Copy command' })`
    )
    const copy = $('izzy-copy')
    assert.equal(copy.getAttribute('data-izzy'), 'copy-button')
    assert.equal(copy.getAttribute('value'), 'pnpm add izzy')
    assert.equal($('button').getAttribute('aria-label'), 'Copy command')
    assert.equal($('[data-izzy-part="status"]').getAttribute('role'), 'status')
    const target = await render(`@!izzy.copyButton({ target: '#token' })`)
    assert.equal(target.$('izzy-copy').getAttribute('target'), '#token')
    assert.include(target.$('button').textContent, 'Copy')
  })
})
