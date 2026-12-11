---
title: Server helper
description: The $ui global available in every Edge template.
---

The provider registers a `$ui` global in Edge. The templates use it, and so can your own views and components.

## Classes

```edge
{{-- Merge classes: later ones win, falsy values are dropped --}}
<div class="{{ $ui.cx('rounded-lg px-4', isActive && 'bg-izzy-sunken', $props.get('class')) }}">

{{-- Variants with tailwind-variants, wired to the same merge rules --}}
@let(badge = $ui.tv({
  base: 'inline-flex items-center rounded-full px-2 text-xs font-semibold',
  variants: { tone: { brand: 'bg-izzy-brand-soft text-izzy-brand-text', neutral: 'bg-izzy-sunken' } },
  defaultVariants: { tone: 'neutral' },
}))
<span class="{{ badge({ tone: 'brand' }) }}">New</span>
```

`$ui.cx` accepts strings, arrays and objects (`{ 'opacity-50': disabled }`). Both helpers know the `izzy-*` tokens, so `rounded-izzy-control` and `rounded-md` count as a conflict and the last one wins.

## Reference

| Member | Description |
|---|---|
| `$ui.cx(...values)` | Merges class names with tailwind-merge. |
| `$ui.tv(config)` | `tv` from tailwind-variants. |
| `$ui.id(prefix?, $caller?, $context?)` | An id such as `izzy-3f9a2c`, to link a label and a control. With `$caller` and `$context`, as the components pass them, it comes from where the component is written, so it is the same on every render. Without them it is random. |
| `$ui.bool(value)` | `true`, `'true'`, `''` and `'1'` are true. `false`, `'false'`, `'0'`, `null` and `undefined` are false. |
| `$ui.fieldError(ctx, name)` | The first VineJS error for `name` from the flash messages, or `null`: `$ui.fieldError({ flashMessages }, 'email')`. |
| `$ui.options(list)` | Normalises a list of options: `['a', 'b']` or `[{ value, label, disabled, group }]` become objects with `value` and `label`. |
| `$ui.groups(options)` | Groups normalised options by their `group` key, keeping their order. |
| `$ui.values(value, multiple?)` | Turns `'a,b'`, `['a', 'b']` or `'a'` into a list of strings. |
| `$ui.includes(list, value)` | Whether a value is selected, comparing as strings. |
| `$ui.initials(name)` | Initials from the first and last word: `'Ana Maria Souza'` gives `'AS'`. |
| `$ui.json(value)` | JSON that is safe inside an HTML attribute or a `<script>` tag. |
| `$ui.pages(current, last, siblings?)` | Page numbers for a pagination control, with `null` for gaps: `[1, null, 4, 5, 6, null, 10]`. |
| `$ui.pageUrl(base, n, name?)` | The URL of page `n`, keeping the other query parameters. |

The same helpers can be imported in TypeScript:

```ts
import { cx, tv, initials } from '@izzyjs/ui'
```
