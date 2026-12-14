import { BaseCommand, flags } from '@adonisjs/core/ace'
import type { CommandOptions } from '@adonisjs/core/types/ace'
import { defineConfig, type IzzyConfig } from '../src/define_config.js'
import { migrateLayout } from '../src/migrate.js'

export default class IzzyMigrate extends BaseCommand {
  static commandName = 'ui:migrate'
  static description =
    'Move installed components to a folder per family and rename their tags (menuItem → menu.item)'
  static help = [
    'Moves files such as menu-item.edge to menu/item.edge, keeping their content,',
    'and renames the tags in every template under resources/views (@ui.menuItem → @ui.menu.item).',
    '{{ binaryName }} ui:migrate --dry-run',
    '{{ binaryName }} ui:migrate',
  ]
  static options: CommandOptions = { startApp: false }

  @flags.boolean({ description: 'Show what would change without writing anything' })
  declare dryRun: boolean

  #config(): IzzyConfig {
    let userConfig: Partial<IzzyConfig> | undefined
    try {
      userConfig = this.app.config.get<Partial<IzzyConfig> | undefined>('ui', undefined)
    } catch {}
    return defineConfig(userConfig ?? {})
  }

  async run() {
    const config = this.#config()
    const componentsDir = this.app.makePath(config.componentsDir)
    const viewsDir = this.app.viewsPath()
    const report = await migrateLayout({ componentsDir, viewsDir, dryRun: this.dryRun })
    const verb = (word: string) => (this.dryRun ? `would ${word}` : word)
    const rel = (path: string) => this.app.relativePath(`${componentsDir}/${path}`)

    for (const move of report.moved)
      this.logger.action(`${verb('move')} ${rel(move.from)} → ${rel(move.to)}`).succeeded()
    for (const file of report.removedAliases)
      this.logger.action(`${verb('remove')} ${rel(file)}`).succeeded()
    for (const file of report.rewritten)
      this.logger
        .action(`${verb('update')} ${this.app.relativePath(`${viewsDir}/${file}`)}`)
        .succeeded()

    if (report.conflicts.length) {
      this.logger.warning(
        `Left as is, because both files exist:\n` +
          report.conflicts.map((move) => `  ${rel(move.from)} and ${rel(move.to)}`).join('\n') +
          `\nKeep the one you use, delete the other and run "node ace ui:migrate" again.`
      )
    }
    const changed = report.moved.length + report.removedAliases.length + report.rewritten.length
    if (!changed && !report.conflicts.length)
      this.logger.info('Already on the folder layout, nothing to do.')
    else if (this.dryRun) this.logger.info('Dry run: nothing was written.')
  }
}
