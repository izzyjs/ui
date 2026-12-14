import { test } from '@japa/runner'
import { fakeFlash, render } from './helpers.js'

/**
 * Phase B render tests: overlays & navigation.
 */
test.group('render · overlays & navigation', () => {
  test('menu family', async ({ assert }) => {
    const { $, $$ } =
      await render(`@ui.menu({ id: 'm', trigger: 'Options', label: 'Options menu', placement: 'bottom-end', 'wire:key': 'menu-1', class: 'ms-2', width: 'w-64' })
@ui.menu.item({ icon: 'lucide:pencil', shortcut: '⌘E', value: 'edit', 'wire:click': 'edit' })
Edit
@end
@ui.menu.item({ href: '/x', tone: 'danger', disabled: true })
Delete
@end
@ui.menu.check({ value: 'grid', checked: true })
Grid
@end
@ui.menu.radioGroup({ label: 'Sort' })
@ui.menu.radio({ value: 'a', checked: true })
A
@end
@ui.menu.radio({ value: 'b' })
B
@end
@end
@!ui.menu.label({ text: 'More' })
@!ui.menu.divider()
@ui.menu.sub({ label: 'Share', icon: 'lucide:share-2' })
@ui.menu.item({ value: 'mail' })
Mail
@end
@end
@end`)
    const menu = $('izzy-menu')
    assert.equal(menu.getAttribute('data-izzy'), 'menu')
    assert.equal(menu.getAttribute('placement'), 'bottom-end')
    assert.equal(menu.getAttribute('wire:key'), 'menu-1')
    assert.include(menu.className, 'ms-2')
    assert.include(menu.className, 'max-w-full')
    assert.include($('[data-izzy-part="trigger"]').className, 'max-w-full')
    const trigger = $('[data-izzy-part="trigger"] button')
    assert.equal(trigger.id, 'm-trigger')
    assert.include(trigger.textContent, 'Options')
    const panel = $('izzy-menu > [role="menu"]')
    assert.isTrue(panel.hasAttribute('hidden'))
    assert.equal(panel.getAttribute('aria-label'), 'Options menu')
    assert.include(panel.className, 'w-64')
    const edit = $('[role="menuitem"][data-value="edit"]')
    assert.equal(edit.getAttribute('tabindex'), '-1')
    assert.equal(edit.getAttribute('wire:click'), 'edit')
    assert.equal(edit.querySelector('kbd').textContent, '⌘E')
    const del = $('a[role="menuitem"]')
    assert.equal(del.getAttribute('aria-disabled'), 'true')
    assert.isFalse(del.hasAttribute('href'))
    assert.include(del.className, 'text-izzy-danger-text')
    assert.equal($('[role="menuitemcheckbox"]').getAttribute('aria-checked'), 'true')
    const group = $('[role="group"]')
    assert.equal(
      group.getAttribute('aria-labelledby'),
      group.querySelector('[role="presentation"]').id
    )
    assert.deepEqual(
      $$('[role="menuitemradio"]').map((radio: any) => radio.getAttribute('aria-checked')),
      ['true', 'false']
    )
    assert.exists($('[role="separator"]'))
    const sub = $('[data-izzy-part="sub-trigger"]')
    assert.equal(sub.getAttribute('aria-haspopup'), 'menu')
    assert.equal(sub.getAttribute('aria-expanded'), 'false')
    assert.equal($('[data-izzy-part="sub-panel"]').getAttribute('role'), 'menu')
    assert.equal($('[data-izzy-part="sub-panel"]').getAttribute('aria-label'), 'Share')

    const custom = await render(`@ui.menu({ label: 'Account' })
@slot('trigger')
<button id="custom">Me</button>
@end
@!ui.menu.item({ value: 'x' })
@end`)
    assert.exists(custom.$('[data-izzy-part="trigger"] #custom'))
    const iconOnly = await render(`@!ui.menu({ icon: 'lucide:ellipsis', label: 'More' })`)
    assert.equal(iconOnly.$('[data-izzy-part="trigger"] button').getAttribute('aria-label'), 'More')
  })

  test('popover', async ({ assert }) => {
    const { $ } =
      await render(`@ui.popover({ id: 'p', title: 'Share', placement: 'top-start', 'x-ref': 'pop', width: 'w-96' })
@slot('trigger')
<button>Open</button>
@end
Body
@end`)
    const root = $('izzy-popover')
    assert.equal(root.getAttribute('data-izzy'), 'popover')
    assert.equal(root.getAttribute('placement'), 'top-start')
    assert.equal(root.getAttribute('x-ref'), 'pop')
    const panel = $('[data-izzy-part="panel"]')
    assert.equal(panel.getAttribute('role'), 'dialog')
    assert.equal(panel.getAttribute('aria-labelledby'), 'p-title')
    assert.isTrue(panel.hasAttribute('hidden'))
    assert.include(panel.className, 'w-96')
    assert.equal($('#p-title').textContent, 'Share')
  })

  test('tooltip', async ({ assert }) => {
    const { $ } =
      await render(`@ui.tooltip({ text: 'Save', shortcut: '⌘S', placement: 'bottom', class: 'ms-1' })
<button aria-label="Save">S</button>
@end`)
    const root = $('izzy-tooltip')
    assert.equal(root.getAttribute('data-izzy'), 'tooltip')
    assert.equal(root.getAttribute('placement'), 'bottom')
    assert.include(root.className, 'ms-1')
    const bubble = $('[data-izzy-part="bubble"]')
    assert.equal(bubble.getAttribute('role'), 'tooltip')
    assert.isTrue(bubble.hasAttribute('hidden'))
    assert.include(bubble.textContent, 'Save')
    assert.equal(bubble.querySelector('kbd').textContent, '⌘S')
  })

  test('dialog + dialog-trigger', async ({ assert }) => {
    const { $ } =
      await render(`@ui.dialog({ id: 'invite', title: 'Invite', description: 'Add people', size: 'lg', persistent: true, 'wire:ignore.self': true, class: 'gap-9' })
Body
@slot('footer')
<button>OK</button>
@end
@end
@ui.dialog.trigger({ target: 'invite', tone: 'brand', 'wire:click': 'prepare' })
Open
@end`)
    const root = $('izzy-dialog')
    assert.equal(root.getAttribute('data-izzy'), 'dialog')
    assert.equal(root.id, 'invite')
    assert.isTrue(root.hasAttribute('persistent'))
    assert.isTrue(root.hasAttribute('wire:ignore.self'))
    const dialog = $('dialog')
    assert.equal(dialog.getAttribute('aria-labelledby'), 'invite-title')
    assert.equal(dialog.getAttribute('aria-describedby'), 'invite-description')
    assert.include(dialog.className, 'max-w-2xl')
    assert.include($('[data-izzy-part="panel"]').className, 'gap-9')
    assert.equal($('#invite-title').tagName, 'H2')
    assert.exists($('[data-izzy-part="footer"] button'))
    assert.equal($('[data-izzy-part="close"]').getAttribute('aria-label'), 'Close')
    const trigger = $('[data-izzy="button"]')
    assert.equal(trigger.getAttribute('data-izzy-open'), 'invite')
    assert.equal(trigger.getAttribute('aria-haspopup'), 'dialog')
    assert.equal(trigger.getAttribute('wire:click'), 'prepare')
    assert.equal(trigger.getAttribute('data-izzy-tone'), 'brand')

    const plain =
      await render(`@ui.dialog({ id: 'x', closable: false, open: true, 'aria-label': 'Plain' })
Hi
@end`)
    assert.isNull(plain.$('[data-izzy-part="close"]'))
    assert.isTrue(plain.$('izzy-dialog').hasAttribute('open'))
    assert.equal(plain.$('dialog').getAttribute('aria-label'), 'Plain')
  })

  test('confirm-dialog', async ({ assert }) => {
    const { $ } = await render(
      `@!ui.confirmDialog({ id: 'del', title: 'Delete?', message: 'Gone forever', confirmLabel: 'Delete', 'wire:click': 'destroy(4)' })`
    )
    assert.equal($('izzy-dialog').getAttribute('data-izzy'), 'confirm-dialog')
    const dialog = $('dialog')
    assert.equal(dialog.getAttribute('role'), 'alertdialog')
    assert.equal(dialog.getAttribute('aria-labelledby'), 'del-title')
    assert.equal(dialog.getAttribute('aria-describedby'), 'del-message')
    const confirm = $('[data-izzy-part="confirm"]')
    assert.equal(confirm.getAttribute('wire:click'), 'destroy(4)')
    assert.equal(confirm.getAttribute('data-izzy-tone'), 'danger')
    assert.include(confirm.textContent, 'Delete')
    const cancel = $('[data-izzy-part="close"]')
    assert.isTrue(cancel.hasAttribute('autofocus'))
    const slotted = await render(`@ui.confirmDialog({ id: 'c' })
@slot('confirm')
<form method="POST"><button id="own">Go</button></form>
@end
@end`)
    assert.exists(slotted.$('#own'))
    assert.isNull(slotted.$('[data-izzy-part="confirm"]'))
  })

  test('toaster reads server flash toasts', async ({ assert }) => {
    const { $ } = await render(
      `@!ui.toaster({ position: 'top-center', max: 3, toasts: [{ message: 'Inline' }] })`,
      {
        flashMessages: fakeFlash({}, { 'izzy.toasts': [{ message: 'Saved', tone: 'success' }] }),
      }
    )
    const root = $('izzy-toaster')
    assert.equal(root.getAttribute('data-izzy'), 'toaster')
    assert.equal(root.getAttribute('max'), '3')
    assert.deepEqual(JSON.parse(root.getAttribute('data-initial')), [
      { message: 'Inline' },
      { message: 'Saved', tone: 'success' },
    ])
    assert.equal($('section').getAttribute('aria-label'), 'Notifications')
    assert.equal($('[data-izzy-part="list"]').getAttribute('aria-live'), 'polite')
    const template = $('template[data-izzy-part="template"]')
    assert.exists(template)
    const empty = await render(`@!ui.toaster()`)
    assert.isFalse(empty.$('izzy-toaster').hasAttribute('data-initial'))
  })

  test('tabs + tab-panel', async ({ assert }) => {
    const { $, $$ } =
      await render(`@ui.tabs({ id: 't', items: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B', disabled: true }, 'c'], value: 'c', name: 'tab', 'wire:model.live': 'tab', appearance: 'pill', label: 'Sections', class: 'mt-6' })
@ui.tabs.panel({ value: 'a', class: 'p-2' })
PA
@end
@ui.tabs.panel({ value: 'c' })
PC
@end
@end`)
    const root = $('izzy-tabs')
    assert.equal(root.getAttribute('data-izzy'), 'tabs')
    assert.equal(root.getAttribute('value'), 'c')
    assert.equal(root.getAttribute('name'), 'tab')
    assert.equal(root.getAttribute('wire:model.live'), 'tab')
    assert.include(root.className, 'mt-6')
    assert.equal($('[role="tablist"]').getAttribute('aria-label'), 'Sections')
    const tabs = $$('[role="tab"]')
    assert.deepEqual(
      tabs.map((tab: any) => tab.getAttribute('aria-selected')),
      ['false', 'false', 'true']
    )
    assert.deepEqual(
      tabs.map((tab: any) => tab.getAttribute('tabindex')),
      ['-1', '-1', '0']
    )
    assert.equal(tabs[1].getAttribute('aria-disabled'), 'true')
    assert.equal(tabs[0].getAttribute('aria-controls'), 't-panel-a')
    const panelA = $('#t-panel-a')
    assert.equal(panelA.getAttribute('role'), 'tabpanel')
    assert.equal(panelA.getAttribute('aria-labelledby'), 't-tab-a')
    assert.isTrue(panelA.hasAttribute('hidden'))
    assert.include(panelA.className, 'p-2')
    assert.isFalse($('#t-panel-c').hasAttribute('hidden'))
    const vertical = await render(`@!ui.tabs({ items: ['x', 'y'], orientation: 'vertical' })`)
    assert.equal(vertical.$('izzy-tabs').getAttribute('orientation'), 'vertical')
    assert.equal(vertical.$('[role="tablist"]').getAttribute('aria-orientation'), 'vertical')
    assert.equal(vertical.$('izzy-tabs').getAttribute('value'), 'x')
  })

  test('accordion + accordion-item', async ({ assert }) => {
    const { $, $$ } =
      await render(`@ui.accordion({ type: 'multiple', appearance: 'separated', class: 'mt-4', 'wire:key': 'faq' })
@ui.accordion.item({ title: 'One', open: true, icon: 'lucide:info' })
C1
@end
@ui.accordion.item({ title: 'Two', disabled: true, description: 'More' })
C2
@end
@end`)
    const root = $('izzy-accordion')
    assert.equal(root.getAttribute('data-izzy'), 'accordion')
    assert.equal(root.getAttribute('type'), 'multiple')
    assert.equal(root.getAttribute('wire:key'), 'faq')
    assert.include(root.className, 'mt-4')
    const items = $$('details')
    assert.isTrue(items[0].hasAttribute('open'))
    assert.equal(items[0].querySelector('summary').getAttribute('aria-expanded'), 'true')
    assert.equal(items[1].querySelector('summary').getAttribute('aria-disabled'), 'true')
    assert.include(items[0].className, 'rounded-izzy-panel')
    assert.include(items[1].textContent, 'More')
    assert.exists(items[0].querySelector('[data-izzy-part="content"]'))
  })

  test('breadcrumb + breadcrumb-item', async ({ assert }) => {
    const { $, $$ } = await render(
      `@!ui.breadcrumb({ items: [{ label: 'Home', href: '/' }, { label: 'Users', href: '/users' }, { label: 'Ada' }], class: 'mb-4' })`
    )
    const nav = $('nav')
    assert.equal(nav.getAttribute('data-izzy'), 'breadcrumb')
    assert.equal(nav.getAttribute('aria-label'), 'Breadcrumb')
    assert.include(nav.className, 'mb-4')
    assert.lengthOf($$('ol > li'), 3)
    assert.lengthOf($$('a'), 2)
    assert.equal($('[aria-current="page"]').textContent.trim(), 'Ada')
    const slotted = await render(`@ui.breadcrumb({ label: 'Trail' })
@!ui.breadcrumb.item({ href: '/', label: 'Root', 'wire:navigate': true })
@!ui.breadcrumb.item({ label: 'Leaf', current: true })
@end`)
    assert.equal(slotted.$('nav').getAttribute('aria-label'), 'Trail')
    assert.isTrue(slotted.$('a').hasAttribute('wire:navigate'))
    assert.equal(slotted.$('[aria-current="page"]').textContent.trim(), 'Leaf')
  })

  test('pagination', async ({ assert }) => {
    const { $, $$ } = await render(
      `@!ui.pagination({ page: 5, total: 100, perPage: 10, baseUrl: '/users?q=a', summary: true, class: 'mt-8' })`
    )
    const nav = $('nav')
    assert.equal(nav.getAttribute('data-izzy'), 'pagination')
    assert.equal(nav.getAttribute('aria-label'), 'Pagination')
    assert.include(nav.className, 'mt-8')
    assert.equal($('[aria-current="page"]').textContent.trim(), '5')
    assert.equal($('[data-izzy-part="previous"]').getAttribute('href'), '/users?q=a&page=4')
    assert.equal($('[data-izzy-part="next"]').getAttribute('href'), '/users?q=a&page=6')
    assert.deepEqual(
      $$('ul > li')
        .map((li: any) => li.textContent.trim())
        .slice(1, -1),
      ['1', '…', '4', '5', '6', '…', '10']
    )
    assert.include(nav.textContent.replace(/\s+/g, ' '), 'Showing 41–50 of 100')

    const lucid = await render(`@!ui.pagination({ paginator: paginator })`, {
      paginator: {
        currentPage: 1,
        lastPage: 3,
        total: 30,
        perPage: 10,
        getUrl: (n: number) => `/p/${n}`,
      },
    })
    assert.equal(lucid.$('[data-izzy-part="next"]').getAttribute('href'), '/p/2')
    assert.equal(lucid.$('[aria-disabled="true"]').textContent.trim(), 'Previous')

    const wire = await render(`@!ui.pagination({ page: 2, lastPage: 3, wire: 'setPage' })`)
    assert.equal(wire.$('[data-izzy-part="next"]').getAttribute('wire:click'), 'setPage(3)')
    assert.equal(wire.$('button[aria-label="Page 1"]').getAttribute('wire:click'), 'setPage(1)')

    const simple = await render(`@!ui.pagination({ page: 2, lastPage: 7, simple: true })`)
    assert.include(simple.$('nav').textContent.replace(/\s+/g, ' '), 'Page 2 of 7')
  })
})
