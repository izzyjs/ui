import { test } from '@japa/runner'
import { fakeFlash, render } from './helpers.js'

/**
 * Phase B render tests: overlays & navigation.
 */
test.group('render · overlays & navigation', () => {
  test('menu family', async ({ assert }) => {
    const { $, $$ } =
      await render(`@kore.menu({ id: 'm', trigger: 'Options', label: 'Options menu', placement: 'bottom-end', 'wire:key': 'menu-1', class: 'ms-2', width: 'w-64' })
@kore.menuItem({ icon: 'lucide:pencil', shortcut: '⌘E', value: 'edit', 'wire:click': 'edit' })
Edit
@end
@kore.menuItem({ href: '/x', tone: 'danger', disabled: true })
Delete
@end
@kore.menuCheck({ value: 'grid', checked: true })
Grid
@end
@kore.menuRadioGroup({ label: 'Sort' })
@kore.menuRadio({ value: 'a', checked: true })
A
@end
@kore.menuRadio({ value: 'b' })
B
@end
@end
@!kore.menuLabel({ text: 'More' })
@!kore.menuDivider()
@kore.menuSub({ label: 'Share', icon: 'lucide:share-2' })
@kore.menuItem({ value: 'mail' })
Mail
@end
@end
@end`)
    const menu = $('kore-menu')
    assert.equal(menu.getAttribute('data-kore'), 'menu')
    assert.equal(menu.getAttribute('placement'), 'bottom-end')
    assert.equal(menu.getAttribute('wire:key'), 'menu-1')
    assert.include(menu.className, 'ms-2')
    const trigger = $('[data-kore-part="trigger"] button')
    assert.equal(trigger.id, 'm-trigger')
    assert.include(trigger.textContent, 'Options')
    const panel = $('kore-menu > [role="menu"]')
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
    assert.include(del.className, 'text-kore-danger-text')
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
    const sub = $('[data-kore-part="sub-trigger"]')
    assert.equal(sub.getAttribute('aria-haspopup'), 'menu')
    assert.equal(sub.getAttribute('aria-expanded'), 'false')
    assert.equal($('[data-kore-part="sub-panel"]').getAttribute('role'), 'menu')
    assert.equal($('[data-kore-part="sub-panel"]').getAttribute('aria-label'), 'Share')

    const custom = await render(`@kore.menu({ label: 'Account' })
@slot('trigger')
<button id="custom">Me</button>
@end
@!kore.menuItem({ value: 'x' })
@end`)
    assert.exists(custom.$('[data-kore-part="trigger"] #custom'))
    const iconOnly = await render(`@!kore.menu({ icon: 'lucide:ellipsis', label: 'More' })`)
    assert.equal(iconOnly.$('[data-kore-part="trigger"] button').getAttribute('aria-label'), 'More')
  })

  test('popover', async ({ assert }) => {
    const { $ } =
      await render(`@kore.popover({ id: 'p', title: 'Share', placement: 'top-start', 'x-ref': 'pop', width: 'w-96' })
@slot('trigger')
<button>Open</button>
@end
Body
@end`)
    const root = $('kore-popover')
    assert.equal(root.getAttribute('data-kore'), 'popover')
    assert.equal(root.getAttribute('placement'), 'top-start')
    assert.equal(root.getAttribute('x-ref'), 'pop')
    const panel = $('[data-kore-part="panel"]')
    assert.equal(panel.getAttribute('role'), 'dialog')
    assert.equal(panel.getAttribute('aria-labelledby'), 'p-title')
    assert.isTrue(panel.hasAttribute('hidden'))
    assert.include(panel.className, 'w-96')
    assert.equal($('#p-title').textContent, 'Share')
  })

  test('tooltip', async ({ assert }) => {
    const { $ } =
      await render(`@kore.tooltip({ text: 'Save', shortcut: '⌘S', placement: 'bottom', class: 'ms-1' })
<button aria-label="Save">S</button>
@end`)
    const root = $('kore-tooltip')
    assert.equal(root.getAttribute('data-kore'), 'tooltip')
    assert.equal(root.getAttribute('placement'), 'bottom')
    assert.include(root.className, 'ms-1')
    const bubble = $('[data-kore-part="bubble"]')
    assert.equal(bubble.getAttribute('role'), 'tooltip')
    assert.isTrue(bubble.hasAttribute('hidden'))
    assert.include(bubble.textContent, 'Save')
    assert.equal(bubble.querySelector('kbd').textContent, '⌘S')
  })

  test('dialog + dialog-trigger', async ({ assert }) => {
    const { $ } =
      await render(`@kore.dialog({ id: 'invite', title: 'Invite', description: 'Add people', size: 'lg', persistent: true, 'wire:ignore.self': true, class: 'gap-9' })
Body
@slot('footer')
<button>OK</button>
@end
@end
@kore.dialogTrigger({ target: 'invite', tone: 'brand', 'wire:click': 'prepare' })
Open
@end`)
    const root = $('kore-dialog')
    assert.equal(root.getAttribute('data-kore'), 'dialog')
    assert.equal(root.id, 'invite')
    assert.isTrue(root.hasAttribute('persistent'))
    assert.isTrue(root.hasAttribute('wire:ignore.self'))
    const dialog = $('dialog')
    assert.equal(dialog.getAttribute('aria-labelledby'), 'invite-title')
    assert.equal(dialog.getAttribute('aria-describedby'), 'invite-description')
    assert.include(dialog.className, 'max-w-2xl')
    assert.include($('[data-kore-part="panel"]').className, 'gap-9')
    assert.equal($('#invite-title').tagName, 'H2')
    assert.exists($('[data-kore-part="footer"] button'))
    assert.equal($('[data-kore-part="close"]').getAttribute('aria-label'), 'Close')
    const trigger = $('[data-kore="button"]')
    assert.equal(trigger.getAttribute('data-kore-open'), 'invite')
    assert.equal(trigger.getAttribute('aria-haspopup'), 'dialog')
    assert.equal(trigger.getAttribute('wire:click'), 'prepare')
    assert.equal(trigger.getAttribute('data-kore-tone'), 'brand')

    const plain =
      await render(`@kore.dialog({ id: 'x', closable: false, open: true, 'aria-label': 'Plain' })
Hi
@end`)
    assert.isNull(plain.$('[data-kore-part="close"]'))
    assert.isTrue(plain.$('kore-dialog').hasAttribute('open'))
    assert.equal(plain.$('dialog').getAttribute('aria-label'), 'Plain')
  })

  test('confirm-dialog', async ({ assert }) => {
    const { $ } = await render(
      `@!kore.confirmDialog({ id: 'del', title: 'Delete?', message: 'Gone forever', confirmLabel: 'Delete', 'wire:click': 'destroy(4)' })`
    )
    assert.equal($('kore-dialog').getAttribute('data-kore'), 'confirm-dialog')
    const dialog = $('dialog')
    assert.equal(dialog.getAttribute('role'), 'alertdialog')
    assert.equal(dialog.getAttribute('aria-labelledby'), 'del-title')
    assert.equal(dialog.getAttribute('aria-describedby'), 'del-message')
    const confirm = $('[data-kore-part="confirm"]')
    assert.equal(confirm.getAttribute('wire:click'), 'destroy(4)')
    assert.equal(confirm.getAttribute('data-kore-tone'), 'danger')
    assert.include(confirm.textContent, 'Delete')
    const cancel = $('[data-kore-part="close"]')
    assert.isTrue(cancel.hasAttribute('autofocus'))
    const slotted = await render(`@kore.confirmDialog({ id: 'c' })
@slot('confirm')
<form method="POST"><button id="own">Go</button></form>
@end
@end`)
    assert.exists(slotted.$('#own'))
    assert.isNull(slotted.$('[data-kore-part="confirm"]'))
  })

  test('toaster reads server flash toasts', async ({ assert }) => {
    const { $ } = await render(
      `@!kore.toaster({ position: 'top-center', max: 3, toasts: [{ message: 'Inline' }] })`,
      {
        flashMessages: fakeFlash({}, { 'kore.toasts': [{ message: 'Saved', tone: 'success' }] }),
      }
    )
    const root = $('kore-toaster')
    assert.equal(root.getAttribute('data-kore'), 'toaster')
    assert.equal(root.getAttribute('max'), '3')
    assert.deepEqual(JSON.parse(root.getAttribute('data-initial')), [
      { message: 'Inline' },
      { message: 'Saved', tone: 'success' },
    ])
    assert.equal($('section').getAttribute('aria-label'), 'Notifications')
    assert.equal($('[data-kore-part="list"]').getAttribute('aria-live'), 'polite')
    const template = $('template[data-kore-part="template"]')
    assert.exists(template)
    const empty = await render(`@!kore.toaster()`)
    assert.isFalse(empty.$('kore-toaster').hasAttribute('data-initial'))
  })

  test('tabs + tab-panel', async ({ assert }) => {
    const { $, $$ } =
      await render(`@kore.tabs({ id: 't', items: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B', disabled: true }, 'c'], value: 'c', name: 'tab', 'wire:model.live': 'tab', appearance: 'pill', label: 'Sections', class: 'mt-6' })
@kore.tabPanel({ value: 'a', class: 'p-2' })
PA
@end
@kore.tabPanel({ value: 'c' })
PC
@end
@end`)
    const root = $('kore-tabs')
    assert.equal(root.getAttribute('data-kore'), 'tabs')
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
    const vertical = await render(`@!kore.tabs({ items: ['x', 'y'], orientation: 'vertical' })`)
    assert.equal(vertical.$('kore-tabs').getAttribute('orientation'), 'vertical')
    assert.equal(vertical.$('[role="tablist"]').getAttribute('aria-orientation'), 'vertical')
    assert.equal(vertical.$('kore-tabs').getAttribute('value'), 'x')
  })

  test('accordion + accordion-item', async ({ assert }) => {
    const { $, $$ } =
      await render(`@kore.accordion({ type: 'multiple', appearance: 'separated', class: 'mt-4', 'wire:key': 'faq' })
@kore.accordionItem({ title: 'One', open: true, icon: 'lucide:info' })
C1
@end
@kore.accordionItem({ title: 'Two', disabled: true, description: 'More' })
C2
@end
@end`)
    const root = $('kore-accordion')
    assert.equal(root.getAttribute('data-kore'), 'accordion')
    assert.equal(root.getAttribute('type'), 'multiple')
    assert.equal(root.getAttribute('wire:key'), 'faq')
    assert.include(root.className, 'mt-4')
    const items = $$('details')
    assert.isTrue(items[0].hasAttribute('open'))
    assert.equal(items[0].querySelector('summary').getAttribute('aria-expanded'), 'true')
    assert.equal(items[1].querySelector('summary').getAttribute('aria-disabled'), 'true')
    assert.include(items[0].className, 'rounded-kore-panel')
    assert.include(items[1].textContent, 'More')
    assert.exists(items[0].querySelector('[data-kore-part="content"]'))
  })

  test('breadcrumb + breadcrumb-item', async ({ assert }) => {
    const { $, $$ } = await render(
      `@!kore.breadcrumb({ items: [{ label: 'Home', href: '/' }, { label: 'Users', href: '/users' }, { label: 'Ada' }], class: 'mb-4' })`
    )
    const nav = $('nav')
    assert.equal(nav.getAttribute('data-kore'), 'breadcrumb')
    assert.equal(nav.getAttribute('aria-label'), 'Breadcrumb')
    assert.include(nav.className, 'mb-4')
    assert.lengthOf($$('ol > li'), 3)
    assert.lengthOf($$('a'), 2)
    assert.equal($('[aria-current="page"]').textContent.trim(), 'Ada')
    const slotted = await render(`@kore.breadcrumb({ label: 'Trail' })
@!kore.breadcrumbItem({ href: '/', label: 'Root', 'wire:navigate': true })
@!kore.breadcrumbItem({ label: 'Leaf', current: true })
@end`)
    assert.equal(slotted.$('nav').getAttribute('aria-label'), 'Trail')
    assert.isTrue(slotted.$('a').hasAttribute('wire:navigate'))
    assert.equal(slotted.$('[aria-current="page"]').textContent.trim(), 'Leaf')
  })

  test('pagination', async ({ assert }) => {
    const { $, $$ } = await render(
      `@!kore.pagination({ page: 5, total: 100, perPage: 10, baseUrl: '/users?q=a', summary: true, class: 'mt-8' })`
    )
    const nav = $('nav')
    assert.equal(nav.getAttribute('data-kore'), 'pagination')
    assert.equal(nav.getAttribute('aria-label'), 'Pagination')
    assert.include(nav.className, 'mt-8')
    assert.equal($('[aria-current="page"]').textContent.trim(), '5')
    assert.equal($('[data-kore-part="previous"]').getAttribute('href'), '/users?q=a&page=4')
    assert.equal($('[data-kore-part="next"]').getAttribute('href'), '/users?q=a&page=6')
    assert.deepEqual(
      $$('ul > li')
        .map((li: any) => li.textContent.trim())
        .slice(1, -1),
      ['1', '…', '4', '5', '6', '…', '10']
    )
    assert.include(nav.textContent.replace(/\s+/g, ' '), 'Showing 41–50 of 100')

    const lucid = await render(`@!kore.pagination({ paginator: paginator })`, {
      paginator: {
        currentPage: 1,
        lastPage: 3,
        total: 30,
        perPage: 10,
        getUrl: (n: number) => `/p/${n}`,
      },
    })
    assert.equal(lucid.$('[data-kore-part="next"]').getAttribute('href'), '/p/2')
    assert.equal(lucid.$('[aria-disabled="true"]').textContent.trim(), 'Previous')

    const wire = await render(`@!kore.pagination({ page: 2, lastPage: 3, wire: 'setPage' })`)
    assert.equal(wire.$('[data-kore-part="next"]').getAttribute('wire:click'), 'setPage(3)')
    assert.equal(wire.$('button[aria-label="Page 1"]').getAttribute('wire:click'), 'setPage(1)')

    const simple = await render(`@!kore.pagination({ page: 2, lastPage: 7, simple: true })`)
    assert.include(simple.$('nav').textContent.replace(/\s+/g, ' '), 'Page 2 of 7')
  })
})
