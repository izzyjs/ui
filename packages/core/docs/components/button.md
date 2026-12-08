---
title: Button
description: Pill-shaped button or link with tones, appearances, sizes, icons and a loading state.
---

```edge preview
<div class="flex flex-wrap items-center gap-3">
  @ui.button({ tone: 'brand', iconStart: 'lucide:plus' })
    New project
  @end
  @ui.button({ appearance: 'outline' })
    Cancel
  @end
  @ui.button({ appearance: 'plain', iconEnd: 'lucide:arrow-right' })
    Learn more
  @end
</div>
```

## Appearances and tones

Four appearances (`solid`, `soft`, `outline`, `plain`) combine with six tones. Use one `solid` button per area for the main action.

```edge preview
<div class="space-y-3">
  @each(appearance in ['solid', 'soft', 'outline', 'plain'])
    <div class="flex flex-wrap gap-2">
      @each(tone in ['neutral', 'brand', 'danger', 'success', 'warning', 'info'])
        @ui.button({ appearance: appearance, tone: tone, size: 'sm' })
          {{ tone }}
        @end
      @end
    </div>
  @end
</div>
```

## Sizes

```edge preview
<div class="flex flex-wrap items-center gap-3">
  @ui.button({ size: 'sm', tone: 'brand' })
    Small
  @end
  @ui.button({ tone: 'brand' })
    Medium
  @end
  @ui.button({ size: 'lg', tone: 'brand' })
    Large
  @end
</div>
```

## Icons

`iconStart` and `iconEnd` take [icon names](/docs/icons). With `iconOnly` the button becomes square: give it an `aria-label`.

```edge preview
<div class="flex flex-wrap items-center gap-3">
  @ui.button({ iconStart: 'lucide:download', appearance: 'outline' })
    Export
  @end
  @!ui.button({ iconOnly: true, iconStart: 'lucide:pencil', appearance: 'soft', 'aria-label': 'Edit' })
  @!ui.button({ iconOnly: true, iconStart: 'lucide:trash-2', tone: 'danger', appearance: 'soft', 'aria-label': 'Delete' })
  @!ui.button({ iconOnly: true, iconStart: 'lucide:x', appearance: 'plain', size: 'sm', 'aria-label': 'Close' })
</div>
```

## Loading and disabled

`loading` replaces the start icon with a spinner, sets `aria-busy` and blocks clicks while keeping the label readable.

```edge preview
<div class="flex flex-wrap items-center gap-3">
  @ui.button({ tone: 'brand', loading: true })
    Saving
  @end
  @ui.button({ disabled: true })
    Disabled
  @end
</div>
```

With Livewire, disable it while the request runs:

```edge
@ui.button({ tone: 'brand', 'wire:click': 'save', 'wire:loading.attr': 'disabled' })
  Save
@end
```

## Links

With `href` the button renders an `<a>`. A disabled or loading link gets `aria-disabled` and stops receiving clicks.

```edge preview
@ui.button({ href: '/docs/installation', tone: 'brand', appearance: 'soft', iconEnd: 'lucide:arrow-right' })
  Read the installation guide
@end
```

## Shortcut and full width

```edge preview
<div class="max-w-sm space-y-3">
  @ui.button({ appearance: 'outline', iconStart: 'lucide:search', shortcut: '⌘K', block: true })
    Search
  @end
  @ui.button({ tone: 'brand', block: true })
    Continue
  @end
</div>
```

`shortcut` only displays the keys. Bind the keyboard shortcut yourself.

## API

### Props

| Prop | Type | Default | Description |
|---|---|---|---|
| `tone` | `neutral` `brand` `danger` `success` `warning` `info` | `neutral` | Colour of the button. |
| `appearance` | `solid` `soft` `outline` `plain` | `solid` | Visual weight. |
| `size` | `sm` `md` `lg` | `md` | Height and padding. |
| `iconStart`, `iconEnd` | string | – | Icon names shown before and after the label. |
| `iconOnly` | boolean | `false` | Square button that shows only `iconStart`. Needs an `aria-label`. |
| `loading` | boolean | `false` | Shows a spinner and blocks interaction. |
| `disabled` | boolean | `false` | Disables the button. |
| `href` | string | – | Renders a link instead of a button. |
| `type` | `button` `submit` `reset` | `button` | Type of the `<button>`. |
| `block` | boolean | `false` | Full width. |
| `shortcut` | string | – | Keyboard hint shown at the end. |

Other props, such as `wire:click`, `name`, `value` or `aria-*`, are passed to the element.

### Slots

| Slot | Description |
|---|---|
| main | The label. |
