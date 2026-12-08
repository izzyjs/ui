import { test } from '@japa/runner'
import { readFile } from 'node:fs/promises'
import { parseHTML } from 'linkedom'

// The runtime defines classes extending HTMLElement: give Node a minimal DOM first.
const dom = parseHTML('<!doctype html><html><head></head><body></body></html>')
;(globalThis as any).HTMLElement ??= dom.HTMLElement
const runtime = await import('../client/runtime.js')

/**
 * The runtime is a public contract shared with Izzy UI Pro (PRO.md §2):
 * removing or renaming an export is a breaking change.
 */
const PUBLIC_API = [
  'IzzyElement',
  'IzzyFormElement',
  'RUNTIME_VERSION',
  'adoptStyles',
  'boolAttr',
  'computePosition',
  'define',
  'emit',
  'ensureId',
  'filterItems',
  'fireValueEvents',
  'focusables',
  'installGlobal',
  'matches',
  'matchesShortcut',
  'normalize',
  'openFloating',
  'parsePlacement',
  'prefersReducedMotion',
  'resolveTrigger',
  'score',
  'typeahead',
  'uniqueId',
]

test.group('client runtime', () => {
  test('exposes the documented, stable surface', ({ assert }) => {
    assert.sameMembers(Object.keys(runtime).sort(), PUBLIC_API)
    assert.match(runtime.RUNTIME_VERSION, /^\d+\.\d+\.\d+$/)
    for (const name of PUBLIC_API.filter((n) => n !== 'RUNTIME_VERSION'))
      assert.isFunction((runtime as any)[name], name)
  })

  test('IzzyFormElement extends IzzyElement and is form-associated', ({ assert }) => {
    assert.isTrue(Object.prototype.isPrototypeOf.call(runtime.IzzyElement, runtime.IzzyFormElement))
    assert.isTrue((runtime.IzzyFormElement as any).formAssociated)
  })

  test('helpers: attributes, ids, placement', ({ assert }) => {
    const el = dom.document.createElement('div')
    el.setAttribute('open', '')
    el.setAttribute('modal', 'false')
    assert.isTrue(runtime.boolAttr(el as any, 'open'))
    assert.isFalse(runtime.boolAttr(el as any, 'modal'))
    assert.isFalse(runtime.boolAttr(el as any, 'missing'))
    assert.notEqual(runtime.uniqueId('k'), runtime.uniqueId('k'))
    assert.deepEqual(runtime.parsePlacement('top-end'), { side: 'top', align: 'end' })
  })

  test('adoptStyles injects one <style> per key inside @layer base', ({ assert }) => {
    assert.isNull(runtime.adoptStyles('x', 'a{}'))
    const doc = dom.document as unknown as Document
    const first = runtime.adoptStyles('izzy-test', 'izzy-test { display: block }', doc)
    const again = runtime.adoptStyles('izzy-test', 'ignored', doc)
    assert.strictEqual(first, again)
    assert.lengthOf(doc.head.querySelectorAll('style[data-izzy-styles="izzy-test"]'), 1)
    assert.include(first!.textContent!, '@layer base {')
  })

  test('the package exports the runtime entry and its types', async ({ assert }) => {
    const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf-8'))
    assert.deepEqual(pkg.exports['./client/runtime'], {
      types: './build/client/types/runtime.d.ts',
      default: './build/client/runtime.js',
    })
  })
})
