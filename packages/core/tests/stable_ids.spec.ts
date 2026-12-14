import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { test } from '@japa/runner'
import { parseHTML } from 'linkedom'
import { createEdge, fakeFlash, render } from './helpers.js'

/**
 * Livewire matches elements by id when they have no wire:key, so a component must get the same id on every
 * render of the same template, or each update replaces it.
 */
const views = fileURLToPath(new URL('./.views/', import.meta.url))

function fixture(name: string, source: string) {
  mkdirSync(views, { recursive: true })
  writeFileSync(views + name + '.edge', source)
}

async function ids(view: string, state: Record<string, unknown> = {}) {
  const edge = createEdge()
  const renderer = edge.createRenderer()
  renderer.share({ flashMessages: fakeFlash() })
  const html = await renderer.render(view, state)
  const { document } = parseHTML(`<!doctype html><html><body>${html}</body></html>`)
  return Array.from(document.querySelectorAll('[data-izzy] [id], [data-izzy][id]')).map(
    (el: any) => el.id as string
  )
}

test.group('ids · stable across renders', () => {
  test('the same template gives the same ids on every render', async ({ assert }) => {
    fixture(
      'stable_ids_form',
      `@!ui.input({ label: 'Title', name: 'title' })
@!ui.textarea({ label: 'Body', name: 'body' })
@!ui.switch({ label: 'Mine', name: 'mine' })
@each(row in rows)
  @!ui.checkbox({ label: row })
@end`
    )
    const first = await ids('stable_ids_form', { rows: ['a', 'b', 'c'] })
    const second = await ids('stable_ids_form', { rows: ['a', 'b', 'c'] })
    assert.isAbove(first.length, 5)
    assert.deepEqual(second, first)

    const checkboxes = first.filter(
      (id) => id.startsWith('izzy-checkbox-') && !/-(hint|error)$/.test(id)
    )
    assert.lengthOf(new Set(checkboxes), 3)
    assert.match(checkboxes[1], /-2$/)
  })

  test('the field is labelled by its stable id', async ({ assert }) => {
    fixture('stable_ids_label', `@!ui.input({ label: 'Email', name: 'email' })`)
    const edge = createEdge()
    const renderer = edge.createRenderer()
    renderer.share({ flashMessages: fakeFlash() })
    const html = await renderer.render('stable_ids_label')
    const { document } = parseHTML(`<!doctype html><html><body>${html}</body></html>`)
    const input = document.querySelector('input') as any
    assert.match(input.id, /^izzy-input-[0-9a-f]{6}$/)
    assert.equal(document.querySelector('label')!.getAttribute('for'), input.id)
    assert.equal(html, await renderer.render('stable_ids_label'))
  })

  test('an explicit id still wins', async ({ assert }) => {
    const { $ } = await render(`@!ui.input({ id: 'deal-title', label: 'Title', name: 'title' })`)
    assert.equal($('input').id, 'deal-title')
  })
})

test.group('ids · overlay panels', () => {
  test('menus, submenus, popovers and tooltips render their panel ids', async ({ assert }) => {
    fixture(
      'stable_ids_overlays',
      `@ui.menu({ id: 'row-menu' })
  @!ui.menu.item({ label: 'Edit' })
  @ui.menu.sub({ label: 'Share' })
    @!ui.menu.item({ label: 'Email' })
  @end
@end
@ui.popover({ id: 'help' })
  Help
@end
@ui.tooltip({ text: 'Save' })
  <button>Save</button>
@end`
    )
    const first = await ids('stable_ids_overlays')
    assert.includeMembers(first, ['row-menu-panel', 'help-panel'])
    assert.isTrue(first.some((id) => id.startsWith('izzy-submenu-')))
    assert.isTrue(first.some((id) => id.startsWith('izzy-tooltip-')))
    assert.deepEqual(await ids('stable_ids_overlays'), first)
  })
})
