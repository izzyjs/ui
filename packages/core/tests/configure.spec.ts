import { test } from '@japa/runner'
import { defineConfig, defaultKoreConfig, resolveIcons } from '../src/define_config.js'
import KoreProvider from '../providers/kore_provider.js'
import { getCommand, getMetaData } from '../commands/main.js'

test.group('config & provider', () => {
  test('defineConfig merges defaults', ({ assert }) => {
    assert.equal(defineConfig().componentsDir, 'resources/views/components/kore')
    assert.equal(defineConfig({ componentsDir: 'x' }).componentsDir, 'x')
    assert.equal(defaultKoreConfig.componentsDir, 'resources/views/components/kore')
  })

  test('resolveIcons unwraps JSON module namespaces', async ({ assert }) => {
    const icons = await resolveIcons(defaultKoreConfig.icons)
    assert.equal(icons?.prefix, 'lucide')
    assert.isNull(await resolveIcons(false))
    assert.deepEqual(await resolveIcons(() => ({ default: { prefix: 'x', icons: {} } })), {
      prefix: 'x',
      icons: {},
    })
  })

  test('provider registers $kore and does not throw without config', async ({ assert }) => {
    const { default: edge } = await import('edge.js')
    const app = { config: { get: () => undefined }, inDev: false } as any
    await new KoreProvider(app).boot()
    assert.property(edge.globals, '$kore')
    const html = await edge.renderRaw(
      `{{ $kore.cx('px-2', 'px-4') }} {{ svg('lucide:plus', { class: 'i' }) }}`
    )
    assert.include(html, 'px-4')
    assert.include(html, '<svg')
  })

  test('provider survives a broken icons loader', async ({ assert }) => {
    const app = {
      config: { get: () => ({ icons: () => Promise.reject(new Error('nope')) }) },
      inDev: false,
    } as any
    await assert.doesNotReject(() => new KoreProvider(app).boot())
  })

  test('commands loader exposes the kore commands', async ({ assert }) => {
    const metas = await getMetaData()
    assert.deepEqual(
      metas.map((m) => m.commandName),
      ['kore:add', 'kore:login', 'kore:logout', 'kore:whoami']
    )
    assert.equal((await getCommand(metas[0]))?.commandName, 'kore:add')
    assert.isNull(await getCommand({ ...metas[0], commandName: 'other' }))
  })
})
