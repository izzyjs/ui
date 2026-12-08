import { BaseCommand } from '@adonisjs/core/ace'
import type { CommandOptions } from '@adonisjs/core/types/ace'
import { authFilePath, deleteAuth } from '../src/auth.js'

export default class IzzyLogout extends BaseCommand {
  static commandName = 'izzy:logout'
  static description = 'Remove the stored Izzy UI Pro license key'
  static options: CommandOptions = { startApp: false }

  async run() {
    const removed = await deleteAuth()
    if (removed) this.logger.success(`Removed ${authFilePath()}`)
    else this.logger.info('No stored license key')
    if (process.env.IZZY_LICENSE_KEY) {
      this.logger.warning(
        'IZZY_LICENSE_KEY is still set in the environment and will keep being used'
      )
    }
  }
}
