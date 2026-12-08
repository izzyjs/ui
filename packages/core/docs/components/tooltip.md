---
title: Tooltip
description: A short description shown when the user hovers or focuses an element.
---

```edge preview
<div class="flex gap-2">
  @ui.tooltip({ text: 'Save changes', shortcut: '⌘S' })
    @!ui.button({ appearance: 'outline', iconOnly: true, iconStart: 'lucide:save', 'aria-label': 'Save' })
  @end
  @ui.tooltip({ text: 'Download as CSV', placement: 'bottom' })
    @!ui.button({ appearance: 'outline', iconOnly: true, iconStart: 'lucide:download', 'aria-label': 'Download' })
  @end
</div>
```

The tooltip appears after a short delay on hover, at once on keyboard focus, and hides with Escape. It is linked to its trigger with `aria-describedby`, so screen readers read it as a description.

## When to use it

Tooltips add information to something that already has a name, like an icon button with an `aria-label`. Do not put essential or interactive content in them: touch screens have no hover. Use a [popover](/docs/components/popover) for that.

## API

### Props

| Prop | Type | Default | Description |
|---|---|---|---|
| `text` | string | – | Tooltip text. |
| `shortcut` | string | – | Keyboard hint shown next to the text. |
| `placement` | `top`, `bottom`, `left`, `right`, with `-start` or `-end` | `top` | Preferred position. |

The `delay` attribute of `<izzy-tooltip>` (150 ms by default) sets the hover delay.

### Slots

| Slot | Description |
|---|---|
| main | The trigger: a focusable element. |
