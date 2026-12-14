import { test } from '@japa/runner'
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import {
  componentStatus,
  devtoolsTabScript,
  overviewCard,
  registerDevtools,
  type DevtoolsPanelLike,
} from '../src/devtools.js'
import { registryRoot } from '../src/registry.js'
import { rewriteNamespace } from '../src/installer.js'

const DIR = 'resources/views/components/ui'

function fakePanel() {
  const calls = {
    tabs: [] as any[],
    rpcs: new Map<string, any>(),
    tools: new Map<string, any>(),
    sections: [] as any[],
    commands: [] as any[],
  }
  const panel: DevtoolsPanelLike = {
    registerTab: (tab) => calls.tabs.push(tab),
    rpc: (name, handler, options) => {
      calls.rpcs.set(name, handler)
      if (options?.mcp) calls.tools.set(options.mcp.name ?? name, name)
    },
    addOverviewSection: (section) => calls.sections.push(section),
    registerCommand: (command) => calls.commands.push(command),
  }
  return { panel, calls }
}

test.group('Devtools', () => {
  test('compares installed templates with the ones this version ships', async ({ assert, fs }) => {
    const shipped = await readFile(join(registryRoot, 'ui', 'button.edge'), 'utf-8')
    await fs.create(`${DIR}/button.edge`, shipped)
    await fs.create(
      `${DIR}/badge.edge`,
      `${await readFile(join(registryRoot, 'ui', 'badge.edge'), 'utf-8')}\n<!-- mine -->`
    )
    await fs.create(`${DIR}/menu/index.edge`, rewriteNamespace('x', 'ui'))
    await fs.create('resources/views/pages/home.edge', '@ui.menuItem()\n@end')

    const status = await componentStatus({
      componentsDir: join(fs.basePath, DIR),
      viewsDir: join(fs.basePath, 'resources/views'),
      componentsLabel: DIR,
    })
    const byName = new Map(status.components.map((item) => [item.name, item]))
    assert.deepEqual(byName.get('button')!.files, [{ path: 'button.edge', state: 'same' }])
    assert.equal(byName.get('badge')!.files[0].state, 'changed')
    assert.equal(
      byName.get('menu')!.files.find((file) => file.path === 'menu/index.edge')!.state,
      'changed'
    )
    assert.isTrue(byName.get('menu')!.files.some((file) => file.state === 'missing'))
    assert.isFalse(byName.has('dialog'))
    assert.equal(status.componentsDir, DIR)
    assert.equal(status.namespace, 'ui')
    assert.equal(status.totals.same, 1)
    assert.equal(status.layout.rewrites, 1)
    assert.match(status.version, /^\d+\.\d+\.\d+/)
  })

  test('rewrites the namespace before comparing', async ({ assert, fs }) => {
    const dir = 'resources/views/components/admin/kit'
    const shipped = await readFile(join(registryRoot, 'ui', 'dialog/index.edge'), 'utf-8')
    await fs.create(`${dir}/dialog/index.edge`, rewriteNamespace(shipped, 'admin.kit'))
    const status = await componentStatus({
      componentsDir: join(fs.basePath, dir),
      viewsDir: join(fs.basePath, 'resources/views'),
    })
    assert.equal(status.namespace, 'admin.kit')
    const dialog = status.components.find((item) => item.name === 'dialog')!
    assert.equal(dialog.files.find((file) => file.path === 'dialog/index.edge')!.state, 'same')
  })

  test('the Overview card points at ui:migrate when files are on the 0.2 layout', async ({
    assert,
    fs,
  }) => {
    await fs.create(`${DIR}/menu-item.edge`, 'old')
    const card = await overviewCard({
      componentsDir: join(fs.basePath, DIR),
      viewsDir: join(fs.basePath, 'resources/views'),
      componentsLabel: DIR,
    })
    assert.isTrue(card.items.some((item) => /0\.2 layout/.test(item.text)))
    assert.deepInclude(card.actions, { label: 'Show migration plan', command: 'ui:migrate' })
    assert.deepInclude(card.actions, { label: 'Open Izzy UI', tab: 'izzy-ui' })
  })

  test('registers a tab, an RPC, an Overview card and two commands', async ({ assert, fs }) => {
    const { panel, calls } = fakePanel()
    registerDevtools(panel, {
      componentsDir: join(fs.basePath, DIR),
      viewsDir: join(fs.basePath, 'resources/views'),
    })
    assert.equal(calls.tabs[0].id, 'izzy-ui')
    assert.equal(calls.tabs[0].source, '@izzyjs/ui')
    assert.isTrue(existsSync(devtoolsTabScript))
    assert.isTrue(calls.rpcs.has('izzy-ui:status'))
    assert.equal(calls.tools.get('izzy_ui_components'), 'izzy-ui:status')
    assert.equal(calls.sections[0].id, 'izzy-ui')
    assert.deepEqual(
      calls.commands.map((command) => command.name),
      ['ui:add', 'ui:migrate']
    )
    const add = calls.commands[0]
    assert.isTrue(add.writes)
    assert.isTrue(add.args[0].pattern.test('menu'))
    assert.isTrue(add.args[0].pattern.test('menu/item'))
    assert.isFalse(add.args[0].pattern.test('../x'))
    /* The first variant runs when none is picked, so it must not write. */
    const migrate = calls.commands[1]
    assert.deepEqual(migrate.variants[0], { label: 'Show plan', flags: ['--dry-run'] })
    assert.isTrue(migrate.variants[1].writes)
  })
})
