---
title: Installation
description: Add Izzy UI to an AdonisJS 7 app in three steps.
---

## Requirements

- Node.js 24 or newer
- An AdonisJS 7 app with Edge.js 6 (`@adonisjs/core` ^7, `edge.js` ^6)
- Tailwind CSS v4 (installed for you if missing)

## 1. Install and configure

```sh
npm i @izzyjs/ui
node ace configure @izzyjs/ui
```

`configure` asks which stack the app uses:

| Stack | When to pick it | What `configure` installs |
| --- | --- | --- |
| `livewire` | The app uses [adonisjs-livewire](https://github.com/KABBOUCHI/adonisjs-livewire). Alpine.js comes bundled with Livewire. | `adonisjs-livewire`, if it is missing, and runs its own `configure` |
| `alpine` | No Livewire. Alpine.js handles the interactivity on the page. | `alpinejs` |

To skip the question, for example in CI, pass the stack as a flag:

```sh
node ace configure @izzyjs/ui --stack=livewire
node ace configure @izzyjs/ui --stack=alpine
```

For both stacks, `configure` also:

- installs the peer packages that are missing: `tailwind-variants`, `tailwind-merge`, `@iconify-json/lucide` and `tailwindcss` v4;
- registers the provider `@izzyjs/ui/ui_provider` and the commands `@izzyjs/ui/commands` in `adonisrc.ts`;
- creates `config/ui.ts` with the chosen `stack`, described in [Customizing](/docs/customizing).

The components work the same way with either stack. `wire:*` and `x-*` attributes are passed through, see [Livewire & Alpine](/docs/livewire-alpine).

## 2. Add the CSS and the script

Import the tokens in your stylesheet and tell Tailwind to scan your views:

```css
/* resources/css/app.css */
@import "tailwindcss";
@import "@izzyjs/ui/css";
@source "../views";
```

Then load the Web Components in your JavaScript entry point. This registers every `izzy-*` element and `window.IzzyUI`.

With **Livewire**, import the client only. Livewire already starts Alpine, so do not import or start it again:

```js
// resources/js/app.js
import '@izzyjs/ui/client'
```

Keep `@livewireStyles` and `@livewireScripts` in your layout, as the adonisjs-livewire docs describe.

With **Alpine only**, start Alpine yourself:

```js
// resources/js/app.js
import Alpine from 'alpinejs'
import '@izzyjs/ui/client'

window.Alpine = Alpine
Alpine.start()
```

> Prefer to load only what a page uses? Import single elements, such as `import '@izzyjs/ui/client/menu'`. Without a bundler, use the prebuilt file: `<script src="/izzy.min.js" defer></script>`, copied from `node_modules/@izzyjs/ui/build/client/izzy.min.js`.

## 3. Add components

Copy the components you need. Their dependencies come along:

```sh
node ace ui:add button input dialog   # input also brings form-field
node ace ui:add --all                 # every free component
```

The templates land in `resources/views/components/ui` and are ready to use:

```edge
@ui.button({ tone: 'brand' })
  Save
@end
```

Files that already exist are skipped, so your changes are safe. Pass `--force` to overwrite them with the version of the installed package. Free components are read from the package itself, so `ui:add` works offline.

## Toasts and dialogs in the layout

Two components are meant to live once in your main layout:

```edge
{{-- resources/views/components/layouts/app.edge --}}
<body class="bg-izzy-canvas text-izzy-ink font-izzy antialiased">
  {{{ await $slots.main() }}}

  @!ui.toaster()
</body>
```

- [Toaster](/docs/components/toaster) shows notifications sent from the server, from Livewire or from JavaScript.
- Dialogs are placed where you need them and opened by id, see [Dialog](/docs/components/dialog).

## Editor setup

Use the **Edge (Volar)** extension in VS Code. It reads the props tables of these docs, so you get autocomplete and errors while you write templates:

- `@ui.button({ size: 'xl' })` and `<x-ui.button size="xl" />` complete the prop names and their allowed values;
- a misspelled prop such as `apperance` is reported as an error, right on the line;
- attributes Izzy passes to the element (`wire:*`, `x-*`, `aria-*`, `data-*`, HTML attributes) are accepted.

Install [Edge (Volar)](https://marketplace.visualstudio.com/items?itemName=izzyjs.vscode-edge-volar) from the Visual Studio Marketplace. There is nothing to configure: the language server finds `@izzyjs/ui` in your dependencies and follows `componentsDir` from `config/ui.ts`.

In an AdonisJS app, also run `node ace add edge-volar-adonis --dev` to type the AdonisJS globals and `view.render()`.

Other editors (Neovim, Zed, Sublime) can use the same server: install `edge-volar-lsp` and point your LSP client at `edge-volar-lsp --stdio`. See [Edge Volar](https://github.com/izzyjs/edge-volar).

## Updating

`npm update @izzyjs/ui` updates the Web Components, the CSS and the CLI. Your copied templates do not change. To pick up a new version of a template, run `node ace ui:add <name> --force` and review the diff in git.
