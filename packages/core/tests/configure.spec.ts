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
    for (const command of ['ui_add', 'ui_login', 'ui_whoami', 'ui_migrate']) {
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
      ['ui:add', 'ui:login', 'ui:logout', 'ui:migrate', 'ui:whoami']
    )
    assert.equal((await getCommand(metas[0]))?.commandName, 'ui:add')
    assert.isNull(await getCommand({ ...metas[0], commandName: 'other' }))
  })
})

test.group('configure (stack)', () => {
  const ALL_DEPS = {
    'tailwind-variants': '*',
    'tailwind-merge': '*',
    '@iconify-json/lucide': '*',
    'tailwindcss': '^4',
    'alpinejs': '*',
    'adonisjs-livewire': '*',
  }

  async function setup(fs: any, deps: Record<string, string> = ALL_DEPS) {
    await fs.create('package.json', JSON.stringify({ name: 'app', dependencies: deps }))
    await fs.create('tsconfig.json', JSON.stringify({ compilerOptions: {} }))
    await fs.create(
      'adonisrc.ts',
      `import { defineConfig } from '@adonisjs/core/app'\n\nexport default defineConfig({})\n`
    )
    const { AceFactory } = await import('@adonisjs/core/factories')
    const { default: Configure } = await import('@adonisjs/core/commands/configure')
    const ace = await new AceFactory().make(fs.baseUrl, { importer: (path) => import(path) })
    ace.ui.switchMode('raw')
    return { ace, Configure }
  }

  async function run(fs: any, args: string[], answer?: number) {
    const { ace, Configure } = await setup(fs)
    const command = await ace.create(Configure, ['@izzyjs/ui', ...args])
    if (answer !== undefined) {
      command.prompt.trap('Which stack does this app use?').chooseOption(answer)
    }
    const { configure } = await import('../configure.js')
    await configure(command as any)
    return command
  }

  test('--stack=livewire writes the stack and prints the Livewire snippet', async ({
    fs,
    assert,
  }) => {
    const command = await run(fs, ['--stack=livewire'])
    const config = await fs.contents('config/ui.ts')
    assert.include(config, "stack: 'livewire',")
    const rc = await fs.contents('adonisrc.ts')
    assert.include(rc, '@izzyjs/ui/ui_provider')
    const logs = command.ui.logger
      .getLogs()
      .map((l: any) => l.message)
      .join('\n')
    assert.include(logs, '@livewireScripts')
    assert.notInclude(logs, 'Alpine.start()')
  })

  test('--stack=alpine writes the stack and prints the Alpine snippet', async ({ fs, assert }) => {
    const command = await run(fs, ['--stack=alpine'])
    assert.include(await fs.contents('config/ui.ts'), "stack: 'alpine',")
    const logs = command.ui.logger
      .getLogs()
      .map((l: any) => l.message)
      .join('\n')
    assert.include(logs, 'Alpine.start()')
  })

  test('asks for the stack when no flag is given', async ({ fs, assert }) => {
    await run(fs, [], 0)
    assert.include(await fs.contents('config/ui.ts'), "stack: 'livewire',")
  })

  test('rejects an unknown stack without writing files', async ({ fs, assert }) => {
    const command = await run(fs, ['--stack=vue'])
    assert.equal(command.exitCode, 1)
    assert.isFalse(await fs.exists('config/ui.ts'))
  })

  test('defineConfig defaults to the alpine stack', ({ assert }) => {
    assert.equal(defineConfig().stack, 'alpine')
    assert.equal(defineConfig({ stack: 'livewire' }).stack, 'livewire')
  })
})
