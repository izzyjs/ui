import { test } from '@japa/runner'
import { computePosition, parsePlacement } from '../client/lib/position.js'
import { filterItems, matches, normalize, score, typeahead } from '../client/lib/filter.js'
import { matchesShortcut } from '../client/lib/keys.js'

test.group('client · position', () => {
  const viewport = { width: 1000, height: 800 }
  const anchor = { x: 100, y: 100, width: 200, height: 40 }

  test('places on the requested side and alignment', ({ assert }) => {
    assert.deepInclude(
      computePosition(anchor, { width: 150, height: 100 }, viewport, {
        placement: 'bottom-start',
        offset: 4,
      }),
      { x: 100, y: 144, side: 'bottom' }
    )
    assert.deepInclude(
      computePosition(anchor, { width: 150, height: 100 }, viewport, {
        placement: 'bottom-end',
        offset: 4,
      }),
      { x: 150, y: 144 }
    )
    assert.deepInclude(
      computePosition(anchor, { width: 100, height: 20 }, viewport, {
        placement: 'top',
        offset: 4,
      }),
      { x: 150, y: 76, side: 'top', align: 'center' }
    )
    assert.deepInclude(
      computePosition(anchor, { width: 100, height: 20 }, viewport, {
        placement: 'right-center',
        offset: 4,
      }),
      { x: 304, y: 110, side: 'right' }
    )
    assert.deepInclude(
      computePosition(anchor, { width: 150, height: 100 }, viewport, {
        placement: 'bottom-start',
        rtl: true,
        offset: 4,
      }),
      { x: 150 }
    )
  })

  test('flips when there is no room and shifts inside the viewport', ({ assert }) => {
    const low = { x: 900, y: 740, width: 80, height: 40 }
    const result = computePosition(low, { width: 200, height: 120 }, viewport, {
      placement: 'bottom-start',
      offset: 4,
    })
    assert.equal(result.side, 'top')
    assert.equal(result.y, 740 - 120 - 4)
    assert.equal(result.x, 1000 - 200 - 8)
    const tiny = computePosition(
      { x: 10, y: 10, width: 10, height: 10 },
      { width: 50, height: 2000 },
      viewport,
      {}
    )
    assert.equal(tiny.y, 8)
    assert.deepEqual(parsePlacement('nonsense'), { side: 'bottom', align: 'start' })
    assert.deepEqual(parsePlacement('left-end'), { side: 'left', align: 'end' })
  })
})

test.group('client · filter', () => {
  test('normalises accents and scores matches', ({ assert }) => {
    assert.equal(normalize('Émilie Ã'), 'emilie a')
    assert.isAbove(score('fra', 'France'), score('anc', 'France'))
    assert.isAbove(score('kor', 'South Korea'), score('uth', 'South Korea'))
    assert.equal(score('xyz', 'France'), 0)
    assert.isTrue(matches('mex', 'Mexico'))
    assert.isTrue(matches('', 'anything'))
    assert.isTrue(matches('sk', null, 'South Korea'))
  })

  test('filters, sorts and supports typeahead', ({ assert }) => {
    const items = [
      { label: 'Germany' },
      { label: 'France' },
      { label: 'Frankfurt', keywords: 'city' },
    ]
    assert.deepEqual(
      filterItems(items, 'fra').map((i) => i.label),
      ['France', 'Frankfurt']
    )
    assert.deepEqual(
      filterItems(items, 'city').map((i) => i.label),
      ['Frankfurt']
    )
    assert.lengthOf(filterItems(items, ''), 3)
    const labels = ['Apple', 'Banana', 'Blueberry', 'Cherry']
    assert.equal(typeahead(labels, 'b', 0), 1)
    assert.equal(typeahead(labels, 'b', 1), 2)
    assert.equal(typeahead(labels, 'bb', 1), 2)
    assert.equal(typeahead(labels, 'blu', 0), 2)
    assert.equal(typeahead(labels, 'z', 0), -1)
  })
})

test.group('client · keyboard shortcuts', () => {
  const key = (
    k: string,
    mods: Partial<Record<'ctrlKey' | 'metaKey' | 'shiftKey' | 'altKey', boolean>> = {}
  ) => ({ key: k, ctrlKey: false, metaKey: false, shiftKey: false, altKey: false, ...mods })
  test('mod maps to meta on Apple platforms and ctrl elsewhere', ({ assert }) => {
    assert.isTrue(matchesShortcut('mod+k', key('k', { metaKey: true }), true))
    assert.isFalse(matchesShortcut('mod+k', key('k', { ctrlKey: true }), true))
    assert.isTrue(matchesShortcut('mod+k', key('K', { ctrlKey: true }), false))
    assert.isFalse(matchesShortcut('mod+k', key('k', { ctrlKey: true, shiftKey: true }), false))
    assert.isTrue(
      matchesShortcut('ctrl+shift+p', key('p', { ctrlKey: true, shiftKey: true }), true)
    )
    assert.isTrue(matchesShortcut('alt+/', key('/', { altKey: true }), false))
    assert.isFalse(matchesShortcut('mod+k', key('j', { ctrlKey: true }), false))
  })
})
