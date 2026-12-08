# Izzy UI

**Warm & rounded UI components for AdonisJS 6, Edge.js 6, Livewire and Alpine.js.**

Izzy UI is a copy-into-your-app kit made of three parts:

| part | what it is |
|---|---|
| **Edge templates** (`registry/izzy/*.edge`) | 49 server-rendered templates (36 components) that you copy into `resources/views/components/izzy` with `node ace izzy:add` and own from then on. Called as `@izzy.button(...)` / `@!izzy.input(...)`. |
| **Web Components** (`@izzyjs/ui/client`) | 11 dependency-free `izzy-*` custom elements (light DOM, morph-safe) that add behaviour to the markup: menus, popovers, tooltips, dialogs, toasts, tabs, accordion, copy and input tools. **9.3 KB min+gzip** for everything, built on a small stable runtime (`@izzyjs/ui/client/runtime`). |
| **One CSS file** (`@izzyjs/ui/css`) | Tailwind CSS v4 `@theme` tokens (`bg-izzy-surface`, `text-izzy-ink`, `rounded-izzy-control`…) in OKLCH, light + dark, plus a small base layer. |

Interactivity uses **native Custom Elements only**. Alpine.js is *not* required, but everything coexists with Alpine and
Livewire on the same page: value-holding elements expose `.value` and fire `input` / `change`, so `wire:model` and `x-model`
work directly on them, and they submit with native forms through `ElementInternals`.

Izzy UI is **free and MIT-licensed**. [Izzy UI Pro](#izzy-ui-pro) adds advanced components (select, combobox, command
palette, date pickers, editor, charts, data tables, app shell…) that install with the same CLI.

---

## Contents

