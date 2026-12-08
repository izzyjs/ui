import { test } from '@japa/runner'
import { AceFactory } from '@adonisjs/core/factories'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import KoreAdd from '../commands/kore_add.js'
import { installComponents } from '../src/installer.js'
import { freeRegistry } from '../src/registry.js'

const DIR = 'resources/views/components/kore'

async function makeAce(baseUrl: URL) {
  const ace = await new AceFactory().make(baseUrl, { importer: (path) => import(path) })
  ace.ui.switchMode('raw')
  return ace
}

test.group('kore:add (Free, offline)', (group) => {
  const saved = { ...process.env }
  group.each.setup(() => {
    process.env.KORE_REGISTRY_URL = 'http://127.0.0.1:9' // nothing listens there: Free must stay offline
    delete process.env.KORE_LICENSE_KEY
  })
  group.each.teardown(() => {
    process.env = { ...saved }
  })

  test('writes the component and its dependencies into the components dir', async ({
    fs,
    assert,
  }) => {
    const ace = await makeAce(fs.baseUrl)
    const command = await ace.create(KoreAdd, ['confirm-dialog'])
    await command.exec()
    command.assertSucceeded()
    for (const file of [
      'confirm-dialog.edge',
      'dialog.edge',
      'dialog-trigger.edge',
      'button.edge',
    ]) {
      await assert.fileExists(`${DIR}/${file}`)
    }
    await assert.fileNotExists(`${DIR}/menu.edge`)
    await assert.fileNotExists('resources/js/kore/pro.js')
    const source = await readFile(join(fs.basePath, DIR, 'button.edge'), 'utf-8')
    assert.include(source, 'data-kore="button"')
    command.assertLogMatches(/create .*button\.edge/)
  })

  test('skips existing files unless --force', async ({ fs, assert }) => {
    await mkdir(join(fs.basePath, DIR), { recursive: true })
    await writeFile(join(fs.basePath, DIR, 'badge.edge'), 'CUSTOMISED')
    const ace = await makeAce(fs.baseUrl)

    const first = await ace.create(KoreAdd, ['badge'])
    await first.exec()
    first.assertSucceeded()
    first.assertLogMatches(/skipped \(exists\)/)
    assert.equal(await readFile(join(fs.basePath, DIR, 'badge.edge'), 'utf-8'), 'CUSTOMISED')

    const forced = await ace.create(KoreAdd, ['badge', '--force'])
    await forced.exec()
    forced.assertSucceeded()
    assert.include(
      await readFile(join(fs.basePath, DIR, 'badge.edge'), 'utf-8'),
      'data-kore="badge"'
    )
  })

  test('--all without a key adds every Free template and mentions the Pro ones', async ({
    fs,
    assert,
  }) => {
    const ace = await makeAce(fs.baseUrl)
    const command = await ace.create(KoreAdd, ['--all'])
    await command.exec()
    command.assertSucceeded()
    for (const entry of freeRegistry)
      for (const file of entry.files) await assert.fileExists(`${DIR}/${file}`)
    await assert.fileNotExists(`${DIR}/select.edge`)
    command.assertLogMatches(/Skipped \d+ Pro components \(no license key\)/)
  })

  test('unknown names fail with exit code 1 and list valid names', async ({ fs }) => {
    const ace = await makeAce(fs.baseUrl)
    const command = await ace.create(KoreAdd, ['buton'])
    await command.exec()
    command.assertFailed()
    command.assertLogMatches(/Unknown component: buton\. Valid names: button, button-row/)
  })

  test('sub-component names resolve to their parent entry', async ({ fs, assert }) => {
    const ace = await makeAce(fs.baseUrl)
    const command = await ace.create(KoreAdd, ['tab-panel'])
    await command.exec()
    command.assertSucceeded()
    await assert.fileExists(`${DIR}/tabs.edge`)
    await assert.fileExists(`${DIR}/tab-panel.edge`)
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
