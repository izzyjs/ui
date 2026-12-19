# Izzy UI

**Warm & rounded UI components for AdonisJS 7, Edge.js 6, Livewire and Alpine.js.**

Izzy UI is a copy-into-your-app kit made of three parts:

| part | what it is |
|---|---|
| **Edge templates** (`registry/ui/*.edge`) | 49 server-rendered templates (36 components) that you copy into `resources/views/components/ui` with `node ace ui:add` and own from then on. Called as `@ui.button(...)` / `@!ui.input(...)`. |
| **Web Components** (`@izzyjs/ui/client`) | 11 dependency-free `izzy-*` custom elements (light DOM, morph-safe) that add behaviour to the markup: menus, popovers, tooltips, dialogs, toasts, tabs, accordion, copy and input tools. **9.3 KB min+gzip** for everything, built on a small stable runtime (`@izzyjs/ui/client/runtime`). |
| **One CSS file** (`@izzyjs/ui/css`) | Tailwind CSS v4 `@theme` tokens (`bg-izzy-surface`, `text-izzy-ink`, `rounded-izzy-control`…) in OKLCH, light + dark, plus a small base layer. |

Interactivity uses **native Custom Elements only**. Alpine.js is *not* required, but everything coexists with Alpine and
Livewire on the same page: value-holding elements expose `.value` and fire `input` / `change`, so `wire:model` and `x-model`
work directly on them, and they submit with native forms through `ElementInternals`.

