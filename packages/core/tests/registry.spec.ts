import { test } from '@japa/runner'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  findComponent,
  freeRegistry,
  proRegistry,
  registry,
  registryRoot,
  resolveComponents,
} from '../src/registry.js'

const PRO_TEMPLATES = [
  'select',
  'combobox',
  'command',
  'calendar',
  'date-picker',
  'time-picker',
  'editor',
  'chart',
  'table',
  'file-drop',
  'color-picker',
  'slider',
  'otp',
  'carousel',
  'context-menu',
  'drawer',
  'sidebar',
  'app-shell',
  'side-nav',
  'top-nav',
  'user-chip',
  'stat',
  'timeline',
  'toggle-group',
  'avatar-stack',
]

test.group('registry', () => {
  test('every entry has a tier, names are unique and Free files exist', ({ assert }) => {
    const names = new Set<string>()
    for (const entry of registry) {
      assert.isFalse(names.has(entry.name), `duplicate ${entry.name}`)
      names.add(entry.name)
      assert.oneOf(entry.tier, ['free', 'pro'])
      assert.isAbove(entry.description.length, 5)
      if (entry.tier === 'free')
        for (const file of entry.files)
          assert.isTrue(
            existsSync(join(registryRoot, 'izzy', file)),
            `${entry.name}: ${file} missing`
          )
    }
    assert.equal(freeRegistry.length + proRegistry.length, registry.length)
  })

  test('the Pro catalog matches PRO.md and ships no template in this package', ({ assert }) => {
    assert.sameMembers(
      proRegistry.map((entry) => entry.name),
      PRO_TEMPLATES
    )
    for (const entry of proRegistry)
      for (const file of entry.files)
        assert.isFalse(existsSync(join(registryRoot, 'izzy', file)), `${file} must not be bundled`)
  })

  test('every bundled template belongs to exactly one Free entry', ({ assert }) => {
    const files = readdirSync(join(registryRoot, 'izzy')).filter((file) => file.endsWith('.edge'))
    for (const file of files) {
      const owners = freeRegistry.filter((entry) => entry.files.includes(file))
      assert.lengthOf(
        owners,
        1,
        `${file} owned by ${owners.map((o) => o.name).join(', ') || 'nobody'}`
      )
    }
  })

  test('Free entries never depend on Pro entries; deps resolve without cycles', ({ assert }) => {
    for (const entry of registry) {
      for (const dep of entry.deps) {
        const target = findComponent(dep)
        assert.exists(target, `${entry.name} → ${dep}`)
        if (entry.tier === 'free') assert.equal(target!.tier, 'free', `${entry.name} → ${dep}`)
      }
      const resolved = resolveComponents([entry.name])
      assert.equal(resolved[resolved.length - 1].name, entry.name)
    }
  })

  test('Free templates reference only registered Free sub-components', ({ assert }) => {
    for (const entry of freeRegistry) {
      const own = new Set(resolveComponents([entry.name]).flatMap((item) => item.files))
      for (const file of entry.files) {
        const source = readFileSync(join(registryRoot, 'izzy', file), 'utf-8')
        for (const match of source.matchAll(/@!?izzy\.([a-zA-Z]+)\(/g)) {
          const kebab = match[1].replace(/[A-Z]/g, (char) => `-${char.toLowerCase()}`)
          assert.isTrue(own.has(`${kebab}.edge`), `${file} uses ${kebab} which is not in its deps`)
        }
      }
    }
  })

  test('resolveComponents orders dependencies first and rejects unknown names', ({ assert }) => {
    const names = resolveComponents(['confirm-dialog']).map((entry) => entry.name)
    assert.isBelow(names.indexOf('button'), names.indexOf('confirm-dialog'))
    assert.isBelow(names.indexOf('dialog'), names.indexOf('confirm-dialog'))
    assert.equal(findComponent('menu-item')?.name, 'menu')
    assert.equal(findComponent('select-option')?.name, 'select')
    assert.equal(findComponent('select')?.tier, 'pro')
    assert.throws(() => resolveComponents(['nope']), /Unknown component: nope. Valid names: button/)
  })
})
