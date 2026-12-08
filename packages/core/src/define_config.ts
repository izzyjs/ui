/**
 * Shape of the icon collection loader: anything that resolves to an Iconify JSON
 * collection (or an ES module whose default export is one).
 */
export type IconCollection = Record<string, any>
export type IconsLoader = () =>
  | IconCollection
  | { default: IconCollection }
  | Promise<IconCollection | { default: IconCollection }>

export interface KoreConfig {
  /**
   * Directory (relative to the app root) where `kore:add` writes component templates.
   */
  componentsDir: string
  /**
   * Directory (relative to the app root) where `kore:add` writes the JavaScript of
   * Pro elements. The CLI keeps `<jsDir>/pro.js` up to date; import it once from your JS entry.
   */
  jsDir: string
  /**
   * Base URL of the Kore UI registry used for Pro components and `kore:login`.
   * The `KORE_REGISTRY_URL` environment variable takes precedence.
   */
  registryUrl: string
  /**
   * Lazily loads the Iconify collection used by `@svg()` / `svg()` in templates.
   * Pass `false` to skip registering icons.
   */
  icons: IconsLoader | false
}

export const defaultKoreConfig: KoreConfig = {
  componentsDir: 'resources/views/components/kore',
  jsDir: 'resources/js/kore',
  registryUrl: 'https://koreui.dev',
  icons: () => import('@iconify-json/lucide/icons.json' as string, { with: { type: 'json' } }),
}

/**
 * Define the Kore UI configuration (used by `config/kore.ts`).
 */
export function defineConfig(config: Partial<KoreConfig> = {}): KoreConfig {
  return { ...defaultKoreConfig, ...config }
}

/**
 * Resolves the loaded collection, unwrapping ES module namespaces.
 */
export async function resolveIcons(loader: KoreConfig['icons']): Promise<IconCollection | null> {
  if (!loader) return null
  const loaded: any = await loader()
  if (!loaded) return null
  if (loaded.default && typeof loaded.default === 'object' && loaded.default.icons)
    return loaded.default
  return loaded
}
