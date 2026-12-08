---
title: Customizing
description: The configuration file, the component namespace and how to change the templates you own.
---

## The configuration file

`node ace configure @izzyjs/ui` creates `config/ui.ts`:

```ts
import { defineConfig } from '@izzyjs/ui'

export default defineConfig({
  stack: 'livewire',
  componentsDir: 'resources/views/components/ui',
  jsDir: 'resources/js/izzy',
  registryUrl: 'https://ui.izzyjs.com',
  icons: () => import('@iconify-json/lucide/icons.json', { with: { type: 'json' } }),
})
```

| Option | Default | What it does |
|---|---|---|
| `stack` | `alpine` | `livewire` or `alpine`, chosen by `configure`. Available in templates as `$ui.stack`. See [Installation](/docs/installation). |
| `componentsDir` | `resources/views/components/ui` | Where `ui:add` writes the templates. Also sets the tag namespace, see below. |
| `jsDir` | `resources/js/izzy` | Where `ui:add` writes the JavaScript of [Pro](/docs/pro) elements, with the `pro.js` entry that imports them. |
| `registryUrl` | `https://ui.izzyjs.com` | Registry used for Pro components and `ui:login`. The `IZZY_REGISTRY_URL` environment variable takes precedence. |
| `icons` | Lucide | A function that loads an Iconify collection, or `false`. See [Icons](/docs/icons). |

The file is optional: without it, the defaults apply.

## The namespace

Edge names components after their folder under `resources/views/components`. That is why the default folder gives `@ui.button(...)`.

If your app already has a `ui` folder, or you prefer another name, change `componentsDir`:

```ts
export default defineConfig({
  componentsDir: 'resources/views/components/kit',
})
```

Components are now called `@kit.button(...)`. `ui:add` rewrites the references between templates when it copies them, so `dialog` calls `@kit.button` for its close button. Run `ui:add` again with `--force` after changing the folder.

Only the Edge tags follow this setting. The names that live in the browser keep their `izzy` prefix because they are global to the page: custom elements (`izzy-*`), CSS tokens (`--color-izzy-*`), `data-izzy` attributes, `izzy:*` events and `window.IzzyUI`.

## Changing a template

The templates are yours once they are copied. Open `resources/views/components/ui/button.edge` and you will find plain Edge:

- the props it reads, listed in the comment at the top;
- class lists built with `$ui.tv` (tailwind-variants) and `$ui.cx` (tailwind-merge);
- the markup, with `$props.except([...]).toAttrs()` passing unknown props through.

Change the classes, add a variant, remove what you do not use. Commit the files: your version is now the source of truth.

Keep in mind:

- **`--force` overwrites your changes.** To pick up a new version of a template, run `node ace ui:add button --force` and review the diff in git.
- **Keep the `data-izzy` attributes and the `izzy-*` elements** of interactive components. The Web Components look for those parts to add behaviour.

## Adding a variant

A typical change: a `ghost` appearance on the button. In `button.edge`, add the classes next to the existing appearances:

```edge
@let(tones = {
  solid: { ... },
  soft: { ... },
  outline: { ... },
  plain: { ... },
  ghost: {
    neutral: 'bg-transparent text-izzy-ink-soft hover:text-izzy-ink',
    brand: 'bg-transparent text-izzy-brand-text hover:underline',
  },
})
```

Then use it like any other value: `@ui.button({ appearance: 'ghost', tone: 'brand' })`.

## Building your own components

Your components can reuse the same building blocks:

```edge
{{-- resources/views/components/stat-card.edge --}}
@ui.card({ padding: 'md', class: $props.get('class') })
  <p class="text-sm text-izzy-ink-soft">{{ $props.get('label') }}</p>
  <p class="mt-1 text-3xl font-bold tracking-tight">{{ $props.get('value') }}</p>
@end
```

```edge
@!statCard({ label: 'Revenue', value: '$12,400' })
```

The [server helper](/docs/server-helper) `$ui` is available in every template, and [form-field](/docs/components/form-field) gives a custom control the same label, hint and error as the built-in ones.
