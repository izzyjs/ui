import { test } from '@japa/runner'
import { AceFactory } from '@adonisjs/core/factories'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import IzzyAdd from '../commands/ui_add.js'
import { installComponents, edgeNamespace, rewriteNamespace } from '../src/installer.js'
import { freeRegistry } from '../src/registry.js'

const DIR = 'resources/views/components/ui'

async function makeAce(baseUrl: URL) {
  const ace = await new AceFactory().make(baseUrl, { importer: (path) => import(path) })
  ace.ui.switchMode('raw')
  return ace
}

test.group('ui:add (Free, offline)', (group) => {
  const saved = { ...process.env }
  group.each.setup(() => {
    process.env.IZZY_REGISTRY_URL = 'http://127.0.0.1:9' // nothing listens there: Free must stay offline
    delete process.env.IZZY_LICENSE_KEY
  })
  group.each.teardown(() => {
    process.env = { ...saved }
  })

  test('writes the component and its dependencies into the components dir', async ({
    fs,
    assert,
  }) => {
    const ace = await makeAce(fs.baseUrl)
    const command = await ace.create(IzzyAdd, ['confirm-dialog'])
    await command.exec()
    command.assertSucceeded()
    for (const file of [
      'confirm-dialog.edge',
      'dialog/index.edge',
      'dialog/trigger.edge',
      'button.edge',
    ]) {
      await assert.fileExists(`${DIR}/${file}`)
    }
    await assert.fileNotExists(`${DIR}/menu/index.edge`)
    await assert.fileNotExists('resources/js/izzy/pro.js')
    const source = await readFile(join(fs.basePath, DIR, 'button.edge'), 'utf-8')
    assert.include(source, 'data-izzy="button"')
    command.assertLogMatches(/create .*button\.edge/)
  })

  test('skips existing files unless --force', async ({ fs, assert }) => {
    await mkdir(join(fs.basePath, DIR), { recursive: true })
    await writeFile(join(fs.basePath, DIR, 'badge.edge'), 'CUSTOMISED')
    const ace = await makeAce(fs.baseUrl)

    const first = await ace.create(IzzyAdd, ['badge'])
    await first.exec()
    first.assertSucceeded()
    first.assertLogMatches(/skipped \(exists\)/)
    assert.equal(await readFile(join(fs.basePath, DIR, 'badge.edge'), 'utf-8'), 'CUSTOMISED')

    const forced = await ace.create(IzzyAdd, ['badge', '--force'])
    await forced.exec()
    forced.assertSucceeded()
    assert.include(
      await readFile(join(fs.basePath, DIR, 'badge.edge'), 'utf-8'),
      'data-izzy="badge"'
    )
  })

  test('--all without a key adds every Free template and mentions the Pro ones', async ({
    fs,
    assert,
  }) => {
    const ace = await makeAce(fs.baseUrl)
    const command = await ace.create(IzzyAdd, ['--all'])
    await command.exec()
    command.assertSucceeded()
    for (const entry of freeRegistry)
      for (const file of entry.files) await assert.fileExists(`${DIR}/${file}`)
    await assert.fileNotExists(`${DIR}/select.edge`)
    command.assertLogMatches(/Skipped \d+ Pro components \(no license key\)/)
  })

  test('unknown names fail with exit code 1 and list valid names', async ({ fs }) => {
    const ace = await makeAce(fs.baseUrl)
    const command = await ace.create(IzzyAdd, ['buton'])
    await command.exec()
    command.assertFailed()
    command.assertLogMatches(/Unknown component: buton\. Valid names: button, button-row/)
  })

  test('sub-component names resolve to their parent entry', async ({ fs, assert }) => {
    const ace = await makeAce(fs.baseUrl)
    const command = await ace.create(IzzyAdd, ['tab-panel'])
    await command.exec()
    command.assertSucceeded()
    await assert.fileExists(`${DIR}/tabs/index.edge`)
    await assert.fileExists(`${DIR}/tabs/panel.edge`)
  })

  test('accepts dotted, camel-case and slash spellings of sub-component names', async ({
    fs,
    assert,
  }) => {
    const ace = await makeAce(fs.baseUrl)
    const command = await ace.create(IzzyAdd, ['menu.item', 'tabs/panel', 'accordionItem'])
    await command.exec()
    command.assertSucceeded()
    for (const file of [
      'menu/index.edge',
      'menu/item.edge',
      'tabs/index.edge',
      'tabs/panel.edge',
      'accordion/index.edge',
      'accordion/item.edge',
    ])
      await assert.fileExists(`${DIR}/${file}`)
  })

  test('refuses to add a flat template when a folder already gives its tag', async ({
    fs,
    assert,
  }) => {
    await fs.create(`${DIR}/button/index.edge`, '<button>mine</button>')
    const ace = await makeAce(fs.baseUrl)
    const command = await ace.create(IzzyAdd, ['button', '--force'])
    await command.exec()
    command.assertFailed()
    command.assertLogMatches(/button\.edge and button\/index\.edge give the same tag/)
    await assert.fileNotExists(`${DIR}/button.edge`)
  })

  test('installComponents honours a custom target dir', async ({ fs, assert }) => {
    const report = await installComponents({
      names: ['input'],
      targetDir: join(fs.basePath, 'custom'),
    })
    assert.deepEqual(report.results.map((r) => r.file).sort(), ['form-field.edge', 'input.edge'])
    const again = await installComponents({
      names: ['input'],
      targetDir: join(fs.basePath, 'custom'),
    })
    assert.isTrue(again.results.every((r) => r.status === 'skipped'))
  })
})

test.group('ui:add · Edge namespace', () => {
  test('derives the namespace from the components dir', ({ assert }) => {
    assert.equal(edgeNamespace('/app/resources/views/components/ui'), 'ui')
    assert.equal(edgeNamespace('/app/resources/views/components/izzy'), 'izzy')
    assert.equal(edgeNamespace('/app/resources/views/components/admin/my-kit'), 'admin.myKit')
    assert.equal(edgeNamespace('/somewhere/else/widgets'), 'widgets')
  })

  test('rewrites references between templates, leaving other text alone', ({ assert }) => {
    const source =
      "@ui.button({ tone: 'brand' })\n@!ui.kbd({ keys: 'K' })\n@uiHelper() user@ui.dev data-izzy=\"x\""
    assert.equal(rewriteNamespace(source, 'ui'), source)
    assert.equal(
      rewriteNamespace(source, 'izzy'),
      "@izzy.button({ tone: 'brand' })\n@!izzy.kbd({ keys: 'K' })\n@uiHelper() user@ui.dev data-izzy=\"x\""
    )
  })

  test('installs templates under a custom namespace', async ({ fs, assert }) => {
    const viewsDir = join(fs.basePath, 'resources/views/components/kit')
    await installComponents({ names: ['confirm-dialog', 'input'], viewsDir })
    const dialog = await readFile(join(viewsDir, 'confirm-dialog.edge'), 'utf-8')
    const input = await readFile(join(viewsDir, 'input.edge'), 'utf-8')
    assert.notMatch(dialog, /@!?ui\.[a-zA-Z]/)
    assert.match(dialog, /@!?kit\.(button|dialog)/)
    assert.match(input, /@!?kit\.formField/)
  })
})
