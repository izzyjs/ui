/**
 * Kore UI client: registers every Free `kore-*` custom element and installs `window.Kore`.
 *   import '@kore-ui/core/client'
 * Per-element entry points are available for lazy loading, e.g. `@kore-ui/core/client/menu`.
 * Pro elements (installed with `node ace kore:add`) build on `@kore-ui/core/client/runtime`.
 */
import { installGlobal } from './runtime.js'

export * from './elements/accordion.js'
export * from './elements/autosize.js'
export * from './elements/copy.js'
export * from './elements/dialog.js'
export * from './elements/dismiss.js'
export * from './elements/field-tools.js'
export * from './elements/menu.js'
export * from './elements/popover.js'
export * from './elements/tabs.js'
export * from './elements/toaster.js'
export * from './elements/tooltip.js'
export { define } from './runtime.js'
export { installGlobal }

if (typeof window !== 'undefined') installGlobal()
