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

  /** Adds the Izzy UI tab to the adonisjs-livewire devtools panel, when the app has one. */
  async ready() {
    if (this.app.inProduction) return
    const container = this.app.container as any
    if (!container.hasBinding?.('livewire.devtools.panel')) return
    try {
      const { registerDevtools } = await import('../src/devtools.js')
      const panel = await container.make('livewire.devtools.panel')
      const config = this.getConfig()
      registerDevtools(panel, {
        componentsDir: this.app.makePath(config.componentsDir),
        viewsDir: this.app.viewsPath(),
        componentsLabel: config.componentsDir,
      })
    } catch (error) {
      console.warn('[izzy] could not add the devtools tab:', (error as Error).message)
    }
  }
}
