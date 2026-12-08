---
title: Text
description: Paragraph or inline text with a size, a tone and a weight.
---

```edge preview
<div class="max-w-prose space-y-2">
  @!ui.text({ text: 'Izzy UI renders on the server and upgrades on the client.' })
  @!ui.text({ tone: 'soft', size: 'sm', text: 'Last updated 3 minutes ago.' })
</div>
```

## Tones

```edge preview
<div class="space-y-1">
  @each(tone in ['default', 'soft', 'brand', 'danger', 'success'])
    @!ui.text({ tone: tone, text: 'The quick brown fox (' + tone + ')' })
  @end
</div>
```

## Sizes and weights

```edge preview
<div class="space-y-1">
  @!ui.text({ size: 'lg', weight: 'semibold', text: 'Large and semibold' })
  @!ui.text({ size: 'md', text: 'Medium (default)' })
  @!ui.text({ size: 'sm', weight: 'medium', text: 'Small and medium' })
  @!ui.text({ size: 'xs', tone: 'soft', text: 'Extra small' })
</div>
```

## Inline

Use `as: 'span'` inside another element. Edge tags must start their own line:

```edge preview
<p>
  Status:
  @!ui.text({ as: 'span', tone: 'success', weight: 'semibold', text: 'operational' })
</p>
```

## API

### Props

| Prop | Type | Default | Description |
|---|---|---|---|
| `as` | `p` `span` `div` | `p` | Element to render. |
| `size` | `xs` `sm` `md` `lg` | `md` | Font size. |
| `tone` | `default` `soft` `brand` `danger` `success` | `default` | Colour. |
| `weight` | `normal` `medium` `semibold` `bold` | `normal` | Font weight. |
| `text` | string | – | The text, or use the main slot. |

### Slots

| Slot | Description |
|---|---|
| main | Content, when `text` is not given. |
