---
title: Popover
description: A non-modal panel anchored to a button, for filters, details and small forms.
---

```edge preview
@ui.popover({ title: 'Filters', placement: 'bottom-start' })
  @slot('trigger')
    @ui.button({ appearance: 'outline', iconStart: 'lucide:filter' })
      Filters
    @end
  @end
  <div class="space-y-3">
    @!ui.nativeSelect({ label: 'Status', name: 'status', options: ['Any', 'Open', 'Closed'] })
    @!ui.checkbox({ label: 'Only mine', name: 'mine' })
  </div>
@end
```

The panel opens on click, focus moves into it, and Escape or a click outside closes it. Unlike a [dialog](/docs/components/dialog), the rest of the page stays usable. Unlike a [tooltip](/docs/components/tooltip), it can hold interactive content.

## Placement and width

```edge preview
<div class="flex flex-wrap gap-3">
  @ui.popover({ placement: 'top', label: 'Keyboard shortcuts', width: 'w-56', padding: 'sm' })
    @slot('trigger')
      @ui.button({ appearance: 'soft', size: 'sm' })
        Shortcuts
      @end
    @end
    <dl class="grid grid-cols-[1fr_auto] gap-2 text-sm">
      <dt>Search</dt><dd>⌘K</dd>
      <dt>New project</dt><dd>N</dd>
    </dl>
  @end
  @ui.popover({ placement: 'right', title: 'What is a workspace?' })
    @slot('trigger')
      @!ui.button({ appearance: 'plain', size: 'sm', iconOnly: true, iconStart: 'lucide:circle-help', 'aria-label': 'What is a workspace?' })
    @end
    @!ui.text({ size: 'sm', tone: 'soft', text: 'A workspace groups projects, members and billing. You can belong to several.' })
  @end
</div>
```

## API

### Props

| Prop | Type | Default | Description |
|---|---|---|---|
| `title` | string | – | Heading of the panel, also its accessible name. |
| `label` | string | – | Accessible name when there is no title. |
| `placement` | `bottom-center`, `bottom-start`, `top`, `right`… | `bottom-center` | Preferred side and alignment. It flips when there is no room. |
| `width` | string | `w-72` | Tailwind width class of the panel. |
| `padding` | `none` `sm` `md` | `md` | Inner spacing. |
| `id` | string | generated | Id of the popover. |

### Slots

| Slot | Description |
|---|---|
| `trigger` | The button that opens the panel. |
| main | Panel content. |
