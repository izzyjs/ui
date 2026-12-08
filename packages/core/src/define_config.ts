/**
 * Shape of the icon collection loader: anything that resolves to an Iconify JSON
 * collection (or an ES module whose default export is one).
 */
export type IconCollection = Record<string, any>
export type IconsLoader = () =>
  | IconCollection
  | { default: IconCollection }
  | Promise<IconCollection | { default: IconCollection }>

/**
 * Front-end stack the app uses next to Izzy UI.
 *   - `livewire`: adonisjs-livewire (Alpine.js comes bundled with it)
 *   - `alpine`: Alpine.js on its own, no Livewire
 */
export const STACKS = ['livewire', 'alpine'] as const
export type IzzyStack = (typeof STACKS)[number]

export interface IzzyConfig {
  /**
   * Front-end stack chosen by `node ace configure @izzyjs/ui`. Exposed to templates as `$ui.stack`.
   */
  stack: IzzyStack
  /**
   * Directory (relative to the app root) where `ui:add` writes component templates.
   */
  componentsDir: string
  /**
   * Directory (relative to the app root) where `ui:add` writes the JavaScript of
   * Pro elements. The CLI keeps `<jsDir>/pro.js` up to date; import it once from your JS entry.
   */
  jsDir: string
  /**
   * Base URL of the Izzy UI registry used for Pro components and `ui:login`.
   * The `IZZY_REGISTRY_URL` environment variable takes precedence.
   */
  registryUrl: string
  /**
   * Lazily loads the Iconify collection used by `@svg()` / `svg()` in templates.
   * Pass `false` to skip registering icons.
   */
  icons: IconsLoader | false
}

export const defaultIzzyConfig: IzzyConfig = {
  stack: 'alpine',
  componentsDir: 'resources/views/components/ui',
  jsDir: 'resources/js/izzy',
  registryUrl: 'https://ui.izzyjs.com',
  icons: () => import('@iconify-json/lucide/icons.json' as string, { with: { type: 'json' } }),
}

/**
 * Define the Izzy UI configuration (used by `config/ui.ts`).
 */
export function defineConfig(config: Partial<IzzyConfig> = {}): IzzyConfig {
  return { ...defaultIzzyConfig, ...config }
}

/**
 * Resolves the loaded collection, unwrapping ES module namespaces.
 */
export async function resolveIcons(loader: IzzyConfig['icons']): Promise<IconCollection | null> {
  if (!loader) return null
  const loaded: any = await loader()
  if (!loaded) return null
  if (loaded.default && typeof loaded.default === 'object' && loaded.default.icons)
    return loaded.default
  return loaded
}
