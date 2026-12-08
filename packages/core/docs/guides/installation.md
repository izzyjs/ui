---
title: Installation
description: Add Izzy UI to an AdonisJS 6 app in three steps.
---

## Requirements

- Node.js 20.6 or newer
- An AdonisJS 6 app with Edge.js 6 (`@adonisjs/core` ^6, `edge.js` ^6)
- Tailwind CSS v4 (installed for you if missing)

## 1. Install and configure

```sh
npm i @izzyjs/ui
node ace configure @izzyjs/ui
```

`configure` does the setup for you:

- installs the peer packages that are missing: `tailwind-variants`, `tailwind-merge`, `@iconify-json/lucide` and `tailwindcss` v4;
- registers the provider `@izzyjs/ui/ui_provider` and the commands `@izzyjs/ui/commands` in `adonisrc.ts`;
- creates `config/ui.ts`, described in [Customizing](/docs/customizing).

## 2. Add the CSS and the script

Import the tokens in your stylesheet and tell Tailwind to scan your views:

```css
/* resources/css/app.css */
@import "tailwindcss";
@import "@izzyjs/ui/css";
@source "../views";
```

Then load the Web Components in your JavaScript entry point. This registers every `izzy-*` element and `window.IzzyUI`:

```js
// resources/js/app.js
import '@izzyjs/ui/client'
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

## Updating

`npm update @izzyjs/ui` updates the Web Components, the CSS and the CLI. Your copied templates do not change. To pick up a new version of a template, run `node ace ui:add <name> --force` and review the diff in git.
