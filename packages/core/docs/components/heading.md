---
title: Heading
description: Semantic heading whose visual size is independent from its level.
---

```edge preview
<div class="space-y-2">
  @!ui.heading({ level: 1, text: 'Project settings' })
  @!ui.heading({ level: 2, text: 'General' })
  @!ui.heading({ level: 3, text: 'Danger zone' })
</div>
```

## Level and size

`level` sets the tag (`h1` to `h6`) and the default size. `size` changes only the look, so a page can keep a correct outline while a sidebar title stays small:

```edge preview
<div class="space-y-3">
  @!ui.heading({ level: 2, size: 'sm', text: 'An h2 that looks small' })
  @!ui.heading({ level: 4, size: '2xl', text: 'An h4 that looks large' })
</div>
```

| Level | Default size |
|---|---|
| 1 | `2xl` |
| 2 | `xl` |
| 3 | `lg` |
| 4 | `md` |
| 5 | `sm` |
| 6 | `xs` |

## API

### Props

| Prop | Type | Default | Description |
|---|---|---|---|
| `level` | 1–6 | `2` | Heading level. |
| `size` | `xs` `sm` `md` `lg` `xl` `2xl` | by level | Visual size. |
| `text` | string | – | Heading text, or use the main slot. |

### Slots

| Slot | Description |
|---|---|
| main | Heading content, when `text` is not given. |
