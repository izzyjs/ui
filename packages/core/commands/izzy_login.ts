import { BaseCommand, flags } from '@adonisjs/core/ace'
import type { CommandOptions } from '@adonisjs/core/types/ace'
import { isValidKeyFormat, PRICING_URL, resolveRegistryUrl, writeAuth } from '../src/auth.js'
import { defineConfig, type IzzyConfig } from '../src/define_config.js'
import { RegistryClient, RegistryError } from '../src/registry_client.js'

export default class IzzyLogin extends BaseCommand {
  static commandName = 'izzy:login'
  static description = 'Store your Izzy UI Pro license key (verified against the registry)'
  static help = [
    'Prompts for the key (hidden input) unless --key is given. The key is stored in',
    '~/.config/izzy-ui/auth.json with mode 0600. IZZY_LICENSE_KEY overrides it (CI).',
    '{{ binaryName }} izzy:login',
  ]
  static options: CommandOptions = { startApp: false }

  @flags.string({ description: 'License key (skips the prompt)' })
  declare key?: string

  async run() {
    let userConfig: Partial<IzzyConfig> | undefined
    try {
      userConfig = this.app.config.get<Partial<IzzyConfig> | undefined>('izzy', undefined)
    } catch {}
    const registryUrl = resolveRegistryUrl(defineConfig(userConfig ?? {}).registryUrl)

    const key = String(
      this.key ?? (await this.prompt.secure('Izzy UI Pro license key')) ?? ''
    ).trim()
    if (!isValidKeyFormat(key)) {
      this.logger.error(
        `That does not look like a Izzy UI Pro license key (expected "izzy_pro_" followed by 32 hex characters). Get one at ${PRICING_URL}`
      )
      this.exitCode = 1
      return
    }

    try {
      const result = await new RegistryClient(registryUrl).verify(key)
      const file = await writeAuth({ registryUrl, key })
      const who = result.user.fullName
        ? `${result.user.fullName} <${result.user.email}>`
        : result.user.email
      const until = result.license.expiresAt ? `until ${result.license.expiresAt}` : 'no expiry'
      this.logger.success(`Logged in as ${who} (license ${result.license.status}, ${until})`)
      this.logger.info(`Key saved to ${file}`)
    } catch (error) {
      this.exitCode = 1
      if (error instanceof RegistryError && error.code === 'E_IZZY_UNAUTHORIZED') {
        this.logger.error(
          `This license key is invalid, revoked or expired. Manage your license at ${PRICING_URL}`
        )
        return
      }
      this.logger.error((error as Error).message)
    }
  }
}
