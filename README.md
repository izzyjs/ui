# Kore UI

**Warm & rounded UI components for AdonisJS 6, Edge.js 6, Livewire and Alpine.js.**

Kore UI is a copy-into-your-app kit made of three parts:

| part | what it is |
|---|---|
| **Edge templates** (`registry/kore/*.edge`) | 49 server-rendered templates (36 components) that you copy into `resources/views/components/kore` with `node ace kore:add` and own from then on. Called as `@kore.button(...)` / `@!kore.input(...)`. |
| **Web Components** (`@kore-ui/core/client`) | 11 dependency-free `kore-*` custom elements (light DOM, morph-safe) that add behaviour to the markup: menus, popovers, tooltips, dialogs, toasts, tabs, accordion, copy and input tools. **9.3 KB min+gzip** for everything, built on a small stable runtime (`@kore-ui/core/client/runtime`). |
| **One CSS file** (`@kore-ui/core/css`) | Tailwind CSS v4 `@theme` tokens (`bg-kore-surface`, `text-kore-ink`, `rounded-kore-control`…) in OKLCH, light + dark, plus a small base layer. |

Interactivity uses **native Custom Elements only**. Alpine.js is *not* required, but everything coexists with Alpine and
Livewire on the same page: value-holding elements expose `.value` and fire `input` / `change`, so `wire:model` and `x-model`
work directly on them, and they submit with native forms through `ElementInternals`.

Kore UI is **free and MIT-licensed**. [Kore UI Pro](#kore-ui-pro) adds advanced components (select, combobox, command
palette, date pickers, editor, charts, data tables, app shell…) that install with the same CLI.

---

## Contents

