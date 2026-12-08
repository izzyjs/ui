import { test } from '@japa/runner'
import { defineConfig, defaultIzzyConfig, resolveIcons } from '../src/define_config.js'
import IzzyProvider from '../providers/ui_provider.js'
import { getCommand, getMetaData } from '../commands/main.js'

test.group('config & provider', () => {
  test('defineConfig merges defaults', ({ assert }) => {
    assert.equal(defineConfig().componentsDir, 'resources/views/components/ui')
    assert.equal(defineConfig({ componentsDir: 'x' }).componentsDir, 'x')
    assert.equal(defaultIzzyConfig.componentsDir, 'resources/views/components/ui')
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

  test('provider registers $ui and does not throw without config', async ({ assert }) => {
    const { default: edge } = await import('edge.js')
    const app = { config: { get: () => undefined }, inDev: false } as any
    await new IzzyProvider(app).boot()
    assert.property(edge.globals, '$ui')
    const html = await edge.renderRaw(
      `{{ $ui.cx('px-2', 'px-4') }} {{ svg('lucide:plus', { class: 'i' }) }}`
    )
    assert.include(html, 'px-4')
    assert.include(html, '<svg')
  })

  test('provider and commands read the "ui" config key (config/ui.ts)', async ({ assert }) => {
    const keys: string[] = []
    const app = {
      config: {
        get: (key: string) => {
          keys.push(key)
          return undefined
        },
      },
      inDev: false,
    } as any
    await new IzzyProvider(app).boot()
    assert.deepEqual(keys, ['ui'])

    const { readFileSync } = await import('node:fs')
    const stub = readFileSync(new URL('../stubs/config/ui.stub', import.meta.url), 'utf-8')
    assert.include(stub, "app.configPath('ui.ts')")
    for (const command of ['ui_add', 'ui_login', 'ui_whoami']) {
      const source = readFileSync(new URL(`../commands/${command}.ts`, import.meta.url), 'utf-8')
      assert.include(source, "('ui', undefined)", command)
    }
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
      ['ui:add', 'ui:login', 'ui:logout', 'ui:whoami']
    )
    assert.equal((await getCommand(metas[0]))?.commandName, 'ui:add')
    assert.isNull(await getCommand({ ...metas[0], commandName: 'other' }))
  })
})
