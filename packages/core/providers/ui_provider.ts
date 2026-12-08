import type { ApplicationService } from '@adonisjs/core/types'
import { izzyHelpers } from '../src/helpers.js'
import { defineConfig, resolveIcons, type IzzyConfig } from '../src/define_config.js'

/**
 * Registers the `$ui` Edge global and the edge-iconify plugin.
 * Never throws when the config file (or the icon collection) is missing.
 */
export default class IzzyProvider {
  constructor(protected app: ApplicationService) {}

  protected getConfig(): IzzyConfig {
    let userConfig: Partial<IzzyConfig> | undefined
    try {
      userConfig = this.app.config.get<Partial<IzzyConfig> | undefined>('ui', undefined)
    } catch {
      userConfig = undefined
    }
    return defineConfig(userConfig ?? {})
  }

  async boot() {
    const config = this.getConfig()
    const { default: edge } = await import('edge.js')
    edge.global('$ui', { ...izzyHelpers, stack: config.stack })

    try {
      const { edgeIconify, addCollection } = await import('edge-iconify')
      edge.use(edgeIconify)
      const icons = await resolveIcons(config.icons)
      if (icons) addCollection(icons as any)
    } catch (error) {
      if (this.app.inDev) {
        console.warn('[izzy] could not register icons:', (error as Error).message)
      }
    }
  }
}