- [Install](#install)
- [Usage basics](#usage-basics)
- [Livewire & Alpine](#livewire--alpine)
- [Client API (`window.Kore`)](#client-api-windowkore)
- [Server helper (`$kore`)](#server-helper-kore)
- [Design tokens](#design-tokens)
- [Components](#components) — [foundations & forms](#foundations--forms), [overlays & navigation](#overlays--navigation), [data display](#data-display)
- [Kore UI Pro](#kore-ui-pro)
- [Web Components reference](#web-components-reference)
- [Development](#development)
- [Notes and deviations](#notes-and-deviations)

---

## Install

Requirements: Node ≥ 20.6, `@adonisjs/core` ^6, `edge.js` ^6, Tailwind CSS ^4.

```sh
npm i @kore-ui/core
node ace configure @kore-ui/core
```

`configure`:

- installs the missing peers (`tailwind-variants`, `tailwind-merge`, `@iconify-json/lucide`, and `tailwindcss@^4` if absent);
- registers the provider `@kore-ui/core/kore_provider` and the commands `@kore-ui/core/commands` in `adonisrc.ts`;
- creates `config/kore.ts`:

  ```ts
  import { defineConfig } from '@kore-ui/core'

  export default defineConfig({
    componentsDir: 'resources/views/components/kore',
    jsDir: 'resources/js/kore',            // where Pro element JS goes
    registryUrl: 'https://koreui.dev',      // Pro registry (KORE_REGISTRY_URL overrides)
    icons: () => import('@iconify-json/lucide/icons.json', { with: { type: 'json' } }),
  })
  ```

- prints the two lines you add yourself:

  ```css
  /* resources/css/app.css */
  @import "tailwindcss";
  @import "@kore-ui/core/css";
  @source "../views";
  ```

  ```js
  // resources/js/app.js — registers every kore-* element and window.Kore
  import '@kore-ui/core/client'
  ```

  Prefer lazy loading? Import single elements instead (`import '@kore-ui/core/client/menu'`), or use the IIFE build in a
  plain `<script src="…/kore.min.js" defer></script>`.

Then copy the components you need (dependencies are resolved for you):

```sh
node ace kore:add button input dialog          # + their deps (form-field…)
node ace kore:add --all                        # everything
node ace kore:add input --force                # overwrite files you already have
```

Existing files are skipped (`skipped (exists)`) unless `--force` is given; unknown names exit with code 1 and list the
valid names. Free templates are read from the installed package: no network access.

The provider registers the `$kore` Edge global and `edge-iconify` with the configured collection. It works without
`config/kore.ts` (defaults are used).

## Usage basics

```edge
@kore.button({ tone: 'brand', iconStart: 'lucide:plus' })
  New project
@end

@!kore.input({ label: 'Email', name: 'email', type: 'email', required: true, hint: 'We never share it.' })
```

Rules shared by every template:

- The root element carries `data-kore="<name>"`; sub-parts use `data-kore-part="<part>"`.
- Unknown props become attributes on the root or on the actual control (`wire:model`, `x-model`, `id`, `name`,
  `aria-*`, `data-*`…). `class` is merged with tailwind-merge, so your classes win.
- Booleans accept `true`, `'true'`, `''` and `'1'`.
- `size`: `sm | md | lg` (default `md`). `tone`: `neutral | brand | danger | success | warning | info`.
  `appearance`: `solid | soft | outline | plain`. Icons are Iconify names (`lucide:plus`).
- Form controls take `label`, `hint`, `error`, wire `for`/`id`, `aria-describedby` and `aria-invalid`. When `error` is
  omitted it is read from the VineJS flash messages (`errors.<name>`) automatically. `required` shows an `aria-hidden` `*`.
- Hyphenated component files are called with camelCase tags: `menu-item.edge` → `@kore.menuItem(...)`,
  `confirm-dialog.edge` → `@kore.confirmDialog(...)`.

## Livewire & Alpine

Pass `wire:*` / `x-*` attributes as props; they land on the element that owns the value:

```edge
@!kore.input({ label: 'Email', name: 'email', 'wire:model.live': 'email' })
@!kore.nativeSelect({ label: 'Country', name: 'country', options: countries, 'wire:model': 'country' })
@!kore.textarea({ label: 'Notes', name: 'notes', autosize: true, 'wire:model': 'notes' })
@kore.tabs({ items: ['Overview', 'Activity'], 'wire:model': 'tab' }) … @end
@!kore.switch({ label: 'Notifications', name: 'notify', 'x-model': 'notify' })
```

- **Morph-safe**: elements set up in `connectedCallback` and tear down in `disconnectedCallback` (AbortController).
  State that must survive a morph (`open`, `value`, `collapsed`, `index`, `sort`…) is reflected to attributes.
- **Toasts from PHP or Alpine**: `$this->dispatch('kore:toast', message: 'Saved', tone: 'success')` or
  `x-on:click="$dispatch('kore:toast', { message: 'Saved' })"`. Server flash: put an array under the `kore.toasts` flash key
  and `@!kore.toaster()` shows it on load.
- **Dialogs**: `$this->dispatch('kore:dialog-open', id: 'invite')`.
- **Pagination**: `@!kore.pagination({ paginator, wire: true })` renders `wire:click="gotoPage(n)"` buttons.

## Client API (`window.Kore`)

```js
Kore.dialog.open('invite')          // or any element with data-kore-open="invite"
Kore.dialog.close('invite')         // or data-kore-close="invite" (empty: closest dialog)
Kore.toast('Saved', { tone: 'success', title: 'Done', duration: 4000 })  // duration 0 = sticky
Kore.version                        // '0.2.0'
```

Window events listened to: `kore:toast` `{ message, tone, title, duration }` (an array is accepted too),
`kore:dialog-open` / `kore:dialog-close` `{ id }`.
Events emitted by elements (bubbling): `kore:open`, `kore:close`, `kore:select { value, … }`,
and native `input` / `change` on every value change made by the user.

Every user-facing string of an element can be overridden with a `label-*` attribute (e.g. `label-copied="Copié"`,
`label-selected="{n} jours"`), and templates expose the visible texts as props.

## Server helper (`$kore`)

| member | purpose |
|---|---|
| `$kore.tv` | `tv` from tailwind-variants (wired to tailwind-merge) |
| `$kore.cx(...values)` | merge classes: strings, arrays, `{ class: condition }`; falsy dropped; conflicts resolved |
| `$kore.id(prefix)` | unique id per call, e.g. `kore-field-3f9a2c` |
| `$kore.bool(v)` | `true/'true'/''/'1'` → true; `false/'false'/undefined/null/'0'` → false |
| `$kore.fieldError(ctx, name)` | first message of `ctx.flashMessages.get('errors.' + name)` or `null` |
| `$kore.options(list)` / `groups` / `values` / `includes` | normalise option lists (`['a']`, `{ a: 'A' }`, `[{ value, label, group, disabled }]`) |
| `$kore.initials(name)` / `json(v)` | avatar initials, safe JSON for attributes |
| `$kore.pages(current, last, siblings)` / `pageUrl(base, n)` | pagination windows (`[1, null, 4, 5, 6, null, 10]`) and URLs keeping the query string |

## Design tokens

All tokens live in `css/kore.css` under `@theme`, so they are regular Tailwind utilities. Dark mode is the `.dark` class on
`<html>` (`@custom-variant dark (&:where(.dark, .dark *))`).

| token | utility examples | notes |
|---|---|---|
| `--color-kore-canvas / surface / sunken` | `bg-kore-canvas`, `bg-kore-surface`, `bg-kore-sunken` | warm off-white page, white cards, soft fills |
| `--color-kore-ink / ink-soft / line` | `text-kore-ink`, `text-kore-ink-soft`, `border-kore-line` | text and borders |
| `--color-kore-{brand,danger,success,warning,info}` | `bg-kore-brand`, `outline-kore-brand/55` | ember orange brand |
| `…-ink`, `…-soft`, `…-solid`, `…-text` | `text-kore-brand-ink`, `bg-kore-danger-soft`, `bg-kore-brand-solid`, `text-kore-success-text` | text on solid, ≈12% tint, AA-contrast fill and AA-contrast text |
| `--radius-kore-control / panel` | `rounded-kore-control` (14px), `rounded-kore-panel` (20px) | buttons and badges are pills |
| `--shadow-kore-raised / overlay` | `shadow-kore-raised`, `shadow-kore-overlay` | soft warm shadows, no inset highlights |
| `--font-kore` | `font-kore` | Inter Variable stack |
| `--animate-kore-*` | `animate-kore-pop`, `animate-kore-shimmer`, `animate-kore-indeterminate` | all disabled under `prefers-reduced-motion` |

Focus rings are `outline: 3px` of brand at 55% with a 2px offset (`focus-visible` only). Controls are 2 / 2.5 / 3 rem high
with 1.5px borders.

---

## Components

Every example below is a working Edge snippet. The [showcase](showcase/) renders all of them with every tone, appearance
and size in light and dark mode (`pnpm showcase`, then open `showcase/dist/index.html`).

### Foundations & forms

| component | example |
|---|---|
| `button` — tones, appearances, sizes, `iconStart`/`iconEnd`/`iconOnly`, `loading`, `disabled`, `href`, `block`, `shortcut` | `@kore.button({ tone: 'brand', iconStart: 'lucide:plus', loading: saving }) Save @end` |
| `button-row` — joins buttons | `@kore.buttonRow({ label: 'Text alignment' }) … @end` |
| `badge` — tone, appearance (solid/soft/outline), size, icon, `dot`, `removable` | `@kore.badge({ tone: 'success', dot: true }) Active @end` |
| `alert` — tone, title, icon, `variant="inline\|banner"`, actions slot, `dismissible` (`<kore-dismiss>`) | `@kore.alert({ tone: 'warning', title: 'Trial ends soon', dismissible: true }) Upgrade to keep your data. @end` |
| `card` — `title`, `description`, `padding`, `as`, header/footer slots | `@kore.card({ title: 'Billing', description: 'Manage your plan' }) … @end` |
| `heading` / `text` / `link` / `kbd` / `divider` | `@!kore.heading({ level: 2, size: 'xl', text: 'Settings' })` · `@!kore.text({ tone: 'soft', text: '…' })` · `@kore.link({ href: '/docs', external: true }) Docs @end` · `@!kore.kbd({ text: '⌘K' })` · `@!kore.divider({ label: 'or' })` |
| `form-field` — wrapper for custom controls | `@kore.formField({ label: 'Name', for: 'name', error }) <input id="name"> @end` |
| `fieldset` | `@kore.fieldset({ legend: 'Profile', description: 'Public information' }) … @end` |
| `input` — `iconStart`/`iconEnd`, `prefix`/`suffix`, `clearable`, `revealable`, `copyable` (`<kore-field-tools>`), `layout="inline"` | `@!kore.input({ label: 'Search', name: 'q', iconStart: 'lucide:search', clearable: true, 'wire:model.live': 'q' })` |
| `input-group` (+ `input-addon`) | `@kore.inputGroup({ label: 'Website' }) @!kore.inputAddon({ text: 'https://' }) @!kore.input({ name: 'domain' }) @end` |
| `textarea` — `autosize` (`<kore-autosize>`), `maxRows`, `counter` | `@!kore.textarea({ label: 'Bio', name: 'bio', autosize: true, maxlength: 280, counter: true })` |
| `native-select` | `@!kore.nativeSelect({ label: 'Role', name: 'role', options: ['Admin', 'Editor'] })` |
| `checkbox` — `indeterminate`, `description` | `@!kore.checkbox({ label: 'Accept the terms', name: 'terms', required: true })` |
| `checkbox-group` — `variant="list\|cards\|chips"`, `direction` | `@!kore.checkboxGroup({ legend: 'Channels', name: 'channels', options: ['Email', 'SMS'], variant: 'chips' })` |
| `radio-group` — `variant="list\|cards\|segmented"`, `direction` | `@!kore.radioGroup({ legend: 'Plan', name: 'plan', options: plans, variant: 'cards' })` |
| `switch` — checkbox with `role=switch` | `@!kore.switch({ label: 'Email notifications', name: 'notify', checked: true })` |

### Overlays & navigation

| component | example |
|---|---|
| `menu` + `menu-item`, `menu-check`, `menu-radio-group`, `menu-radio`, `menu-label`, `menu-divider`, `menu-sub` — `<kore-menu>` | see below |
| `popover` — `<kore-popover>`, `placement`, `title`, `width`, trigger slot | `@kore.popover({ title: 'Filters', placement: 'bottom-start' }) @slot('trigger') @kore.button() Filters @end @end … @end` |
| `tooltip` — `<kore-tooltip>`, `text`, `shortcut`, `placement` (and `delay` on the element) | `@kore.tooltip({ text: 'Save changes', shortcut: '⌘S' }) @!kore.button({ iconStart: 'lucide:save', iconOnly: true, 'aria-label': 'Save' }) @end` |
| `dialog` + `dialog-trigger` — `<kore-dialog>` on native `<dialog>`, `size`, `persistent`, `closable`, `role`, footer slot | see below |
| `confirm-dialog` — `role=alertdialog`, `tone`, confirm/cancel labels | `@!kore.confirmDialog({ id: 'delete', title: 'Delete project?', message: 'This cannot be undone.', confirmLabel: 'Delete', tone: 'danger', 'wire:click': 'destroy' })` |
| `toaster` — `<kore-toaster>`, `position`, `max`, `duration`, `toasts`, server flash `kore.toasts` | `@!kore.toaster({ position: 'bottom-end' })` once per layout |
| `tabs` + `tab-panel` — `<kore-tabs>`, `appearance="line\|pill\|boxed"`, `orientation`, form-associated | `@kore.tabs({ items: ['Overview', 'Activity'], value: 'Overview', label: 'Project', 'wire:model': 'tab' }) @kore.tabPanel({ value: 'Overview' }) … @end @end` |
| `accordion` + `accordion-item` — `<kore-accordion>` over `<details>`, `type="single\|multiple"`, `appearance` | `@kore.accordion({ type: 'single' }) @kore.accordionItem({ title: 'Is it free?', open: true }) Yes. @end @end` |
| `breadcrumb` + `breadcrumb-item` | `@!kore.breadcrumb({ items: [{ label: 'Home', href: '/', icon: 'lucide:house' }, { label: 'Settings' }] })` |
| `pagination` — links, `simple`, `summary`, Lucid paginator or Livewire (`wire: true`) | `@!kore.pagination({ paginator: posts, summary: true })` · `@!kore.pagination({ page: 3, lastPage: 12, wire: true })` |

```edge
@kore.menu({ id: 'project-menu', trigger: 'Actions', icon: 'lucide:sparkles', label: 'Project actions' })
  @kore.menuItem({ icon: 'lucide:pencil', shortcut: '⌘E', value: 'edit', 'wire:click': 'edit' })
    Edit
  @end
  @kore.menuSub({ label: 'Share', icon: 'lucide:share-2' })
    @kore.menuItem({ value: 'link' })
      Copy link
    @end
  @end
  @kore.menuCheck({ value: 'pinned', checked: true })
    Pinned
  @end
  @!kore.menuDivider()
  @kore.menuItem({ icon: 'lucide:trash-2', tone: 'danger', value: 'delete' })
    Delete
  @end
@end

@kore.dialogTrigger({ target: 'invite', tone: 'brand' })
  Invite people
@end
@kore.dialog({ id: 'invite', title: 'Invite people', description: 'They will get an email.' })
  @!kore.input({ label: 'Email', name: 'email', autofocus: true })
  @slot('footer')
    @kore.button({ appearance: 'outline', 'data-kore-close': 'invite' })
      Cancel
    @end
    @kore.button({ tone: 'brand', 'wire:click': 'invite' })
      Send invite
    @end
  @end
@end

```

### Data display

| component | example |
|---|---|
| `avatar` — `src`, `name` (initials), `size`, `shape`, `status` | `@!kore.avatar({ name: 'Amélie Laurent', status: 'online', size: 'lg' })` |
| `progress` / `progress-ring` — `value`, `max`, indeterminate, `tone`, `label`, `showValue` | `@!kore.progress({ label: 'Upload', value: 64, showValue: true })` · `@!kore.progressRing({ value: 72, label: 'Storage' })` |
| `skeleton` — `shape="line\|block\|circle"`, `lines` | `@!kore.skeleton({ lines: 3, label: 'Loading comments' })` |
| `spinner` — `size`, `label` | `@!kore.spinner({ size: 'lg' })` |
| `empty-state` — `icon`, `title`, `description`, actions slot | `@kore.emptyState({ icon: 'lucide:inbox', title: 'No messages' }) @slot('actions') … @end @end` |
| `copy-button` — `<kore-copy>`, `value` or `target`, `iconOnly` | `@!kore.copyButton({ value: apiKey, label: 'Copy API key' })` |

---

## Kore UI Pro

Kore UI Pro is a commercial add-on with advanced components. Pro components are **not** part of this repository or of
the npm package: the same `kore:add` command downloads them from the Kore UI registry with your license key, writes the
templates next to the Free ones and the element JavaScript under `jsDir`.

Pro components: select, combobox, command palette, calendar, date-picker, time-picker, rich-text editor, chart, data
table (sortable), file-drop, color-picker, slider, otp, carousel, context-menu, drawer, sidebar, app-shell, side-nav,
top-nav, user-chip, stat, timeline, toggle-group and avatar-stack, with 16 additional custom elements.

```sh
node ace kore:login                 # prompts for your key (hidden input) and verifies it
node ace kore:add select date-picker   # Pro items + their deps, Free (form-field) or Pro (calendar)
node ace kore:whoami                # license status; the key is only ever shown as kore_pro_…abcd
node ace kore:logout
```

- `kore:login` accepts `--key <key>` for scripts. The key is stored in `~/.config/kore-ui/auth.json` (mode 0600);
  `KORE_LICENSE_KEY` overrides it (CI). `KORE_REGISTRY_URL` overrides `registryUrl`.
- Pro element files go to `resources/js/kore/elements/<name>.js` and the CLI keeps `resources/js/kore/pro.js` up to date
  (one import per installed Pro element). Import it once, after the Free elements:

  ```js
  // resources/js/app.js
  import '@kore-ui/core/client'
  import './kore/pro.js'
  ```

  Pro elements import only from `@kore-ui/core/client/runtime`, so a bundler (Vite) resolves them against the same
  runtime instance as the Free elements.
- Without a valid key, `kore:add` names the Pro components you asked for, points to `kore:login` and
  [the pricing page](https://koreui.dev/pricing), exits with code 1 and writes nothing. `--all` without a key installs the
  Free components only. Network and HTTP errors (401, 404, 429) produce readable messages; the key is never printed.

### Client runtime (`@kore-ui/core/client/runtime`)

The runtime is the stable, documented API shared by Free and Pro elements (semver: a breaking change is a major version):
`KoreElement`, `KoreFormElement`, `define`, `emit`, `fireValueEvents`, `focusables`, `ensureId`, `uniqueId`,
`resolveTrigger`, `boolAttr`, `prefersReducedMotion`, `openFloating`, `computePosition`, `parsePlacement`,
`matchesShortcut`, `typeahead`, `normalize`, `score`, `matches`, `filterItems`, `installGlobal`, `adoptStyles` and
`RUNTIME_VERSION`. It is 3.9 KB min+gzip on its own (included in the figure above).

---

## Web Components reference

| element | behaviour (WAI-ARIA APG pattern) | value / form |
|---|---|---|
| `kore-menu` | Menu Button: arrows wrap, Home/End, PageUp/Down, typeahead, Escape restores focus, Tab/outside closes, checkbox/radio items, submenus (ArrowRight/Left, RTL-aware), `trigger="context"` | emits `kore:select` |
| `kore-popover` | non-modal disclosure, Escape/outside close, focus moves inside | — |
| `kore-tooltip` | hover (150 ms, `delay`) / focus, Escape, `aria-describedby` | — |
| `kore-dialog` | native `showModal()`, Escape/backdrop (unless `persistent`), focus restore, scroll lock, `variant="drawer"` + `side` | `open` attribute |
| `kore-toaster` | live region, max 5, pause on hover/focus, swipe to dismiss, `data-initial` JSON | — |
| `kore-tabs` | Tabs, automatic activation, roving tabindex, `orientation` | `.value`, form-associated |
| `kore-accordion` | `<details>` disclosure group, `type="single\|multiple"`, animated height | — |
| `kore-autosize`, `kore-copy`, `kore-field-tools`, `kore-dismiss` | textarea growth, clipboard with "Copied" announcement, clear/reveal/copy on inputs, dismissible alerts | — |

---

## Development

```sh
pnpm install
pnpm build            # pnpm -r build: core (tsc + esbuild client) and showcase (Edge render + Tailwind)
pnpm typecheck        # pnpm -r typecheck
pnpm lint             # pnpm -r lint (ESLint, @adonisjs/eslint-config + Prettier)
pnpm test             # Japa: helpers, registry, kore:add/login/whoami/logout (mock registry), runtime, render tests
pnpm e2e              # Playwright (chromium) + axe-core, light and dark
pnpm check:names      # name hygiene check
pnpm --filter @kore-ui/showcase screenshots   # writes showcase/screenshots/*.png
```

Layout:

```
packages/core/
  index.ts, configure.ts, providers/, commands/, stubs/
  src/helpers.ts, src/registry.ts (Free + Pro catalog), src/installer.ts, src/auth.ts, src/registry_client.ts
  registry/kore/*.edge     # the templates copied into apps
  client/elements/*.ts     # one module per kore-* element
  client/runtime.ts        # public runtime API (@kore-ui/core/client/runtime)
  client/lib/*.ts          # runtime internals (base classes, positioning, filter, keys, global API, styles)
  css/kore.css
  tests/                   # Japa
showcase/                  # static showcase, Playwright e2e and screenshots
```

## Notes and deviations

- **Extra tokens**: besides the palette of the spec, `css/kore.css` defines `--color-kore-<tone>-solid` and
  `--color-kore-<tone>-text` (contrast-safe fills and text for every tone), `--shadow-kore-overlay` and `--animate-kore-*`
  keyframes. They are needed to pass WCAG AA in both themes.
- **camelCase tags** for hyphenated component files (`@kore.confirmDialog`), which is how Edge resolves them.
- Toasts are `<div role="status">` items (danger toasts use `role="alert"`) in a live region rather than list items.
- `dialog-trigger` is an extra convenience template (a `button` with `data-kore-open`).
- Empty values are not submitted by form-associated elements (like an unchecked checkbox), rather than as `""`.

## License

MIT — see [LICENSE.md](LICENSE.md).
