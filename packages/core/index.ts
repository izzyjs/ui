export { configure } from './configure.js'
export { stubsRoot } from './stubs/main.js'
export { defineConfig, defaultKoreConfig } from './src/define_config.js'
export type { KoreConfig } from './src/define_config.js'
export { koreHelpers, tv, cx, id, bool, fieldError } from './src/helpers.js'
export {
  registry,
  freeRegistry,
  proRegistry,
  findComponent,
  resolveComponents,
  registryRoot,
} from './src/registry.js'
export type { RegistryEntry, Tier } from './src/registry.js'
export { installComponents, syncProEntry, LicenseRequiredError } from './src/installer.js'
export type { InstallOptions, InstallReport, InstallResult } from './src/installer.js'
export { RegistryClient, RegistryError } from './src/registry_client.js'
export type {
  RegistryIndex,
  RegistryIndexItem,
  ProItemPayload,
  RegistryFile,
} from './src/registry_client.js'