- [Install](#install)
- [Usage basics](#usage-basics)
- [Livewire & Alpine](#livewire--alpine)
- [Client API (`window.Izzy`)](#client-api-windowizzy)
- [Server helper (`$izzy`)](#server-helper-izzy)
- [Design tokens](#design-tokens)
- [Components](#components) — [foundations & forms](#foundations--forms), [overlays & navigation](#overlays--navigation), [data display](#data-display)
- [Izzy UI Pro](#izzy-ui-pro)
- [Web Components reference](#web-components-reference)
- [Development](#development)
- [Notes and deviations](#notes-and-deviations)

---

## Install

Requirements: Node ≥ 20.6, `@adonisjs/core` ^6, `edge.js` ^6, Tailwind CSS ^4.

```sh
npm i @izzyjs/ui
node ace configure @izzyjs/ui
```

`configure`:

- installs the missing peers (`tailwind-variants`, `tailwind-merge`, `@iconify-json/lucide`, and `tailwindcss@^4` if absent);
- registers the provider `@izzyjs/ui/izzy_provider` and the commands `@izzyjs/ui/commands` in `adonisrc.ts`;
- creates `config/izzy.ts`:

  ```ts
  import { defineConfig } from '@izzyjs/ui'

  export default defineConfig({
    componentsDir: 'resources/views/components/izzy',
    jsDir: 'resources/js/izzy',            // where Pro element JS goes
    registryUrl: 'https://ui.izzyjs.com',      // Pro registry (IZZY_REGISTRY_URL overrides)
    icons: () => import('@iconify-json/lucide/icons.json', { with: { type: 'json' } }),
  })
  ```

- prints the two lines you add yourself:

  ```css
  /* resources/css/app.css */
  @import "tailwindcss";
  @import "@izzyjs/ui/css";
  @source "../views";
  ```

  ```js
  // resources/js/app.js — registers every izzy-* element and window.Izzy
  import '@izzyjs/ui/client'
  ```

  Prefer lazy loading? Import single elements instead (`import '@izzyjs/ui/client/menu'`), or use the IIFE build in a
  plain `<script src="…/izzy.min.js" defer></script>`.

Then copy the components you need (dependencies are resolved for you):

```sh
node ace izzy:add button input dialog          # + their deps (form-field…)
node ace izzy:add --all                        # everything
node ace izzy:add input --force                # overwrite files you already have
```

Existing files are skipped (`skipped (exists)`) unless `--force` is given; unknown names exit with code 1 and list the
valid names. Free templates are read from the installed package: no network access.

The provider registers the `$izzy` Edge global and `edge-iconify` with the configured collection. It works without
`config/izzy.ts` (defaults are used).

## Usage basics

```edge
@izzy.button({ tone: 'brand', iconStart: 'lucide:plus' })
  New project
@end

@!izzy.input({ label: 'Email', name: 'email', type: 'email', required: true, hint: 'We never share it.' })
```

Rules shared by every template:

- The root element carries `data-izzy="<name>"`; sub-parts use `data-izzy-part="<part>"`.
- Unknown props become attributes on the root or on the actual control (`wire:model`, `x-model`, `id`, `name`,
  `aria-*`, `data-*`…). `class` is merged with tailwind-merge, so your classes win.
- Booleans accept `true`, `'true'`, `''` and `'1'`.
- `size`: `sm | md | lg` (default `md`). `tone`: `neutral | brand | danger | success | warning | info`.
  `appearance`: `solid | soft | outline | plain`. Icons are Iconify names (`lucide:plus`).
- Form controls take `label`, `hint`, `error`, wire `for`/`id`, `aria-describedby` and `aria-invalid`. When `error` is
  omitted it is read from the VineJS flash messages (`errors.<name>`) automatically. `required` shows an `aria-hidden` `*`.
- Hyphenated component files are called with camelCase tags: `menu-item.edge` → `@izzy.menuItem(...)`,
  `confirm-dialog.edge` → `@izzy.confirmDialog(...)`.

## Livewire & Alpine

Pass `wire:*` / `x-*` attributes as props; they land on the element that owns the value:

```edge
@!izzy.input({ label: 'Email', name: 'email', 'wire:model.live': 'email' })
@!izzy.nativeSelect({ label: 'Country', name: 'country', options: countries, 'wire:model': 'country' })
@!izzy.textarea({ label: 'Notes', name: 'notes', autosize: true, 'wire:model': 'notes' })
@izzy.tabs({ items: ['Overview', 'Activity'], 'wire:model': 'tab' }) … @end
@!izzy.switch({ label: 'Notifications', name: 'notify', 'x-model': 'notify' })
```

- **Morph-safe**: elements set up in `connectedCallback` and tear down in `disconnectedCallback` (AbortController).
  State that must survive a morph (`open`, `value`, `collapsed`, `index`, `sort`…) is reflected to attributes.
- **Toasts from PHP or Alpine**: `$this->dispatch('izzy:toast', message: 'Saved', tone: 'success')` or
  `x-on:click="$dispatch('izzy:toast', { message: 'Saved' })"`. Server flash: put an array under the `izzy.toasts` flash key
  and `@!izzy.toaster()` shows it on load.
- **Dialogs**: `$this->dispatch('izzy:dialog-open', id: 'invite')`.
- **Pagination**: `@!izzy.pagination({ paginator, wire: true })` renders `wire:click="gotoPage(n)"` buttons.

## Client API (`window.Izzy`)

```js
Izzy.dialog.open('invite')          // or any element with data-izzy-open="invite"
Izzy.dialog.close('invite')         // or data-izzy-close="invite" (empty: closest dialog)
Izzy.toast('Saved', { tone: 'success', title: 'Done', duration: 4000 })  // duration 0 = sticky
Izzy.version                        // '0.2.0'
```

Window events listened to: `izzy:toast` `{ message, tone, title, duration }` (an array is accepted too),
`izzy:dialog-open` / `izzy:dialog-close` `{ id }`.
Events emitted by elements (bubbling): `izzy:open`, `izzy:close`, `izzy:select { value, … }`,
and native `input` / `change` on every value change made by the user.

Every user-facing string of an element can be overridden with a `label-*` attribute (e.g. `label-copied="Copié"`,
`label-selected="{n} jours"`), and templates expose the visible texts as props.

## Server helper (`$izzy`)

| member | purpose |
|---|---|
| `$izzy.tv` | `tv` from tailwind-variants (wired to tailwind-merge) |
| `$izzy.cx(...values)` | merge classes: strings, arrays, `{ class: condition }`; falsy dropped; conflicts resolved |
| `$izzy.id(prefix)` | unique id per call, e.g. `izzy-field-3f9a2c` |
| `$izzy.bool(v)` | `true/'true'/''/'1'` → true; `false/'false'/undefined/null/'0'` → false |
| `$izzy.fieldError(ctx, name)` | first message of `ctx.flashMessages.get('errors.' + name)` or `null` |
| `$izzy.options(list)` / `groups` / `values` / `includes` | normalise option lists (`['a']`, `{ a: 'A' }`, `[{ value, label, group, disabled }]`) |
| `$izzy.initials(name)` / `json(v)` | avatar initials, safe JSON for attributes |
| `$izzy.pages(current, last, siblings)` / `pageUrl(base, n)` | pagination windows (`[1, null, 4, 5, 6, null, 10]`) and URLs keeping the query string |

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
| `button` — tones, appearances, sizes, `iconStart`/`iconEnd`/`iconOnly`, `loading`, `disabled`, `href`, `block`, `shortcut` | `@izzy.button({ tone: 'brand', iconStart: 'lucide:plus', loading: saving }) Save @end` |
| `button-row` — joins buttons | `@izzy.buttonRow({ label: 'Text alignment' }) … @end` |
| `badge` — tone, appearance (solid/soft/outline), size, icon, `dot`, `removable` | `@izzy.badge({ tone: 'success', dot: true }) Active @end` |
| `alert` — tone, title, icon, `variant="inline\|banner"`, actions slot, `dismissible` (`<izzy-dismiss>`) | `@izzy.alert({ tone: 'warning', title: 'Trial ends soon', dismissible: true }) Upgrade to keep your data. @end` |
| `card` — `title`, `description`, `padding`, `as`, header/footer slots | `@izzy.card({ title: 'Billing', description: 'Manage your plan' }) … @end` |
| `heading` / `text` / `link` / `kbd` / `divider` | `@!izzy.heading({ level: 2, size: 'xl', text: 'Settings' })` · `@!izzy.text({ tone: 'soft', text: '…' })` · `@izzy.link({ href: '/docs', external: true }) Docs @end` · `@!izzy.kbd({ text: '⌘K' })` · `@!izzy.divider({ label: 'or' })` |
| `form-field` — wrapper for custom controls | `@izzy.formField({ label: 'Name', for: 'name', error }) <input id="name"> @end` |
| `fieldset` | `@izzy.fieldset({ legend: 'Profile', description: 'Public information' }) … @end` |
| `input` — `iconStart`/`iconEnd`, `prefix`/`suffix`, `clearable`, `revealable`, `copyable` (`<izzy-field-tools>`), `layout="inline"` | `@!izzy.input({ label: 'Search', name: 'q', iconStart: 'lucide:search', clearable: true, 'wire:model.live': 'q' })` |
| `input-group` (+ `input-addon`) | `@izzy.inputGroup({ label: 'Website' }) @!izzy.inputAddon({ text: 'https://' }) @!izzy.input({ name: 'domain' }) @end` |
| `textarea` — `autosize` (`<izzy-autosize>`), `maxRows`, `counter` | `@!izzy.textarea({ label: 'Bio', name: 'bio', autosize: true, maxlength: 280, counter: true })` |
| `native-select` | `@!izzy.nativeSelect({ label: 'Role', name: 'role', options: ['Admin', 'Editor'] })` |
| `checkbox` — `indeterminate`, `description` | `@!izzy.checkbox({ label: 'Accept the terms', name: 'terms', required: true })` |
| `checkbox-group` — `variant="list\|cards\|chips"`, `direction` | `@!izzy.checkboxGroup({ legend: 'Channels', name: 'channels', options: ['Email', 'SMS'], variant: 'chips' })` |
| `radio-group` — `variant="list\|cards\|segmented"`, `direction` | `@!izzy.radioGroup({ legend: 'Plan', name: 'plan', options: plans, variant: 'cards' })` |
| `switch` — checkbox with `role=switch` | `@!izzy.switch({ label: 'Email notifications', name: 'notify', checked: true })` |

### Overlays & navigation

| component | example |
|---|---|
| `menu` + `menu-item`, `menu-check`, `menu-radio-group`, `menu-radio`, `menu-label`, `menu-divider`, `menu-sub` — `<izzy-menu>` | see below |
| `popover` — `<izzy-popover>`, `placement`, `title`, `width`, trigger slot | `@izzy.popover({ title: 'Filters', placement: 'bottom-start' }) @slot('trigger') @izzy.button() Filters @end @end … @end` |
| `tooltip` — `<izzy-tooltip>`, `text`, `shortcut`, `placement` (and `delay` on the element) | `@izzy.tooltip({ text: 'Save changes', shortcut: '⌘S' }) @!izzy.button({ iconStart: 'lucide:save', iconOnly: true, 'aria-label': 'Save' }) @end` |
| `dialog` + `dialog-trigger` — `<izzy-dialog>` on native `<dialog>`, `size`, `persistent`, `closable`, `role`, footer slot | see below |
| `confirm-dialog` — `role=alertdialog`, `tone`, confirm/cancel labels | `@!izzy.confirmDialog({ id: 'delete', title: 'Delete project?', message: 'This cannot be undone.', confirmLabel: 'Delete', tone: 'danger', 'wire:click': 'destroy' })` |
| `toaster` — `<izzy-toaster>`, `position`, `max`, `duration`, `toasts`, server flash `izzy.toasts` | `@!izzy.toaster({ position: 'bottom-end' })` once per layout |
| `tabs` + `tab-panel` — `<izzy-tabs>`, `appearance="line\|pill\|boxed"`, `orientation`, form-associated | `@izzy.tabs({ items: ['Overview', 'Activity'], value: 'Overview', label: 'Project', 'wire:model': 'tab' }) @izzy.tabPanel({ value: 'Overview' }) … @end @end` |
| `accordion` + `accordion-item` — `<izzy-accordion>` over `<details>`, `type="single\|multiple"`, `appearance` | `@izzy.accordion({ type: 'single' }) @izzy.accordionItem({ title: 'Is it free?', open: true }) Yes. @end @end` |
| `breadcrumb` + `breadcrumb-item` | `@!izzy.breadcrumb({ items: [{ label: 'Home', href: '/', icon: 'lucide:house' }, { label: 'Settings' }] })` |
| `pagination` — links, `simple`, `summary`, Lucid paginator or Livewire (`wire: true`) | `@!izzy.pagination({ paginator: posts, summary: true })` · `@!izzy.pagination({ page: 3, lastPage: 12, wire: true })` |

```edge
@izzy.menu({ id: 'project-menu', trigger: 'Actions', icon: 'lucide:sparkles', label: 'Project actions' })
  @izzy.menuItem({ icon: 'lucide:pencil', shortcut: '⌘E', value: 'edit', 'wire:click': 'edit' })
    Edit
  @end
  @izzy.menuSub({ label: 'Share', icon: 'lucide:share-2' })
    @izzy.menuItem({ value: 'link' })
      Copy link
    @end
  @end
  @izzy.menuCheck({ value: 'pinned', checked: true })
    Pinned
  @end
  @!izzy.menuDivider()
  @izzy.menuItem({ icon: 'lucide:trash-2', tone: 'danger', value: 'delete' })
    Delete
  @end
@end

@izzy.dialogTrigger({ target: 'invite', tone: 'brand' })
  Invite people
@end
@izzy.dialog({ id: 'invite', title: 'Invite people', description: 'They will get an email.' })
  @!izzy.input({ label: 'Email', name: 'email', autofocus: true })
  @slot('footer')
    @izzy.button({ appearance: 'outline', 'data-izzy-close': 'invite' })
      Cancel
    @end
    @izzy.button({ tone: 'brand', 'wire:click': 'invite' })
      Send invite
    @end
  @end
@end

```

### Data display

| component | example |
|---|---|
| `avatar` — `src`, `name` (initials), `size`, `shape`, `status` | `@!izzy.avatar({ name: 'Amélie Laurent', status: 'online', size: 'lg' })` |
| `progress` / `progress-ring` — `value`, `max`, indeterminate, `tone`, `label`, `showValue` | `@!izzy.progress({ label: 'Upload', value: 64, showValue: true })` · `@!izzy.progressRing({ value: 72, label: 'Storage' })` |
| `skeleton` — `shape="line\|block\|circle"`, `lines` | `@!izzy.skeleton({ lines: 3, label: 'Loading comments' })` |
| `spinner` — `size`, `label` | `@!izzy.spinner({ size: 'lg' })` |
| `empty-state` — `icon`, `title`, `description`, actions slot | `@izzy.emptyState({ icon: 'lucide:inbox', title: 'No messages' }) @slot('actions') … @end @end` |
| `copy-button` — `<izzy-copy>`, `value` or `target`, `iconOnly` | `@!izzy.copyButton({ value: apiKey, label: 'Copy API key' })` |

---

## Izzy UI Pro

Izzy UI Pro is a commercial add-on with advanced components. Pro components are **not** part of this repository or of
the npm package: the same `izzy:add` command downloads them from the Izzy UI registry with your license key, writes the
templates next to the Free ones and the element JavaScript under `jsDir`.

Pro components: select, combobox, command palette, calendar, date-picker, time-picker, rich-text editor, chart, data
table (sortable), file-drop, color-picker, slider, otp, carousel, context-menu, drawer, sidebar, app-shell, side-nav,
top-nav, user-chip, stat, timeline, toggle-group and avatar-stack, with 16 additional custom elements.

```sh
node ace izzy:login                 # prompts for your key (hidden input) and verifies it
node ace izzy:add select date-picker   # Pro items + their deps, Free (form-field) or Pro (calendar)
node ace izzy:whoami                # license status; the key is only ever shown as izzy_pro_…abcd
node ace izzy:logout
```

- `izzy:login` accepts `--key <key>` for scripts. The key is stored in `~/.config/izzy-ui/auth.json` (mode 0600);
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
- Without a valid key, `izzy:add` names the Pro components you asked for, points to `izzy:login` and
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
pnpm test             # Japa: helpers, registry, izzy:add/login/whoami/logout (mock registry), runtime, render tests
pnpm e2e              # Playwright (chromium) + axe-core, light and dark
pnpm check:names      # name hygiene check
pnpm --filter @izzyjs/ui-showcase screenshots   # writes showcase/screenshots/*.png
```

Layout:

```
packages/core/
  index.ts, configure.ts, providers/, commands/, stubs/
  src/helpers.ts, src/registry.ts (Free + Pro catalog), src/installer.ts, src/auth.ts, src/registry_client.ts
  registry/izzy/*.edge     # the templates copied into apps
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
- **camelCase tags** for hyphenated component files (`@izzy.confirmDialog`), which is how Edge resolves them.
- Toasts are `<div role="status">` items (danger toasts use `role="alert"`) in a live region rather than list items.
- `dialog-trigger` is an extra convenience template (a `button` with `data-izzy-open`).
- Empty values are not submitted by form-associated elements (like an unchecked checkbox), rather than as `""`.

## License

MIT — see [LICENSE.md](LICENSE.md).
