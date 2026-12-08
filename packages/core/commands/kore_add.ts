import { BaseCommand, args, flags } from '@adonisjs/core/ace'
import type { CommandOptions } from '@adonisjs/core/types/ace'
import { installComponents, LicenseRequiredError } from '../src/installer.js'
import { PRICING_URL, resolveLicenseKey, resolveRegistryUrl } from '../src/auth.js'
import { RegistryError } from '../src/registry_client.js'
import { defineConfig, type KoreConfig } from '../src/define_config.js'
import { findComponent, registry } from '../src/registry.js'

export default class KoreAdd extends BaseCommand {
  static commandName = 'kore:add'
  static description = 'Add Kore UI components (Free from this package, Pro from the registry)'
  static help = [
    'Free components are copied from the bundled templates (works offline).',
    'Pro components are downloaded from the Kore UI registry with your license key (see kore:login).',
    '{{ binaryName }} kore:add button dialog',
    '{{ binaryName }} kore:add select date-picker',
    '{{ binaryName }} kore:add --all --force',
  ]
  static options: CommandOptions = { startApp: false }

  @args.spread({ description: 'Component names', required: false })
  declare names: string[]

  @flags.boolean({ description: 'Overwrite existing files' })
  declare force: boolean

  @flags.boolean({ description: 'Add every component (Pro ones only with a license key)' })
  declare all: boolean

  #config(): KoreConfig {
    let userConfig: Partial<KoreConfig> | undefined
    try {
      userConfig = this.app.config.get<Partial<KoreConfig> | undefined>('kore', undefined)
    } catch {}
    return defineConfig(userConfig ?? {})
  }

  async run() {
    const names = this.names ?? []
    if (!this.all && names.length === 0) {
      this.logger.error(
        `Specify at least one component, or use --all. Valid names: ${registry.map((item) => item.name).join(', ')}`
      )
      this.exitCode = 1
      return
    }

    const config = this.#config()
    const registryUrl = resolveRegistryUrl(config.registryUrl)
    const wantsPro = this.all || names.some((name) => findComponent(name)?.tier === 'pro')
    const license = wantsPro ? await resolveLicenseKey() : null

    try {
      const report = await installComponents({
        names,
        all: this.all,
        force: this.force,
        viewsDir: this.app.makePath(config.componentsDir),
        jsDir: this.app.makePath(config.jsDir),
        registryUrl,
        key: license?.key,
      })
      for (const result of report.results) {
        const relative = this.app.relativePath(result.destination)
        if (result.status === 'skipped') {
          this.logger.action(`create ${relative}`).skipped('skipped (exists)')
        } else if (result.status === 'overwritten') {
          this.logger.action(`overwrite ${relative}`).succeeded()
        } else {
          this.logger.action(`create ${relative}`).succeeded()
        }
      }
      if (report.proEntry) {
        const relative = this.app.relativePath(report.proEntry.path)
        if (report.proEntry.status === 'unchanged') {
          this.logger.action(`update ${relative}`).skipped('up to date')
        } else {
          this.logger
            .action(`${report.proEntry.status === 'created' ? 'create' : 'update'} ${relative}`)
            .succeeded()
        }
        if (report.proEntry.status === 'created') {
          this.logger.info(
            `Import ${relative} once from your JS entry, after '@kore-ui/core/client' (e.g. import './kore/pro.js').`
          )
        }
      }
      if (report.skippedPro.length) {
        this.logger.info(
          `Skipped ${report.skippedPro.length} Pro components (no license key). Run "node ace kore:login" or see ${PRICING_URL}`
        )
      }
    } catch (error) {
      this.exitCode = 1
      if (error instanceof LicenseRequiredError) {
        this.logger.error(error.message)
        return
      }
      if (error instanceof RegistryError && error.code === 'E_KORE_UNAUTHORIZED') {
        const hint =
          license?.source === 'env'
            ? 'Check the KORE_LICENSE_KEY environment variable'
            : 'Run "node ace kore:login" with a valid key'
        this.logger.error(`${error.message}\n${hint}, or renew your license at ${PRICING_URL}`)
        return
      }
      this.logger.error((error as Error).message)
    }
  }
}