📖 **Documentation: [ui.izzyjs.com/docs](https://ui.izzyjs.com/docs)**. Its sources live in
[`packages/core/docs`](packages/core/docs) and ship with the package.

Izzy UI is **free and MIT-licensed**. [Izzy UI Pro](#izzy-ui-pro) adds advanced components (select, combobox, command
palette, date pickers, editor, charts, data tables, app shell…) that install with the same CLI.

---

## Contents

- [Install](#install)
- [Usage basics](#usage-basics)
- [Livewire & Alpine](#livewire--alpine)
- [Client API (`window.IzzyUI`)](#client-api-windowizzy)
- [Server helper (`$ui`)](#server-helper-izzy)
- [Design tokens](#design-tokens)
- [Components](#components) — [foundations & forms](#foundations--forms), [overlays & navigation](#overlays--navigation), [data display](#data-display)
- [Editor support](#editor-support)
- [Izzy UI Pro](#izzy-ui-pro)
- [Web Components reference](#web-components-reference)
- [Development](#development)
- [Notes and deviations](#notes-and-deviations)

---

## Install

Requirements: Node ≥ 24, `@adonisjs/core` ^7, `edge.js` ^6, Tailwind CSS ^4.

```sh
npm i @izzyjs/ui
node ace configure @izzyjs/ui
```

`configure` asks for the stack (or pass `--stack=livewire|alpine` to skip the question):

| `--stack` | For | Also installs |
| --- | --- | --- |
| `livewire` | apps with [adonisjs-livewire](https://github.com/KABBOUCHI/adonisjs-livewire) (Alpine comes with it) | `adonisjs-livewire`, then runs its `configure` |
| `alpine` | apps without Livewire | `alpinejs` |

Then, for both stacks, it:

- installs the missing peers (`tailwind-variants`, `tailwind-merge`, `@iconify-json/lucide`, and `tailwindcss@^4` if absent);
- registers the provider `@izzyjs/ui/ui_provider` and the commands `@izzyjs/ui/commands` in `adonisrc.ts`;
- creates `config/ui.ts`:

  ```ts
  import { defineConfig } from '@izzyjs/ui'

  export default defineConfig({
    stack: 'livewire',                     // or 'alpine'; available in templates as $ui.stack
    componentsDir: 'resources/views/components/ui',
    jsDir: 'resources/js/izzy',            // where Pro element JS goes
    registryUrl: 'https://ui.izzyjs.com',      // Pro registry (IZZY_REGISTRY_URL overrides)
    icons: () => import('@iconify-json/lucide/icons.json', { with: { type: 'json' } }),
  })
  ```

  Components land in `componentsDir`, and Edge names them after that folder: the default
  `resources/views/components/ui` gives `@ui.button(...)`. If your app already has a `ui` folder,
  pick another one (for example `resources/views/components/kit` → `@kit.button(...)`); `ui:add`
  rewrites the references between templates to match. Only the Edge tags follow this setting:
  custom elements (`izzy-*`), CSS tokens (`--color-izzy-*`), `data-izzy` attributes, `izzy:*` events
  and `window.IzzyUI` always keep their prefix, because they are global to the page.

- prints the two lines you add yourself:

  ```css
  /* resources/css/app.css */
  @import "tailwindcss";
  @import "@izzyjs/ui/css";
  @source "../views";
  ```

  ```js
  // resources/js/app.js (livewire) — registers every izzy-* element and window.IzzyUI
  import '@izzyjs/ui/client'   // Livewire already starts Alpine
  ```

  ```js
  // resources/js/app.js (alpine)
  import Alpine from 'alpinejs'
  import '@izzyjs/ui/client'

  window.Alpine = Alpine
  Alpine.start()
  ```

  Prefer lazy loading? Import single elements instead (`import '@izzyjs/ui/client/menu'`), or use the IIFE build in a
  plain `<script src="…/izzy.min.js" defer></script>`.

Then copy the components you need (dependencies are resolved for you):

```sh
node ace ui:add button input dialog          # + their deps (form-field…)
node ace ui:add --all                        # everything
node ace ui:add input --force                # overwrite files you already have
```

Existing files are skipped (`skipped (exists)`) unless `--force` is given; unknown names exit with code 1 and list the
valid names. Free templates are read from the installed package: no network access.

The provider registers the `$ui` Edge global and `edge-iconify` with the configured collection. It works without
`config/ui.ts` (defaults are used).

## Usage basics

```edge
@ui.button({ tone: 'brand', iconStart: 'lucide:plus' })
  New project
@end

@!ui.input({ label: 'Email', name: 'email', type: 'email', required: true, hint: 'We never share it.' })
```

Rules shared by every template:

- The root element carries `data-izzy="<name>"`; sub-parts use `data-izzy-part="<part>"`.
- Unknown props become attributes on the root or on the actual control (`wire:model`, `x-model`, `id`, `name`,
  `aria-*`, `data-*`…). `class` is merged with tailwind-merge, so your classes win.
- Booleans accept `true`, `'true'`, `''` and `'1'`.
- `size`: `sm | md | lg` (default `md`). `tone`: `neutral | brand | danger | success | warning | info`.
  `appearance`: `solid | soft | outline | plain`. Icons are Iconify names (`lucide:plus`).
- Form controls take `label`, `hint`, `error`, wire `for`/`id`, `aria-describedby` and `aria-invalid`. When `error` is
  omitted it is read from the VineJS flash messages (`inputErrorsBag.<name>`) automatically. `required` shows an `aria-hidden` `*`.
- Hyphenated component files are called with camelCase tags: `confirm-dialog.edge` → `@ui.confirmDialog(...)`.
  Components made of parts live in a folder and use dots: `menu/index.edge` → `@ui.menu(...)`,
  `menu/item.edge` → `@ui.menu.item(...)`. Apps installed before 0.3 switch with `node ace ui:migrate`.

## Livewire & Alpine

Pass `wire:*` / `x-*` attributes as props; they land on the element that owns the value:

```edge
@!ui.input({ label: 'Email', name: 'email', 'wire:model.live': 'email' })
@!ui.nativeSelect({ label: 'Country', name: 'country', options: countries, 'wire:model': 'country' })
@!ui.textarea({ label: 'Notes', name: 'notes', autosize: true, 'wire:model': 'notes' })
@ui.tabs({ items: ['Overview', 'Activity'], 'wire:model': 'tab' }) … @end
@!ui.switch({ label: 'Notifications', name: 'notify', 'x-model': 'notify' })
```

- **Morph-safe**: elements set up in `connectedCallback` and tear down in `disconnectedCallback` (AbortController).
  State that must survive a morph (`open`, `value`, `collapsed`, `index`, `sort`…) is reflected to attributes.
- **Toasts from PHP or Alpine**: `$this->dispatch('izzy:toast', message: 'Saved', tone: 'success')` or
  `x-on:click="$dispatch('izzy:toast', { message: 'Saved' })"`. Server flash: put an array under the `izzy.toasts` flash key
  and `@!ui.toaster()` shows it on load.
- **Dialogs**: `$this->dispatch('izzy:dialog-open', id: 'invite')`.
- **Pagination**: `@!ui.pagination({ paginator, wire: true })` renders `wire:click="gotoPage(n)"` buttons.

## Client API (`window.IzzyUI`)

```js
IzzyUI.dialog.open('invite')          // or any element with data-izzy-open="invite"
IzzyUI.dialog.close('invite')         // or data-izzy-close="invite" (empty: closest dialog)
IzzyUI.toast('Saved', { tone: 'success', title: 'Done', duration: 4000 })  // duration 0 = sticky
IzzyUI.version                        // '0.5.1'
```

Window events listened to: `izzy:toast` `{ message, tone, title, duration }` (an array is accepted too),
`izzy:dialog-open` / `izzy:dialog-close` `{ id }`.
Events emitted by elements (bubbling): `izzy:open`, `izzy:close`, `izzy:select { value, … }`,
and native `input` / `change` on every value change made by the user.

Every user-facing string of an element can be overridden with a `label-*` attribute (e.g. `label-copied="Copié"`,
`label-selected="{n} jours"`), and templates expose the visible texts as props.

## Server helper (`$ui`)

| member | purpose |
|---|---|
| `$ui.tv` | `tv` from tailwind-variants (wired to tailwind-merge) |
| `$ui.cx(...values)` | merge classes: strings, arrays, `{ class: condition }`; falsy dropped; conflicts resolved |
| `$ui.id(prefix, $caller?, $context?)` | id such as `izzy-field-3f9a2c`; the same on every render when given `$caller` and `$context`, random otherwise |
| `$ui.bool(v)` | `true/'true'/''/'1'` → true; `false/'false'/undefined/null/'0'` → false |
| `$ui.fieldError(ctx, name)` | first message of `ctx.flashMessages.get('inputErrorsBag.' + name)` or `null` |
| `$ui.options(list)` / `groups` / `values` / `includes` | normalise option lists (`['a']`, `{ a: 'A' }`, `[{ value, label, group, disabled }]`) |
| `$ui.initials(name)` / `json(v)` | avatar initials, safe JSON for attributes |
| `$ui.pages(current, last, siblings)` / `pageUrl(base, n)` | pagination windows (`[1, null, 4, 5, 6, null, 10]`) and URLs keeping the query string |

## Design tokens

All tokens live in `css/izzy.css` under `@theme`, so they are regular Tailwind utilities. Dark mode is the `.dark` class on
`<html>` (`@custom-variant dark (&:where(.dark, .dark *))`).

| token | utility examples | notes |
|---|---|---|
| `--color-izzy-canvas / surface / sunken` | `bg-izzy-canvas`, `bg-izzy-surface`, `bg-izzy-sunken` | warm off-white page, white cards, soft fills |
| `--color-izzy-ink / ink-soft / line` | `text-izzy-ink`, `text-izzy-ink-soft`, `border-izzy-line` | text and borders |
| `--color-izzy-{brand,danger,success,warning,info}` | `bg-izzy-brand`, `outline-izzy-brand/55` | ember orange brand |
| `…-ink`, `…-soft`, `…-solid`, `…-text` | `text-izzy-brand-ink`, `bg-izzy-danger-soft`, `bg-izzy-brand-solid`, `text-izzy-success-text` | text on solid, ≈12% tint, AA-contrast fill and AA-contrast text |
| `--radius-izzy-control / panel` | `rounded-izzy-control` (14px), `rounded-izzy-panel` (20px) | buttons and badges are pills |
| `--shadow-izzy-raised / overlay` | `shadow-izzy-raised`, `shadow-izzy-overlay` | soft warm shadows, no inset highlights |
| `--font-izzy` | `font-izzy` | Inter Variable stack |
| `--animate-izzy-*` | `animate-izzy-pop`, `animate-izzy-shimmer`, `animate-izzy-indeterminate` | all disabled under `prefers-reduced-motion` |

Focus rings are `outline: 3px` of brand at 55% with a 2px offset (`focus-visible` only). Controls are 2 / 2.5 / 3 rem high
with 1.5px borders.

---

## Components

Every example below is a working Edge snippet. The [showcase](showcase/) renders all of them with every tone, appearance
and size in light and dark mode (`pnpm showcase`, then open `showcase/dist/index.html`).

### Foundations & forms

| component | example |
|---|---|
| `button` — tones, appearances, sizes, `iconStart`/`iconEnd`/`iconOnly`, `loading`, `disabled`, `href`, `block`, `shortcut` | `@ui.button({ tone: 'brand', iconStart: 'lucide:plus', loading: saving }) Save @end` |
| `button-row` — joins buttons | `@ui.buttonRow({ label: 'Text alignment' }) … @end` |
| `badge` — tone, appearance (solid/soft/outline), size, icon, `dot`, `removable` | `@ui.badge({ tone: 'success', dot: true }) Active @end` |
| `alert` — tone, title, icon, `variant="inline\|banner"`, actions slot, `dismissible` (`<izzy-dismiss>`) | `@ui.alert({ tone: 'warning', title: 'Trial ends soon', dismissible: true }) Upgrade to keep your data. @end` |
| `card` — `title`, `description`, `padding`, `as`, header/footer slots | `@ui.card({ title: 'Billing', description: 'Manage your plan' }) … @end` |
| `heading` / `text` / `link` / `kbd` / `divider` | `@!ui.heading({ level: 2, size: 'xl', text: 'Settings' })` · `@!ui.text({ tone: 'soft', text: '…' })` · `@ui.link({ href: '/docs', external: true }) Docs @end` · `@!ui.kbd({ text: '⌘K' })` · `@!ui.divider({ label: 'or' })` |
| `form-field` — wrapper for custom controls | `@ui.formField({ label: 'Name', for: 'name', error }) <input id="name"> @end` |
| `fieldset` | `@ui.fieldset({ legend: 'Profile', description: 'Public information' }) … @end` |
| `input` — `iconStart`/`iconEnd`, `prefix`/`suffix`, `clearable`, `revealable`, `copyable` (`<izzy-field-tools>`), `layout="inline"` | `@!ui.input({ label: 'Search', name: 'q', iconStart: 'lucide:search', clearable: true, 'wire:model.live': 'q' })` |
| `input-group` (+ `inputGroup.addon`) | `@ui.inputGroup({ label: 'Website' }) @!ui.inputGroup.addon({ text: 'https://' }) @!ui.input({ name: 'domain' }) @end` |
| `textarea` — `autosize` (`<izzy-autosize>`), `maxRows`, `counter` | `@!ui.textarea({ label: 'Bio', name: 'bio', autosize: true, maxlength: 280, counter: true })` |
| `native-select` | `@!ui.nativeSelect({ label: 'Role', name: 'role', options: ['Admin', 'Editor'] })` |
| `checkbox` — `indeterminate`, `description` | `@!ui.checkbox({ label: 'Accept the terms', name: 'terms', required: true })` |
| `checkbox-group` — `variant="list\|cards\|chips"`, `direction` | `@!ui.checkboxGroup({ legend: 'Channels', name: 'channels', options: ['Email', 'SMS'], variant: 'chips' })` |
| `radio-group` — `variant="list\|cards\|segmented"`, `direction` | `@!ui.radioGroup({ legend: 'Plan', name: 'plan', options: plans, variant: 'cards' })` |
| `switch` — checkbox with `role=switch` | `@!ui.switch({ label: 'Email notifications', name: 'notify', checked: true })` |

### Overlays & navigation

| component | example |
|---|---|
| `menu` + `menu.item`, `menu.check`, `menu.radioGroup`, `menu.radio`, `menu.label`, `menu.divider`, `menu.sub` — `<izzy-menu>` | see below |
| `popover` — `<izzy-popover>`, `placement`, `title`, `width`, trigger slot | `@ui.popover({ title: 'Filters', placement: 'bottom-start' }) @slot('trigger') @ui.button() Filters @end @end … @end` |
| `tooltip` — `<izzy-tooltip>`, `text`, `shortcut`, `placement` (and `delay` on the element) | `@ui.tooltip({ text: 'Save changes', shortcut: '⌘S' }) @!ui.button({ iconStart: 'lucide:save', iconOnly: true, 'aria-label': 'Save' }) @end` |
| `dialog` + `dialog.trigger` — `<izzy-dialog>` on native `<dialog>`, `size`, `persistent`, `closable`, `role`, footer slot | see below |
| `confirm-dialog` — `role=alertdialog`, `tone`, confirm/cancel labels | `@!ui.confirmDialog({ id: 'delete', title: 'Delete project?', message: 'This cannot be undone.', confirmLabel: 'Delete', tone: 'danger', 'wire:click': 'destroy' })` |
| `toaster` — `<izzy-toaster>`, `position`, `max`, `duration`, `toasts`, server flash `izzy.toasts` | `@!ui.toaster({ position: 'bottom-end' })` once per layout |
| `tabs` + `tabs.panel` — `<izzy-tabs>`, `appearance="line\|pill\|boxed"`, `orientation`, form-associated | `@ui.tabs({ items: ['Overview', 'Activity'], value: 'Overview', label: 'Project', 'wire:model': 'tab' }) @ui.tabs.panel({ value: 'Overview' }) … @end @end` |
| `accordion` + `accordion.item` — `<izzy-accordion>` over `<details>`, `type="single\|multiple"`, `appearance` | `@ui.accordion({ type: 'single' }) @ui.accordion.item({ title: 'Is it free?', open: true }) Yes. @end @end` |
| `breadcrumb` + `breadcrumb.item` | `@!ui.breadcrumb({ items: [{ label: 'Home', href: '/', icon: 'lucide:house' }, { label: 'Settings' }] })` |
| `pagination` — links, `simple`, `summary`, Lucid paginator or Livewire (`wire: true`) | `@!ui.pagination({ paginator: posts, summary: true })` · `@!ui.pagination({ page: 3, lastPage: 12, wire: true })` |

```edge
@ui.menu({ id: 'project-menu', trigger: 'Actions', icon: 'lucide:sparkles', label: 'Project actions' })
  @ui.menu.item({ icon: 'lucide:pencil', shortcut: '⌘E', value: 'edit', 'wire:click': 'edit' })
    Edit
  @end
  @ui.menu.sub({ label: 'Share', icon: 'lucide:share-2' })
    @ui.menu.item({ value: 'link' })
      Copy link
    @end
  @end
  @ui.menu.check({ value: 'pinned', checked: true })
    Pinned
  @end
  @!ui.menu.divider()
  @ui.menu.item({ icon: 'lucide:trash-2', tone: 'danger', value: 'delete' })
    Delete
  @end
@end

@ui.dialog.trigger({ target: 'invite', tone: 'brand' })
  Invite people
@end
@ui.dialog({ id: 'invite', title: 'Invite people', description: 'They will get an email.' })
  @!ui.input({ label: 'Email', name: 'email', autofocus: true })
  @slot('footer')
    @ui.button({ appearance: 'outline', 'data-izzy-close': 'invite' })
      Cancel
    @end
    @ui.button({ tone: 'brand', 'wire:click': 'invite' })
      Send invite
    @end
  @end
@end

```

### Data display

| component | example |
|---|---|
| `avatar` — `src`, `name` (initials), `size`, `shape`, `status` | `@!ui.avatar({ name: 'Amélie Laurent', status: 'online', size: 'lg' })` |
| `progress` / `progress.ring` — `value`, `max`, indeterminate, `tone`, `label`, `showValue` | `@!ui.progress({ label: 'Upload', value: 64, showValue: true })` · `@!ui.progress.ring({ value: 72, label: 'Storage' })` |
| `skeleton` — `shape="line\|block\|circle"`, `lines` | `@!ui.skeleton({ lines: 3, label: 'Loading comments' })` |
| `spinner` — `size`, `label` | `@!ui.spinner({ size: 'lg' })` |
| `empty-state` — `icon`, `title`, `description`, actions slot | `@ui.emptyState({ icon: 'lucide:inbox', title: 'No messages' }) @slot('actions') … @end @end` |
| `copy-button` — `<izzy-copy>`, `value` or `target`, `iconOnly` | `@!ui.copyButton({ value: apiKey, label: 'Copy API key' })` |

---

## Editor support

With the [Edge language server](https://github.com/izzyjs/edge-volar) (the `Edge (Volar)` VS Code extension or `edge-volar-lsp`), Izzy UI components are typed from the props tables of the docs that ship with this package: `@ui.button({ size: 'xl' })` and `<x-ui.button size="xl" />` report `size`, a misspelled prop such as `apperance` is an error, and completion lists the allowed values. Attributes Izzy passes to the element (`wire:*`, `aria-*`, `data-*`, HTML attributes) are accepted.

Nothing to configure: the server finds this package through its `edgeLsp` field, and follows `componentsDir` from `config/ui.ts`.

## Izzy UI Pro

Izzy UI Pro is a commercial add-on with advanced components. Pro components are **not** part of this repository or of
the npm package: the same `ui:add` command downloads them from the Izzy UI registry with your license key, writes the
templates next to the Free ones and the element JavaScript under `jsDir`.

Pro components: select, combobox, command palette, calendar, date-picker, time-picker, rich-text editor, chart, data
table (sortable), file-drop, color-picker, slider, otp, carousel, context-menu, drawer, sidebar, app-shell, side-nav,
top-nav, user-chip, stat, timeline, toggle-group and avatar-stack, with 16 additional custom elements.

```sh
node ace ui:login                 # prompts for your key (hidden input) and verifies it
node ace ui:add select date-picker   # Pro items + their deps, Free (form-field) or Pro (calendar)
node ace ui:whoami                # license status; the key is only ever shown as izzy_pro_…abcd
node ace ui:logout
```

- `ui:login` accepts `--key <key>` for scripts. The key is stored in `~/.config/izzy-ui/auth.json` (mode 0600);
  `IZZY_LICENSE_KEY` overrides it (CI). `IZZY_REGISTRY_URL` overrides `registryUrl`.
- Pro element files go to `resources/js/izzy/elements/<name>.js` and the CLI keeps `resources/js/izzy/pro.js` up to date
  (one import per installed Pro element). Import it once, after the Free elements:

  ```js
  // resources/js/app.js
  import '@izzyjs/ui/client'
  import './izzy/pro.js'
  ```

  Pro elements import only from `@izzyjs/ui/client/runtime`, so a bundler (Vite) resolves them against the same
  runtime instance as the Free elements.
- Without a valid key, `ui:add` names the Pro components you asked for, points to `ui:login` and
  [the pricing page](https://ui.izzyjs.com/pricing), exits with code 1 and writes nothing. `--all` without a key installs the
  Free components only. Network and HTTP errors (401, 404, 429) produce readable messages; the key is never printed.

### Client runtime (`@izzyjs/ui/client/runtime`)

The runtime is the stable, documented API shared by Free and Pro elements (semver: a breaking change is a major version):
`IzzyElement`, `IzzyFormElement`, `define`, `emit`, `fireValueEvents`, `focusables`, `ensureId`, `uniqueId`,
`resolveTrigger`, `boolAttr`, `prefersReducedMotion`, `openFloating`, `computePosition`, `parsePlacement`,
`matchesShortcut`, `typeahead`, `normalize`, `score`, `matches`, `filterItems`, `installGlobal`, `adoptStyles` and
`RUNTIME_VERSION`. It is 3.9 KB min+gzip on its own (included in the figure above).

---

## Web Components reference

| element | behaviour (WAI-ARIA APG pattern) | value / form |
|---|---|---|
| `izzy-menu` | Menu Button: arrows wrap, Home/End, PageUp/Down, typeahead, Escape restores focus, Tab/outside closes, checkbox/radio items, submenus (ArrowRight/Left, RTL-aware), `trigger="context"` | emits `izzy:select` |
| `izzy-popover` | non-modal disclosure, Escape/outside close, focus moves inside | — |
| `izzy-tooltip` | hover (150 ms, `delay`) / focus, Escape, `aria-describedby` | — |
| `izzy-dialog` | native `showModal()`, Escape/backdrop (unless `persistent`), focus restore, scroll lock, `variant="drawer"` + `side` | `open` attribute |
| `izzy-toaster` | live region, max 5, pause on hover/focus, swipe to dismiss, `data-initial` JSON | — |
| `izzy-tabs` | Tabs, automatic activation, roving tabindex, `orientation` | `.value`, form-associated |
| `izzy-accordion` | `<details>` disclosure group, `type="single\|multiple"`, animated height | — |
| `izzy-autosize`, `izzy-copy`, `izzy-field-tools`, `izzy-dismiss` | textarea growth, clipboard with "Copied" announcement, clear/reveal/copy on inputs, dismissible alerts | — |

---

## Development

```sh
pnpm install
pnpm build            # pnpm -r build: core (tsc + esbuild client) and showcase (Edge render + Tailwind)
pnpm typecheck        # pnpm -r typecheck
pnpm lint             # pnpm -r lint (ESLint, @adonisjs/eslint-config + Prettier)
pnpm test             # Japa: helpers, registry, ui:add/login/whoami/logout (mock registry), runtime, render tests
pnpm e2e              # Playwright (chromium) + axe-core, light and dark
pnpm check:names      # name hygiene check
pnpm --filter @izzyjs/ui-showcase screenshots   # writes showcase/screenshots/*.png
```

### Writing docs

The documentation is Markdown in `packages/core/docs/`: guides in `guides/`, one page per component in `components/`,
and the sidebar order in `navigation.json`. Fenced blocks tagged `edge preview` are rendered live on the site, so they
must be self-contained Edge. `pnpm test` checks that every component has a page, every link resolves and every
example renders.

Layout:

```
packages/core/
  index.ts, configure.ts, providers/, commands/, stubs/
  src/helpers.ts, src/registry.ts (Free + Pro catalog), src/installer.ts, src/auth.ts, src/registry_client.ts
  registry/ui/*.edge     # the templates copied into apps
  client/elements/*.ts     # one module per izzy-* element
  client/runtime.ts        # public runtime API (@izzyjs/ui/client/runtime)
  client/lib/*.ts          # runtime internals (base classes, positioning, filter, keys, global API, styles)
  css/izzy.css
  tests/                   # Japa
showcase/                  # static showcase, Playwright e2e and screenshots
```

## Notes and deviations

- **Extra tokens**: besides the palette of the spec, `css/izzy.css` defines `--color-izzy-<tone>-solid` and
  `--color-izzy-<tone>-text` (contrast-safe fills and text for every tone), `--shadow-izzy-overlay` and `--animate-izzy-*`
  keyframes. They are needed to pass WCAG AA in both themes.
- **camelCase tags** for hyphenated component files (`@ui.confirmDialog`), which is how Edge resolves them.
- Toasts are `<div role="status">` items (danger toasts use `role="alert"`) in a live region rather than list items.
- `dialog.trigger` is an extra convenience template (a `button` with `data-izzy-open`).
- Empty values are not submitted by form-associated elements (like an unchecked checkbox), rather than as `""`.

## License

MIT — see [LICENSE.md](LICENSE.md).
