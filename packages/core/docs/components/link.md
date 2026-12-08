---
title: Link
description: Inline text link, optionally opening an external page.
---

```edge preview
<p>
  Read the
  @ui.link({ href: '/docs/installation' })
    installation guide
  @end
  before you start.
</p>
```

## External links

`external` opens the link in a new tab, adds `rel="noopener noreferrer"` and an icon, and tells screen readers that it opens a new tab.

```edge preview
@ui.link({ href: 'https://adonisjs.com', external: true })
  AdonisJS documentation
@end
```

## Neutral tone

```edge preview
<p class="text-sm text-izzy-ink-soft">
  By signing up you accept the
  @ui.link({ href: '#', tone: 'neutral' })
    terms of service
  @end
</p>
```

## API

### Props

| Prop | Type | Default | Description |
|---|---|---|---|
| `href` | string | – | Link target. |
| `text` | string | – | Link text, or use the main slot. |
| `tone` | `brand` `neutral` | `brand` | Colour. |
| `external` | boolean | `false` | Opens in a new tab, with an icon and a screen-reader note. |
| `externalLabel` | string | `opens in a new tab` | Screen-reader text for external links. |

### Slots

| Slot | Description |
|---|---|
| main | Link content, when `text` is not given. |
