import { test } from '@japa/runner'
import { fakeFlash, render } from './helpers.js'

/**
 * Phase A render tests: root data-izzy, ARIA, passthrough, class merge, label/id wiring, error auto-fill.
 */
test.group('render · foundations & forms', () => {
  test('button', async ({ assert }) => {
    const { $ } =
      await render(`@ui.button({ tone: 'brand', iconStart: 'lucide:plus', 'wire:click': 'save', class: 'px-9', shortcut: 'S' })
Save
@end`)
    const button = $('[data-izzy="button"]')
    assert.equal(button.tagName, 'BUTTON')
    assert.equal(button.getAttribute('type'), 'button')
    assert.equal(button.getAttribute('wire:click'), 'save')
    assert.include(button.className, 'px-9')
    assert.notInclude(button.className, 'px-5')
    assert.include(button.className, 'rounded-full')
    assert.include(button.textContent, 'Save')
    assert.exists(button.querySelector('svg[aria-hidden="true"]'))
    assert.equal(button.querySelector('[data-izzy-part="shortcut"]').textContent, 'S')

    const link = (
      await render(
        `@!ui.button({ href: '/docs', iconOnly: true, iconStart: 'lucide:x', 'aria-label': 'Close', loading: true })`
      )
    ).$('[data-izzy="button"]')
    assert.equal(link.tagName, 'A')
    assert.equal(link.getAttribute('aria-label'), 'Close')
    assert.equal(link.getAttribute('aria-busy'), 'true')
    assert.equal(link.getAttribute('aria-disabled'), 'true')
    assert.exists(link.querySelector('[data-izzy-part="spinner"]'))

    const disabled = (await render(`@!ui.button({ disabled: 'true', type: 'submit' })`)).$('button')
    assert.isTrue(disabled.hasAttribute('disabled'))
    assert.equal(disabled.getAttribute('type'), 'submit')
    const notDisabled = (await render(`@!ui.button({ disabled: 'false' })`)).$('button')
    assert.isFalse(notDisabled.hasAttribute('disabled'))
  })

  test('button-row', async ({ assert }) => {
    const { $ } = await render(`@ui.buttonRow({ label: 'Actions', class: 'gap-1' })
@!ui.button()
@end`)
    const row = $('[data-izzy="button-row"]')
    assert.equal(row.getAttribute('role'), 'group')
    assert.equal(row.getAttribute('aria-label'), 'Actions')
    assert.include(row.className, 'gap-1')
  })

  test('badge', async ({ assert }) => {
    const { $ } =
      await render(`@ui.badge({ tone: 'success', dot: true, removable: true, 'data-id': '7', class: 'ms-2' })
Live
@end`)
    const badge = $('[data-izzy="badge"]')
    assert.equal(badge.tagName, 'SPAN')
    assert.equal(badge.getAttribute('data-id'), '7')
    assert.isTrue(badge.hasAttribute('data-izzy-dismissible'))
    assert.include(badge.className, 'ms-2')
    assert.exists(badge.querySelector('[data-izzy-part="dot"]'))
    assert.equal(badge.querySelector('izzy-dismiss button').getAttribute('aria-label'), 'Remove')
  })

  test('alert', async ({ assert }) => {
    const danger = (
      await render(`@ui.alert({ tone: 'danger', title: 'Oops', dismissible: true, id: 'a1' })
Broken
@slot('actions')
<button>Retry</button>
@end
@end`)
    ).$('[data-izzy="alert"]')
    assert.equal(danger.getAttribute('role'), 'alert')
    assert.equal(danger.id, 'a1')
    assert.equal(danger.querySelector('[data-izzy-part="title"]').textContent, 'Oops')
    assert.include(danger.querySelector('[data-izzy-part="description"]').textContent, 'Broken')
    assert.exists(danger.querySelector('[data-izzy-part="actions"] button'))
    assert.equal(danger.querySelector('izzy-dismiss button').getAttribute('aria-label'), 'Dismiss')
    const info = (await render(`@!ui.alert({ title: 'Hi', icon: 'none', variant: 'banner' })`)).$(
      '[data-izzy="alert"]'
    )
    assert.equal(info.getAttribute('role'), 'status')
    assert.equal(info.getAttribute('data-izzy-variant'), 'banner')
    assert.notExists(info.querySelector('[data-izzy-part="icon"]'))
    assert.notExists(info.querySelector('[data-izzy-part="description"]'))
  })

  test('card', async ({ assert }) => {
    const { $ } =
      await render(`@ui.card({ title: 'Plan', description: 'Desc', as: 'article', class: 'p-0' })
Body
@slot('footer')
Foot
@end
@end`)
    const card = $('[data-izzy="card"]')
    assert.equal(card.tagName, 'ARTICLE')
    const title = card.querySelector('[data-izzy-part="title"]')
    assert.equal(card.getAttribute('aria-labelledby'), title.id)
    assert.include(card.querySelector('[data-izzy-part="footer"]').textContent, 'Foot')
    assert.include(card.className, 'p-0')
  })

  test('card title id follows the card id', async ({ assert }) => {
    const { $ } = await render(`@ui.card({ id: 'billing', title: 'Plan' })
Body
@end`)
    const card = $('[data-izzy="card"]')
    assert.equal(card.id, 'billing')
    assert.equal(card.querySelector('[data-izzy-part="title"]').id, 'billing-title')
    assert.equal(card.getAttribute('aria-labelledby'), 'billing-title')
  })

  test('heading, text, link, kbd, divider', async ({ assert }) => {
    const heading = (
      await render(`@!ui.heading({ level: 4, size: '2xl', text: 'Hello', id: 'h' })`)
    ).$('[data-izzy="heading"]')
    assert.equal(heading.tagName, 'H4')
    assert.include(heading.className, 'text-3xl')
    assert.equal(heading.id, 'h')
    const text = (await render(`@!ui.text({ as: 'span', tone: 'soft', text: 'Hi' })`)).$(
      '[data-izzy="text"]'
    )
    assert.equal(text.tagName, 'SPAN')
    assert.include(text.className, 'text-izzy-ink-soft')
    const link = (
      await render(`@ui.link({ href: 'https://x.dev', external: true })
Docs
@end`)
    ).$('[data-izzy="link"]')
    assert.equal(link.getAttribute('target'), '_blank')
    assert.equal(link.getAttribute('rel'), 'noopener noreferrer')
    assert.include(link.textContent, 'opens in a new tab')
    const kbd = (await render(`@!ui.kbd({ text: 'K' })`)).$('[data-izzy="kbd"]')
    assert.equal(kbd.tagName, 'KBD')
    const divider = (await render(`@!ui.divider({ orientation: 'vertical' })`)).$(
      '[data-izzy="divider"]'
    )
    assert.equal(divider.getAttribute('role'), 'separator')
    assert.equal(divider.getAttribute('aria-orientation'), 'vertical')
    const labelled = (await render(`@!ui.divider({ label: 'or' })`)).$('[data-izzy="divider"]')
    assert.equal(labelled.getAttribute('aria-label'), 'or')
  })

  test('form-field and fieldset', async ({ assert }) => {
    const { $ } = await render(
      `@ui.formField({ label: 'Name', for: 'n', hint: 'Hint', name: 'name', required: true, class: 'mt-4' })
<input id="n">
@end`,
      { flashMessages: fakeFlash({ name: ['Name is required'] }) }
    )
    const field = $('[data-izzy="form-field"]')
    assert.include(field.className, 'mt-4')
    assert.isTrue(field.hasAttribute('data-izzy-invalid'))
    assert.equal($('label').getAttribute('for'), 'n')
    assert.equal($('label span[aria-hidden="true"]').textContent, '*')
    assert.equal($('#n-hint').textContent, 'Hint')
    assert.include($('#n-error').textContent, 'Name is required')

    const fieldset = (
      await render(`@ui.fieldset({ legend: 'Profile', description: 'Public', disabled: true })
x
@end`)
    ).$('fieldset[data-izzy="fieldset"]')
    assert.equal(fieldset.querySelector('legend').textContent, 'Profile')
    assert.isTrue(fieldset.hasAttribute('disabled'))
    assert.equal(
      fieldset.getAttribute('aria-describedby'),
      fieldset.querySelector('[data-izzy-part="description"]').id
    )
  })

  test('input', async ({ assert }) => {
    const { $ } = await render(
      `@!ui.input({ label: 'Email', name: 'email', 'wire:model.live': 'email', hint: 'Work email', required: true, class: 'max-w-sm', clearable: true, iconStart: 'lucide:mail' })`,
      {
        flashMessages: fakeFlash({ email: ['Invalid email', 'Other'] }),
      }
    )
    const root = $('[data-izzy="input"]')
    const input = $('input')
    assert.include(root.className, 'max-w-sm')
    assert.equal(input.getAttribute('wire:model.live'), 'email')
    assert.equal(input.getAttribute('name'), 'email')
    assert.isTrue(input.hasAttribute('required'))
    assert.equal(input.getAttribute('aria-invalid'), 'true')
    assert.equal($('label').getAttribute('for'), input.id)
    assert.equal(input.getAttribute('aria-describedby'), `${input.id}-hint ${input.id}-error`)
    assert.include($(`#${input.id}-error`).textContent, 'Invalid email')
    assert.notInclude(root.textContent, 'Other')
    assert.exists($('izzy-field-tools [data-izzy-part="clear"][hidden]'))

    const explicit = await render(
      `@!ui.input({ name: 'email', error: 'Custom', type: 'password', revealable: true, prefix: 'https://', suffix: '.dev', id: 'pw' })`,
      {
        flashMessages: fakeFlash({ email: ['Invalid email'] }),
      }
    )
    assert.include(explicit.$('#pw-error').textContent, 'Custom')
    assert.equal(explicit.$('#pw').getAttribute('type'), 'password')
    assert.equal(explicit.$('[data-izzy-part="reveal"]').getAttribute('aria-pressed'), 'false')
    assert.equal(explicit.$('[data-izzy-part="prefix"]').textContent, 'https://')
    const clean = await render(`@!ui.input({ label: 'X', name: 'x' })`)
    assert.isNull(clean.$('input').getAttribute('aria-invalid'))
    assert.isNull(clean.$('input').getAttribute('aria-describedby'))
  })

  test('input-group and input-addon', async ({ assert }) => {
    const { $ } = await render(`@ui.inputGroup({ label: 'Price' })
@!ui.inputGroup.addon({ text: '€' })
@!ui.input({ 'aria-label': 'Amount' })
@end`)
    const group = $('[data-izzy="input-group"]')
    assert.equal(group.getAttribute('role'), 'group')
    assert.equal(group.getAttribute('aria-label'), 'Price')
    assert.equal($('[data-izzy="input-addon"]').textContent.trim(), '€')
    assert.equal($('input').getAttribute('aria-label'), 'Amount')
  })

  test('textarea', async ({ assert }) => {
    const { $ } = await render(
      `@ui.textarea({ label: 'Bio', name: 'bio', autosize: true, maxRows: 5, counter: true, maxlength: 100, 'wire:model': 'bio' })
Hello
@end`,
      { flashMessages: fakeFlash({ bio: 'Too short' }) }
    )
    const textarea = $('textarea')
    assert.equal($('[data-izzy="textarea"] izzy-autosize').getAttribute('max-rows'), '5')
    assert.equal(textarea.value ?? textarea.textContent, 'Hello')
    assert.equal(textarea.getAttribute('rows'), '4')
    assert.equal(textarea.getAttribute('wire:model'), 'bio')
    assert.equal(textarea.getAttribute('aria-invalid'), 'true')
    assert.include(textarea.getAttribute('aria-describedby'), `${textarea.id}-counter`)
    assert.equal($('[data-izzy-part="count"]').textContent, '5')
    assert.equal($('label').getAttribute('for'), textarea.id)
  })

  test('native-select', async ({ assert }) => {
    const { $, $$ } = await render(
      `@!ui.nativeSelect({ label: 'Role', name: 'role', options: ['a', { value: 'b', label: 'B', disabled: true }], value: 'a', placeholder: 'Pick', 'wire:model': 'role' })`
    )
    const select = $('select')
    assert.exists($('[data-izzy="native-select"]'))
    assert.equal(select.getAttribute('wire:model'), 'role')
    assert.equal($('label').getAttribute('for'), select.id)
    const options = $$('option')
    assert.lengthOf(options, 3)
    assert.isTrue(options[0].hasAttribute('disabled'))
    assert.isTrue(options[1].hasAttribute('selected'))
    assert.isTrue(options[2].hasAttribute('disabled'))
  })

  test('checkbox', async ({ assert }) => {
    const { $ } = await render(
      `@!ui.checkbox({ label: 'Accept', name: 'terms', value: 'yes', 'wire:model': 'terms', required: true, indeterminate: true, class: 'mt-1' })`,
      {
        flashMessages: fakeFlash({ terms: ['Must accept'] }),
      }
    )
    const input = $('input[type="checkbox"]')
    assert.include($('[data-izzy="checkbox"]').className, 'mt-1')
    assert.equal(input.getAttribute('wire:model'), 'terms')
    assert.equal(input.getAttribute('value'), 'yes')
    assert.isTrue(input.hasAttribute('data-izzy-indeterminate'))
    assert.equal(input.getAttribute('aria-invalid'), 'true')
    assert.equal($('label').getAttribute('for'), input.id)
    assert.include($(`#${input.id}-error`).textContent, 'Must accept')
    assert.include($('script').textContent, 'indeterminate = true')
    const bare = await render(`@!ui.checkbox({ 'aria-label': 'Row 1' })`)
    assert.notExists(bare.$('label'))
  })

  test('checkbox-group', async ({ assert }) => {
    for (const variant of ['list', 'cards', 'chips']) {
      const { $, $$ } = await render(
        `@!ui.checkboxGroup({ legend: 'Pick', name: 'tags[]', options: ['a', 'b'], value: ['b'], variant: '${variant}', 'wire:model': 'tags' })`,
        {
          flashMessages: fakeFlash({ tags: 'Choose at least one' }),
        }
      )
      const group = $('fieldset[data-izzy="checkbox-group"]')
      assert.equal(group.getAttribute('data-izzy-variant'), variant)
      assert.equal($('legend').textContent.trim(), 'Pick')
      const inputs = $$('input[type="checkbox"]')
      assert.lengthOf(inputs, 2)
      assert.isTrue(inputs[1].hasAttribute('checked'))
      assert.equal(inputs[0].getAttribute('wire:model'), 'tags')
      assert.equal(inputs[0].getAttribute('name'), 'tags[]')
      assert.exists($(`label[for="${inputs[0].id}"]`))
      assert.include(group.getAttribute('aria-describedby'), '-error')
    }
  })

  test('radio-group', async ({ assert }) => {
    for (const variant of ['list', 'cards', 'segmented']) {
      const { $, $$ } = await render(
        `@!ui.radioGroup({ legend: 'Plan', name: 'plan', options: ['free', { value: 'pro', label: 'Pro', disabled: true }], value: 'free', variant: '${variant}', 'wire:model': 'plan', required: true })`
      )
      assert.equal(
        $('fieldset[data-izzy="radio-group"]').getAttribute('data-izzy-variant'),
        variant
      )
      const radios = $$('input[type="radio"]')
      assert.lengthOf(radios, 2)
      assert.isTrue(radios[0].hasAttribute('checked'))
      assert.isTrue(radios[1].hasAttribute('disabled'))
      assert.isTrue(radios[0].hasAttribute('required'))
      assert.equal(radios[0].getAttribute('name'), 'plan')
      assert.equal(radios[0].getAttribute('wire:model'), 'plan')
      assert.exists($(`label[for="${radios[0].id}"]`))
    }
  })

  test('switch', async ({ assert }) => {
    const { $ } = await render(
      `@!ui.switch({ label: 'Notify', name: 'notify', checked: true, 'wire:model.live': 'notify', labelPosition: 'start' })`
    )
    const input = $('input')
    assert.equal(input.getAttribute('type'), 'checkbox')
    assert.equal(input.getAttribute('role'), 'switch')
    assert.isTrue(input.hasAttribute('checked'))
    assert.equal(input.getAttribute('wire:model.live'), 'notify')
    assert.equal($('label').getAttribute('for'), input.id)
    assert.include($('[data-izzy="switch"]').className, 'flex-row-reverse')
  })
})
