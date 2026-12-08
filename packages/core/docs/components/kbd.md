---
title: Kbd
description: A keyboard key, for shortcuts in text and menus.
---

```edge preview
<p class="text-sm">
  Press
  @!ui.kbd({ text: '⌘' })
  @!ui.kbd({ text: 'K' })
  to open the command palette.
</p>
```

## Sizes

```edge preview
<div class="flex items-center gap-3">
  @!ui.kbd({ size: 'sm', text: 'Esc' })
  @!ui.kbd({ text: 'Esc' })
</div>
```

## API

### Props

| Prop | Type | Default | Description |
|---|---|---|---|
| `text` | string | – | The key, or use the main slot. |
| `size` | `sm` `md` | `md` | Size. |

### Slots

| Slot | Description |
|---|---|
| main | Key content, when `text` is not given. |
