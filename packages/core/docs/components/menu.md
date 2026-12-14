---
title: Menu
description: A menu button with items, checkable items, radio groups and submenus.
---

```edge preview
@ui.menu({ trigger: 'Actions', label: 'Project actions' })
  @ui.menu.item({ icon: 'lucide:pencil', shortcut: '⌘E', value: 'edit' })
    Edit
  @end
  @ui.menu.item({ icon: 'lucide:copy', value: 'duplicate' })
    Duplicate
  @end
  @ui.menu.sub({ label: 'Share', icon: 'lucide:share-2' })
    @ui.menu.item({ value: 'link' })
      Copy link
    @end
    @ui.menu.item({ value: 'email' })
      Send by email
    @end
  @end
  @!ui.menu.divider()
  @ui.menu.item({ icon: 'lucide:trash-2', tone: 'danger', value: 'delete' })
    Delete
  @end
@end
```

`<izzy-menu>` follows the [menu button pattern](https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/): arrow keys move between items, Home and End jump to the ends, typing a letter jumps to the matching item, Escape closes the menu and returns focus to the trigger. Submenus open with ArrowRight or on hover.

## Reacting to a choice

Each item fires a bubbling `izzy:select` event with its `value`. Unknown props on an item go to the item itself, so `wire:click` and `href` work as expected:

```edge
@ui.menu({ trigger: 'Sort', 'x-on:izzy:select': 'sort = $event.detail.value' })
  @ui.menu.item({ value: 'newest' })
    Newest first
  @end
  @ui.menu.item({ value: 'oldest' })
    Oldest first
  @end
@end

@ui.menu({ trigger: 'Account' })
  @ui.menu.item({ href: '/settings', icon: 'lucide:settings' })
    Settings
  @end
  @ui.menu.item({ icon: 'lucide:log-out', 'wire:click': 'logout' })
    Sign out
  @end
@end
```

## Checkable items and radio groups

```edge preview
@ui.menu({ trigger: 'View', icon: 'lucide:sliders-horizontal', label: 'View options' })
  @!ui.menu.label({ text: 'Show' })
  @ui.menu.check({ value: 'archived', checked: true })
    Archived projects
  @end
  @ui.menu.check({ value: 'drafts' })
    Drafts
  @end
  @!ui.menu.divider()
  @ui.menu.radioGroup({ label: 'Density' })
    @ui.menu.radio({ value: 'compact' })
      Compact
    @end
    @ui.menu.radio({ value: 'comfortable', checked: true })
      Comfortable
    @end
  @end
@end
```

Check items toggle `aria-checked` and keep the menu open. Their `izzy:select` event carries `{ value, checked }`.

## Custom trigger

Any button or link can open the menu through the `trigger` slot:

```edge preview
@ui.menu({ label: 'Account', placement: 'bottom-end' })
  @slot('trigger')
    @!ui.button({ appearance: 'plain', iconOnly: true, iconStart: 'lucide:ellipsis-vertical', 'aria-label': 'More options' })
  @end
  @ui.menu.item({ icon: 'lucide:user', description: 'Name, avatar and email' })
    Profile
  @end
  @ui.menu.item({ icon: 'lucide:log-out', disabled: true })
    Sign out
  @end
@end
```

A menu never grows wider than its container. To stretch a trigger across a narrow space, such as an account button at the bottom of a sidebar, pass `class: 'block'` and give the trigger `w-full`. Long text inside it then truncates instead of overflowing:

```edge
@ui.menu({ label: 'Account', placement: 'top-start', class: 'block' })
  @slot('trigger')
    <button type="button" class="flex w-full min-w-0 items-center gap-3">
      @!ui.avatar({ name: 'Maria Fernanda', size: 'sm' })
      <span class="min-w-0 flex-1 truncate">maria.fernanda.albuquerque@example.com</span>
    </button>
  @end
  @ui.menu.item({ icon: 'lucide:log-out' })
    Sign out
  @end
@end
```

## API

### menu

| Prop | Type | Default | Description |
|---|---|---|---|
| `trigger` | string | – | Text of the default trigger button. |
| `icon` | string | – | Icon of the default trigger button. |
| `tone`, `appearance`, `size` | – | `neutral`, `outline`, `md` | Style of the default trigger button. |
| `label` | string | – | Accessible name of the menu. |
| `placement` | `bottom-start`, `bottom-end`, `top-start`… | `bottom-start` | Where the panel opens. It flips when there is no room. |
| `width` | string | – | Tailwind width class for the panel, such as `w-64`. |
| `id` | string | generated | Id of the menu. |

Slots: `trigger` (custom trigger), main (the items).

### menu.item

| Prop | Type | Default | Description |
|---|---|---|---|
| `value` | string | text | Value sent with `izzy:select`. |
| `icon` | string | – | Leading icon. |
| `shortcut` | string | – | Keyboard hint at the end. |
| `description` | string | – | Second line of text. |
| `tone` | `neutral` `danger` | `neutral` | Colour, for destructive items. |
| `href` | string | – | Renders a link. |
| `disabled` | boolean | `false` | Skipped by the keyboard and not clickable. |

### menu.check, menu.radio

| Prop | Type | Default | Description |
|---|---|---|---|
| `value` | string | text | Value sent with `izzy:select`. |
| `checked` | boolean | `false` | Initial state. |
| `icon` | string | – | Leading icon. |
| `shortcut` | string | – | Keyboard hint (`menu.check` only). |
| `disabled` | boolean | `false` | Disabled item. |

### menu.radioGroup, menu.label, menu.sub, menu.divider

| Component | Props | Description |
|---|---|---|
| `menu.radioGroup` | `label` | Groups `menu.radio` items so only one is checked. The label is shown and used as the group's name. |
| `menu.label` | `text` | A non-interactive heading. |
| `menu.sub` | `label`, `icon`, `disabled` | An item that opens a nested menu with its main slot. |
| `menu.divider` | – | A separator. |
