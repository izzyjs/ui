---
title: Breadcrumb
description: Shows where the current page sits in the site hierarchy.
---

```edge preview
@!ui.breadcrumb({ items: [
  { label: 'Home', href: '/', icon: 'lucide:house' },
  { label: 'Projects', href: '/projects' },
  { label: 'Website redesign' },
] })
```

The last item is the current page: it is not a link and has `aria-current="page"`.

## Custom separator

```edge preview
@!ui.breadcrumb({ separator: 'lucide:slash', items: [{ label: 'Docs', href: '/docs/introduction' }, { label: 'Components', href: '/docs/components/button' }, { label: 'Breadcrumb' }] })
```

## Items as components

Use `breadcrumb.item` children when items need extra markup or attributes:

```edge preview
@ui.breadcrumb()
  @!ui.breadcrumb.item({ href: '/', label: 'Home' })
  @!ui.breadcrumb.item({ href: '/settings', label: 'Settings', 'data-turbo': 'false' })
  @!ui.breadcrumb.item({ label: 'Billing', current: true })
@end
```

## API

### breadcrumb

| Prop | Type | Default | Description |
|---|---|---|---|
| `items` | `{ label, href, icon }[]` | – | The trail. The last item is the current page. |
| `separator` | string | `lucide:chevron-right` | Icon between items. |
| `label` | string | `Breadcrumb` | Accessible name of the `<nav>`. |

Slot: main, `breadcrumb.item` children, when `items` is not given.

### breadcrumb.item

| Prop | Type | Default | Description |
|---|---|---|---|
| `label` | string | – | Text, or use the main slot. |
| `href` | string | – | Link target. |
| `icon` | string | – | Icon before the text. |
| `current` | boolean | `false` | Marks the current page. |
