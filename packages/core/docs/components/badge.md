---
title: Badge
description: Small pill label with a tone, an icon, a status dot and an optional remove button.
---

```edge preview
<div class="flex flex-wrap items-center gap-2">
  @ui.badge({ tone: 'success', dot: true })
    Active
  @end
  @ui.badge({ tone: 'warning', icon: 'lucide:clock' })
    Pending
  @end
  @ui.badge({ tone: 'brand', appearance: 'solid' })
    New
  @end
  @ui.badge()
    Draft
  @end
</div>
```

## Appearances

```edge preview
<div class="space-y-2">
  @each(appearance in ['soft', 'solid', 'outline'])
    <div class="flex flex-wrap gap-2">
      @each(tone in ['neutral', 'brand', 'danger', 'success', 'warning', 'info'])
        @ui.badge({ tone: tone, appearance: appearance })
          {{ tone }}
        @end
      @end
    </div>
  @end
</div>
```

## Sizes

```edge preview
<div class="flex items-center gap-2">
  @ui.badge({ size: 'sm', tone: 'info' })
    Small
  @end
  @ui.badge({ tone: 'info' })
    Medium
  @end
</div>
```

## Removable

`removable` adds a × button that removes the badge from the page. To react on the server too, listen to the click with Livewire or Alpine.

```edge preview
<div class="flex flex-wrap gap-2">
  @each(tag in ['design', 'frontend', 'urgent'])
    @ui.badge({ removable: true, removeLabel: 'Remove ' + tag })
      {{ tag }}
    @end
  @end
</div>
```

## API

### Props

| Prop | Type | Default | Description |
|---|---|---|---|
| `tone` | `neutral` `brand` `danger` `success` `warning` `info` | `neutral` | Colour. |
| `appearance` | `soft` `solid` `outline` | `soft` | Visual weight. |
| `size` | `sm` `md` | `md` | Size. |
| `icon` | string | – | Icon shown before the text. |
| `dot` | boolean | `false` | Small status dot before the text. |
| `removable` | boolean | `false` | Adds a remove button (`<izzy-dismiss>`). |
| `removeLabel` | string | `Remove` | Accessible name of the remove button. |

### Slots

| Slot | Description |
|---|---|
| main | The text. |
