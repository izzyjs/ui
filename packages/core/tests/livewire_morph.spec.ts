import { test } from '@japa/runner'
import { parseHTML } from 'linkedom'

const { document, Element } = parseHTML('<!doctype html><html><body></body></html>')
;(globalThis as any).Element ??= Element
const { keepClientState } = await import('../client/lib/livewire.js')

function morph(from: string, to: string) {
  const host = document.createElement('div')
  host.innerHTML = from + to
  const [el, toEl] = [...host.children] as any[]
  let skipped = false
  keepClientState({ el, toEl, skip: () => (skipped = true) })
  return { toEl, skipped }
}

test.group('livewire · morph keeps browser state', () => {
  test('an open floating panel stays in the top layer where it was drawn', ({ assert }) => {
    const { toEl } = morph(
      `<div data-izzy-part="panel" id="m-panel" data-izzy-floating popover="manual" style="left: 4px; top: 8px" data-izzy-side="bottom"></div>`,
      `<div data-izzy-part="panel" id="m-panel" hidden></div>`
    )
    assert.isFalse(toEl.hasAttribute('hidden'))
    assert.equal(toEl.getAttribute('popover'), 'manual')
    assert.equal(toEl.getAttribute('style'), 'left: 4px; top: 8px')
    assert.equal(toEl.getAttribute('data-izzy-side'), 'bottom')
  })

  test('a closed panel takes what the server sent', ({ assert }) => {
    const { toEl } = morph(
      `<div data-izzy-part="panel" id="m-panel"></div>`,
      `<div data-izzy-part="panel" id="m-panel" hidden></div>`
    )
    assert.isTrue(toEl.hasAttribute('hidden'))
  })

  test('triggers keep the links set up in the browser', ({ assert }) => {
    const host = document.createElement('div')
    host.innerHTML = `<izzy-menu data-izzy="menu" open><button id="t" aria-controls="m-panel" aria-haspopup="menu" aria-expanded="true"></button></izzy-menu><button id="t"></button>`
    const el = host.querySelector('izzy-menu button') as any
    const toEl = host.lastElementChild as any
    keepClientState({ el, toEl, skip: () => {} })
    assert.equal(toEl.getAttribute('aria-controls'), 'm-panel')
    assert.equal(toEl.getAttribute('aria-haspopup'), 'menu')
    assert.equal(toEl.getAttribute('aria-expanded'), 'true')
  })

  test('elements outside Izzy UI are left alone', ({ assert }) => {
    const { toEl } = morph(
      `<button aria-expanded="true" aria-controls="x"></button>`,
      `<button></button>`
    )
    assert.isFalse(toEl.hasAttribute('aria-controls'))
    assert.isFalse(toEl.hasAttribute('aria-expanded'))
  })
})
