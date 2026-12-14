import { test } from '@japa/runner'
import { AceFactory } from '@adonisjs/core/factories'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { Edge } from 'edge.js'
import IzzyMigrate from '../commands/ui_migrate.js'
import { LAYOUT_MOVES, migrateLayout, renameTags, TAG_RENAMES } from '../src/migrate.js'
import { findComponent, freeRegistry } from '../src/registry.js'

const DIR = 'resources/views/components/ui'

async function makeAce(baseUrl: URL) {
  const ace = await new AceFactory().make(baseUrl, { importer: (path) => import(path) })
  ace.ui.switchMode('raw')
  return ace
}

test.group('ui:migrate', () => {
  test('every moved file belongs to a registry entry and lands in that entry’s folder', ({
    assert,
  }) => {
    for (const move of LAYOUT_MOVES) {
      const entry = findComponent(move.from)
      assert.exists(entry, move.from)
      assert.isTrue(move.to.startsWith(`${entry!.name}/`), `${move.from} → ${move.to}`)
    }
    for (const entry of freeRegistry)
      for (const file of entry.files)
        if (file.replace(/\.edge$/, '') !== entry.name && !LAYOUT_MOVES.some((m) => m.to === file))
          assert.fail(`${file} (part of ${entry.name}) is not on the folder layout`)
  })

  test('renames part tags and keeps roots, other text and longer names', ({ assert }) => {
    assert.deepInclude(TAG_RENAMES, ['menuItem', 'menu.item'])
    assert.deepInclude(TAG_RENAMES, ['tabPanel', 'tabs.panel'])
    assert.deepInclude(TAG_RENAMES, ['inputAddon', 'inputGroup.addon'])
    assert.isFalse(TAG_RENAMES.some(([from]) => from === 'menu'))
    const source = [
      "@ui.menu({ label: 'x' })",
      "  @ui.menuItem({ value: 'a' })",
      '  @end',
      '  @!ui.menuDivider()',
      '  @!ui.menuItems()',
      '  @!other.menuItem()',
      '  email@ui.menuItem(',
      '@end',
      '@!ui.tabPanel ({})',
    ].join('\n')
    assert.equal(
      renameTags(source, 'ui'),
      [
        "@ui.menu({ label: 'x' })",
        "  @ui.menu.item({ value: 'a' })",
        '  @end',
        '  @!ui.menu.divider()',
        '  @!ui.menuItems()',
        '  @!other.menuItem()',
        '  email@ui.menuItem(',
        '@end',
        '@!ui.tabs.panel ({})',
      ].join('\n')
    )
    assert.equal(renameTags('@!admin.kit.menuItem()', 'admin.kit'), '@!admin.kit.menu.item()')
  })

  test('moves files with their content and renames tags across the app', async ({ fs, assert }) => {
    await fs.create(`${DIR}/menu.edge`, '<nav>{{{ await $slots.main() }}}</nav>')
    await fs.create(`${DIR}/menu-item.edge`, '<b>mine: {{{ await $slots.main() }}}</b>')
    await fs.create(`${DIR}/menu-sub.edge`, '@ui.menu()\n  @!ui.menuItem()\n@end')
    await fs.create(`${DIR}/button.edge`, '<button></button>')
    await fs.create(
      'resources/views/pages/home.edge',
      '@ui.menu()\n  @ui.menuItem()\n    Edit\n  @end\n@end'
    )

    const ace = await makeAce(fs.baseUrl)
    const command = await ace.create(IzzyMigrate, [])
    await command.exec()
    command.assertSucceeded()

    await assert.fileNotExists(`${DIR}/menu.edge`)
    await assert.fileNotExists(`${DIR}/menu-item.edge`)
    await assert.fileExists(`${DIR}/button.edge`)
    assert.equal(
      await readFile(join(fs.basePath, DIR, 'menu/item.edge'), 'utf-8'),
      '<b>mine: {{{ await $slots.main() }}}</b>'
    )
    assert.equal(
      await readFile(join(fs.basePath, DIR, 'menu/sub.edge'), 'utf-8'),
      '@ui.menu()\n  @!ui.menu.item()\n@end'
    )
    assert.equal(
      await readFile(join(fs.basePath, 'resources/views/pages/home.edge'), 'utf-8'),
      '@ui.menu()\n  @ui.menu.item()\n    Edit\n  @end\n@end'
    )
    command.assertLogMatches(/move .*menu-item\.edge → .*menu\/item\.edge/)
    command.assertLogMatches(/update .*pages\/home\.edge/)

    // The migrated app renders with Edge
    const edge = Edge.create()
    edge.mount(join(fs.basePath, 'resources/views'))
    const html = await edge.render('pages/home')
    assert.include(html, '<nav>')
    assert.include(html, '<b>mine:')

    // Running it again changes nothing
    const again = await ace.create(IzzyMigrate, [])
    await again.exec()
    again.assertSucceeded()
    again.assertLogMatches(/nothing to do/)
  })

  test('--dry-run reports the plan and writes nothing', async ({ fs, assert }) => {
    await fs.create(`${DIR}/tabs.edge`, '<div></div>')
    await fs.create(`${DIR}/tab-panel.edge`, '<section></section>')
    await fs.create('resources/views/page.edge', '@!ui.tabPanel()')

    const ace = await makeAce(fs.baseUrl)
    const command = await ace.create(IzzyMigrate, ['--dry-run'])
    await command.exec()
    command.assertSucceeded()
    command.assertLogMatches(/would move .*tab-panel\.edge → .*tabs\/panel\.edge/)
    command.assertLogMatches(/would update .*page\.edge/)
    command.assertLogMatches(/nothing was written/)
    await assert.fileExists(`${DIR}/tab-panel.edge`)
    await assert.fileNotExists(`${DIR}/tabs/panel.edge`)
    assert.equal(
      await readFile(join(fs.basePath, 'resources/views/page.edge'), 'utf-8'),
      '@!ui.tabPanel()'
    )
  })

  test('both files present: keeps both, and the tags of the old file', async ({ fs, assert }) => {
    await fs.create(`${DIR}/menu-item.edge`, '<li>old</li>')
    await fs.create(`${DIR}/tabs/panel.edge`, '<section>new</section>')
    await fs.create(`${DIR}/tab-panel.edge`, '<section>mine</section>')
    await fs.create('resources/views/page.edge', '@!ui.menuItem()\n@!ui.tabPanel()')

    const ace = await makeAce(fs.baseUrl)
    const command = await ace.create(IzzyMigrate, [])
    await command.exec()
    command.assertSucceeded()

    await assert.fileExists(`${DIR}/menu/item.edge`)
    assert.equal(
      await readFile(join(fs.basePath, DIR, 'tab-panel.edge'), 'utf-8'),
      '<section>mine</section>'
    )
    assert.equal(
      await readFile(join(fs.basePath, 'resources/views/page.edge'), 'utf-8'),
      '@!ui.menu.item()\n@!ui.tabPanel()'
    )
    command.assertLogMatches(/both files exist/)
  })

  test('renames back with the pairs reversed', ({ assert }) => {
    const back = TAG_RENAMES.map(([from, to]) => [to, from] as [string, string])
    const source =
      "@ui.menu.radioGroup()\n  @!ui.menu.radio({ value: 'a' })\n@end\n@!ui.tabs.panel()"
    assert.equal(
      renameTags(source, 'ui', back),
      "@ui.menuRadioGroup()\n  @!ui.menuRadio({ value: 'a' })\n@end\n@!ui.tabPanel()"
    )
    assert.equal(renameTags(renameTags(source, 'ui', back), 'ui'), source)
  })

  test('honours a custom namespace', async ({ fs, assert }) => {
    const componentsDir = join(fs.basePath, 'resources/views/components/admin/kit')
    await fs.create(
      'resources/views/components/admin/kit/accordion-item.edge',
      '<details></details>'
    )
    await fs.create('resources/views/page.edge', '@!admin.kit.accordionItem()')
    const report = await migrateLayout({
      componentsDir,
      viewsDir: join(fs.basePath, 'resources/views'),
    })
    assert.deepEqual(report.moved, [{ from: 'accordion-item.edge', to: 'accordion/item.edge' }])
    await assert.fileExists('resources/views/components/admin/kit/accordion/item.edge')
    assert.equal(
      await readFile(join(fs.basePath, 'resources/views/page.edge'), 'utf-8'),
      '@!admin.kit.accordion.item()'
    )
  })
})
