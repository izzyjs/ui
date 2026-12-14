export { configure } from './configure.js'
export { stubsRoot } from './stubs/main.js'
export { defineConfig, defaultIzzyConfig } from './src/define_config.js'
export { STACKS } from './src/define_config.js'
export type { IzzyConfig, IzzyStack } from './src/define_config.js'
export { izzyHelpers, tv, cx, id, bool, fieldError } from './src/helpers.js'
export {
  registry,
  freeRegistry,
  proRegistry,
  findComponent,
  resolveComponents,
  registryRoot,
  tagFor,
  layoutPath,
  LAYOUT_MOVES,
} from './src/registry.js'
export type { RegistryEntry, Tier, LayoutMove } from './src/registry.js'
export {
  installComponents,
  syncProEntry,
  LicenseRequiredError,
  edgeNamespace,
  rewriteNamespace,
} from './src/installer.js'
export type { InstallOptions, InstallReport, InstallResult } from './src/installer.js'
export { RegistryClient, RegistryError } from './src/registry_client.js'
export type {
  RegistryIndex,
  RegistryIndexItem,
  ProItemPayload,
  RegistryFile,
} from './src/registry_client.js'
export {
  docsRoot,
  loadDocs,
  docKey,
  parseFrontmatter,
  extractExamples,
  extractHeadings,
  slugify,
} from './src/docs.js'
export type { DocPage, DocKind, DocNavItem, DocNavSection, DocExample } from './src/docs.js'
