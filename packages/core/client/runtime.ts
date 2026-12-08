/**
 * Kore UI client runtime — the stable API shared by Free (`@kore-ui/core`) and Pro elements.
 *
 *   import { KoreElement, KoreFormElement, define, openFloating } from '@kore-ui/core/client/runtime'
 *
 * Everything exported here is public and semver-covered: removing or changing the behaviour of an export is a
 * major version bump. Pro element bundles import only from this module, so a single copy of the runtime (and of the
 * base classes) is shared by every element on the page.
 *
 * Surface:
 * - Elements: `KoreElement` (light-DOM base: per-connection AbortSignal via `setup(signal)` / `teardown()`, parts,
 *   `emit`, i18n `text()`), `KoreFormElement<V>` (form association via ElementInternals, `.value`, reflected
 *   `value` attribute, input/change events, reset/restore), `define(name, ctor)` (idempotent registration).
 * - Events: `emit`, `fireValueEvents`.
 * - Focus & DOM: `focusables`, `ensureId`, `uniqueId`, `resolveTrigger`, `boolAttr`, `prefersReducedMotion`.
 * - Positioning: `openFloating` (top-layer `popover="manual"` panels with flip / shift), `computePosition`,
 *   `parsePlacement`.
 * - Keyboard & filtering: `matchesShortcut`, `typeahead`, `normalize`, `score`, `matches`, `filterItems`.
 * - Styles: `adoptStyles(key, css)` (one `<style>` per key, inside `@layer base`).
 * - Global API: `installGlobal` (`window.Kore`: dialogs, toasts, `data-kore-open` / `data-kore-close`).
 */
export {
  KoreElement,
  KoreFormElement,
  define,
  emit,
  fireValueEvents,
  uniqueId,
  ensureId,
  focusables,
  boolAttr,
  prefersReducedMotion,
  resolveTrigger,
} from './lib/base.js'
export { openFloating, type FloatingHandle, type FloatingOptions } from './lib/floating.js'
export {
  computePosition,
  parsePlacement,
  type Placement,
  type Side,
  type Align,
  type Rect,
  type Size,
  type PositionOptions,
  type PositionResult,
} from './lib/position.js'
export { matchesShortcut } from './lib/keys.js'
export { normalize, score, matches, filterItems, typeahead, type FilterItem } from './lib/filter.js'
export { installGlobal, type KoreApi, type ToastOptions } from './lib/global.js'
export { adoptStyles } from './lib/styles.js'

/** Version of the runtime API (follows the @kore-ui/core package version). */
export const RUNTIME_VERSION = '0.2.0'
