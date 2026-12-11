import { test } from '@japa/runner'
import {
  bool,
  cx,
  fieldError,
  groups,
  id,
  includes,
  initials,
  json,
  options,
  pageUrl,
  pages,
  tv,
  values,
} from '../src/helpers.js'

test.group('$ui helpers', () => {
  test('cx filters falsy values and merges tailwind conflicts', ({ assert }) => {
    assert.equal(cx('px-2 py-1', false, null, undefined, '', 'px-4'), 'py-1 px-4')
    assert.equal(cx(['a', ['b', { c: true, d: false }]]), 'a b c')
    assert.equal(cx('rounded-izzy-control', 'rounded-full'), 'rounded-full')
    assert.equal(cx('shadow-izzy-raised', 'shadow-none'), 'shadow-none')
    assert.equal(cx('text-sm text-izzy-ink', 'text-izzy-brand'), 'text-sm text-izzy-brand')
    assert.equal(cx(), '')
  })

  test('tv builds variants with tailwind-merge', ({ assert }) => {
    const button = tv({
      base: 'px-4 rounded-izzy-control',
      variants: { size: { sm: 'px-2' }, pill: { true: 'rounded-full' } },
    })
    assert.equal(button({ size: 'sm', pill: true }), 'px-2 rounded-full')
    assert.equal(button({ class: 'px-8' }), 'rounded-izzy-control px-8')
  })

  test('id returns a prefixed random id, unique per call', ({ assert }) => {
    const a = id('izzy-field')
    const b = id('izzy-field')
    assert.match(a, /^izzy-field-[0-9a-f]{6}$/)
    assert.notEqual(a, b)
    assert.match(id(), /^izzy-[0-9a-f]{6}$/)
  })

  test('id is stable for a call site, numbered within one render', ({ assert }) => {
    const site = { filename: process.cwd() + '/resources/views/form.edge', line: 4, col: 2 }
    const first = {}
    const a = id('izzy-input', site, first)
    const b = id('izzy-input', site, first)
    assert.match(a, /^izzy-input-[0-9a-f]{6}$/)
    assert.equal(b, `${a}-2`)

    // A new render starts counting again, so ids match the previous render
    const second = {}
    assert.equal(id('izzy-input', site, second), a)
    assert.equal(id('izzy-input', site, second), `${a}-2`)

    // Another place or another component gets another id
    assert.notEqual(id('izzy-input', { ...site, line: 5 }, second), a)
    assert.notEqual(id('izzy-textarea', site, second).slice(-6), a.slice(-6))

    // Without a render context: stable, not numbered
    assert.equal(id('izzy-input', site), a)
  })

  test('bool parses template booleans', ({ assert }) => {
    for (const value of [true, 'true', '', '1', 1, ' TRUE '])
      assert.isTrue(bool(value), String(value))
    for (const value of [false, 'false', undefined, null, '0', 0, 'no'])
      assert.isFalse(bool(value), String(value))
  })

  test('fieldError reads the first flashed validation message', ({ assert }) => {
    const flash = {
      get(key: string) {
        return (
          {
            'inputErrorsBag.email': ['Invalid email', 'Second'],
            'inputErrorsBag.name': 'Required',
            'inputErrorsBag.address.city': ['City required'],
          } as any
        )[key]
      },
    }
    assert.equal(fieldError({ flashMessages: flash }, 'email'), 'Invalid email')
    assert.equal(fieldError({ flashMessages: flash }, 'name'), 'Required')
    assert.equal(fieldError({ flashMessages: flash }, 'address[city]'), 'City required')
    assert.isNull(fieldError({ flashMessages: flash }, 'missing'))
    assert.isNull(fieldError({ flashMessages: undefined }, 'email'))
    assert.isNull(fieldError(undefined, 'email'))
    assert.isNull(fieldError({ flashMessages: flash }, undefined))
    assert.equal(fieldError({ session: { flashMessages: flash } }, 'email'), 'Invalid email')
    assert.isNull(fieldError({ flashMessages: { get: () => [] } }, 'email'))
  })

  test('fieldError falls back to the older errors.<field> key', ({ assert }) => {
    const flash = { get: (key: string) => (key === 'errors.email' ? 'Taken' : undefined) }
    assert.equal(fieldError({ flashMessages: flash }, 'email'), 'Taken')
  })

  test('options, groups and values normalise props', ({ assert }) => {
    assert.deepEqual(options(['a', 2]), [
      { value: 'a', label: 'a' },
      { value: '2', label: '2' },
    ])
    assert.deepEqual(options([{ value: 1, label: 'One', disabled: true }]), [
      { value: '1', label: 'One', disabled: true },
    ])
    assert.deepEqual(options(undefined), [])
    const grouped = groups([
      { value: 'a', group: 'X' },
      { value: 'b' },
      { value: 'c', group: 'X' },
    ] as any)
    assert.deepEqual(
      grouped.map((g) => [g.name, g.options.length]),
      [
        ['X', 2],
        ['', 1],
      ]
    )
    assert.deepEqual(values('a,b'), ['a', 'b'])
    assert.deepEqual(values('a,b', false), ['a,b'])
    assert.deepEqual(values([1, 2]), ['1', '2'])
    assert.deepEqual(values(null), [])
    assert.isTrue(includes(['1', 2], 2))
    assert.isTrue(includes('a', 'a'))
    assert.isFalse(includes(undefined, 'a'))
  })

  test('initials and json', ({ assert }) => {
    assert.equal(initials('Ada Lovelace'), 'AL')
    assert.equal(initials('  jean claude van damme '), 'JD')
    assert.equal(initials('Cher'), 'C')
    assert.equal(initials(''), '')
    assert.equal(json({ a: '</script>' }), '{"a":"\\u003c/script\\u003e"}')
  })

  test('pages builds a constant-width page window with gaps', ({ assert }) => {
    assert.deepEqual(pages(1, 5), [1, 2, 3, 4, 5])
    assert.deepEqual(pages(1, 20), [1, 2, 3, 4, 5, null, 20])
    assert.deepEqual(pages(4, 20), [1, 2, 3, 4, 5, null, 20])
    assert.deepEqual(pages(10, 20), [1, null, 9, 10, 11, null, 20])
    assert.deepEqual(pages(18, 20), [1, null, 16, 17, 18, 19, 20])
    assert.deepEqual(pages(99, 20), [1, null, 16, 17, 18, 19, 20])
    assert.deepEqual(pages(10, 20, 2), [1, null, 8, 9, 10, 11, 12, null, 20])
    assert.deepEqual(pages(1, 0), [1])
  })

  test('pageUrl keeps other query parameters and the hash', ({ assert }) => {
    assert.equal(pageUrl('/users', 2), '/users?page=2')
    assert.equal(pageUrl('/users?sort=name&page=9', 3), '/users?sort=name&page=3')
    assert.equal(pageUrl('/users?q=a#list', 4, 'p'), '/users?q=a&p=4#list')
    assert.equal(pageUrl('', 5), '?page=5')
  })
})
