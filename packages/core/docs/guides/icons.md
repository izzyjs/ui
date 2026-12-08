---
title: Icons
description: Iconify icons rendered on the server, with Lucide by default.
---

Icons are inline SVG rendered on the server by [edge-iconify](https://edgejs.dev/docs/edge-iconify). The provider registers the Lucide collection, so every component prop that takes an icon accepts a name like `lucide:plus`:

```edge preview
<div class="flex flex-wrap items-center gap-3">
  @ui.button({ iconStart: 'lucide:download', appearance: 'outline' })
    Download
  @end
  @ui.badge({ icon: 'lucide:zap', tone: 'warning' })
    Fast
  @end
  @!ui.input({ name: 'search', iconStart: 'lucide:search', placeholder: 'Search', 'aria-label': 'Search', class: 'w-56' })
</div>
```

Browse the names at [lucide.dev/icons](https://lucide.dev/icons).

## Icons in your own markup

The `@svg` tag and the `svg()` helper come from edge-iconify:

```edge
@svg('lucide:check', { class: 'size-4 text-izzy-success-text' })
{{ svg('lucide:arrow-right', { class: 'size-4' }) }}
```

Mark decorative icons with `aria-hidden="true"`. Izzy components already do this for the icons they render.

## Using another collection

The collection is set in `config/ui.ts`. Install any Iconify JSON package and point `icons` at it:

```sh
npm i @iconify-json/ph
```

```ts
// config/ui.ts
import { defineConfig } from '@izzyjs/ui'

export default defineConfig({
  icons: () => import('@iconify-json/ph/icons.json', { with: { type: 'json' } }),
})
```

Then use names from that collection, such as `ph:house`. The defaults of a few components use Lucide names (the chevron of a select, the × of a dialog). Search your templates for `lucide:` and change them too, the templates are yours.

To load several collections, keep the Lucide default and register more in a preload file:

```ts
// start/view.ts
import { addCollection } from 'edge-iconify'
import { icons as phosphor } from '@iconify-json/ph'

addCollection(phosphor)
```

Set `icons: false` to skip registering icons entirely.
