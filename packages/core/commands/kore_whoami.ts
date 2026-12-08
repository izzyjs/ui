import { BaseCommand } from '@adonisjs/core/ace'
import type { CommandOptions } from '@adonisjs/core/types/ace'
import { maskKey, PRICING_URL, resolveLicenseKey, resolveRegistryUrl } from '../src/auth.js'
import { defineConfig, type KoreConfig } from '../src/define_config.js'
import { RegistryClient, RegistryError } from '../src/registry_client.js'

export default class KoreWhoami extends BaseCommand {
  static commandName = 'kore:whoami'
  static description = 'Show the Kore UI Pro license in use'
  static options: CommandOptions = { startApp: false }

  async run() {
    const license = await resolveLicenseKey()
    if (!license) {
      this.logger.info(`Not logged in. Run "node ace kore:login" (licenses: ${PRICING_URL})`)
      return
    }
    let userConfig: Partial<KoreConfig> | undefined
    try {
      userConfig = this.app.config.get<Partial<KoreConfig> | undefined>('kore', undefined)
    } catch {}
    const registryUrl = resolveRegistryUrl(defineConfig(userConfig ?? {}).registryUrl)
    const source = license.source === 'env' ? 'KORE_LICENSE_KEY' : 'stored key'
    try {
      const result = await new RegistryClient(registryUrl).verify(license.key)
      const who = result.user.fullName
        ? `${result.user.fullName} <${result.user.email}>`
        : result.user.email
      this.logger.log(
        `User:     ${who}${result.user.githubUsername ? ` (@${result.user.githubUsername})` : ''}`
      )
      this.logger.log(
        `License:  ${result.license.status}${result.license.expiresAt ? `, expires ${result.license.expiresAt}` : ''}`
      )
      this.logger.log(`Key:      ${maskKey(license.key)} (${source})`)
      this.logger.log(`Registry: ${registryUrl}`)
    } catch (error) {
      this.exitCode = 1
      if (error instanceof RegistryError && error.code === 'E_KORE_UNAUTHORIZED') {
        this.logger.error(
          `The ${source} (${maskKey(license.key)}) is invalid, revoked or expired. Run "node ace kore:login" or see ${PRICING_URL}`
        )
        return
      }
      this.logger.error((error as Error).message)
    }
  }
}
