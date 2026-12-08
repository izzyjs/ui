import { test } from '@japa/runner'
import { defineConfig, defaultIzzyConfig, resolveIcons } from '../src/define_config.js'
import IzzyProvider from '../providers/izzy_provider.js'
import { getCommand, getMetaData } from '../commands/main.js'

test.group('config & provider', () => {
  test('defineConfig merges defaults', ({ assert }) => {
    assert.equal(defineConfig().componentsDir, 'resources/views/components/izzy')
    assert.equal(defineConfig({ componentsDir: 'x' }).componentsDir, 'x')
    assert.equal(defaultIzzyConfig.componentsDir, 'resources/views/components/izzy')
  })

  test('resolveIcons unwraps JSON module namespaces', async ({ assert }) => {
    const icons = await resolveIcons(defaultIzzyConfig.icons)
    assert.equal(icons?.prefix, 'lucide')
    assert.isNull(await resolveIcons(false))
    assert.deepEqual(await resolveIcons(() => ({ default: { prefix: 'x', icons: {} } })), {
      prefix: 'x',
      icons: {},
    })
  })

  test('provider registers $izzy and does not throw without config', async ({ assert }) => {
    const { default: edge } = await import('edge.js')
    const app = { config: { get: () => undefined }, inDev: false } as any
    await new IzzyProvider(app).boot()
    assert.property(edge.globals, '$izzy')
    const html = await edge.renderRaw(
      `{{ $izzy.cx('px-2', 'px-4') }} {{ svg('lucide:plus', { class: 'i' }) }}`
    )
    assert.include(html, 'px-4')
    assert.include(html, '<svg')
  })

  test('provider survives a broken icons loader', async ({ assert }) => {
    const app = {
      config: { get: () => ({ icons: () => Promise.reject(new Error('nope')) }) },
      inDev: false,
    } as any
    await assert.doesNotReject(() => new IzzyProvider(app).boot())
  })

  test('commands loader exposes the izzy commands', async ({ assert }) => {
    const metas = await getMetaData()
    assert.deepEqual(
      metas.map((m) => m.commandName),
      ['izzy:add', 'izzy:login', 'izzy:logout', 'izzy:whoami']
    )
    assert.equal((await getCommand(metas[0]))?.commandName, 'izzy:add')
    assert.isNull(await getCommand({ ...metas[0], commandName: 'other' }))
  })
})
