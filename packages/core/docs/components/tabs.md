---
title: Tabs
description: Switch between panels of related content in the same place.
---

```edge preview
@ui.tabs({ items: ['Overview', 'Activity', 'Settings'], value: 'Overview', label: 'Project' })
  @ui.tabs.panel({ value: 'Overview' })
    @!ui.text({ tone: 'soft', text: 'Traffic is up 12% this week.' })
  @end
  @ui.tabs.panel({ value: 'Activity' })
    @!ui.text({ tone: 'soft', text: '3 deployments and 14 comments today.' })
  @end
  @ui.tabs.panel({ value: 'Settings' })
    @!ui.text({ tone: 'soft', text: 'Domains, environment variables and members.' })
  @end
@end
```

`<izzy-tabs>` follows the [tabs pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/): Tab enters the tab list, arrow keys move between tabs and show their panel at once, Home and End jump to the ends. Panels are matched to items by `value`.

## Appearances

```edge preview
<div class="space-y-6">
  @each(appearance in ['line', 'pill', 'boxed'])
    @ui.tabs({ appearance: appearance, label: appearance, items: [
      { value: 'code', label: 'Code', icon: 'lucide:code' },
      { value: 'issues', label: 'Issues', badge: '12' },
      { value: 'wiki', label: 'Wiki', disabled: true },
    ] })
      @ui.tabs.panel({ value: 'code' })
        @!ui.text({ size: 'sm', tone: 'soft', text: 'appearance: ' + appearance })
      @end
    @end
  @end
</div>
```

Items can be strings or objects with `value`, `label`, `icon`, `badge` and `disabled`.

## Vertical

```edge preview
@ui.tabs({ orientation: 'vertical', appearance: 'pill', label: 'Settings', items: ['Profile', 'Security', 'Billing'] })
  @ui.tabs.panel({ value: 'Profile' })
    @!ui.input({ label: 'Display name', name: 'display_name', value: 'Ana Souza', class: 'max-w-xs' })
  @end
  @ui.tabs.panel({ value: 'Security' })
    @!ui.switch({ label: 'Two-factor authentication', name: 'mfa' })
  @end
  @ui.tabs.panel({ value: 'Billing' })
    @!ui.text({ tone: 'soft', text: 'No invoices yet.' })
  @end
@end
```

With a vertical tab list, ArrowUp and ArrowDown move between tabs.

## Binding the selected tab

`<izzy-tabs>` holds a value like an input: it fires `input` and `change`, works with `wire:model` and `x-model`, and with a `name` it submits the selected tab with a form.

```edge
@ui.tabs({ items: ['Monthly', 'Yearly'], 'wire:model.live': 'billing' })
  ...
@end
```

## API

### tabs

| Prop | Type | Default | Description |
|---|---|---|---|
| `items` | `string[]` or `{ value, label, icon, badge, disabled }[]` | – | The tabs. |
| `value` | string | first enabled | Selected tab. |
| `appearance` | `line` `pill` `boxed` | `line` | Visual style. |
| `orientation` | `horizontal` `vertical` | `horizontal` | Direction of the tab list. |
| `size` | `sm` `md` | `md` | Size of the tabs. |
| `label` | string | – | Accessible name of the tab list. |
| `name` | string | – | Submits the selected value with a form. |

Slot: main, the `tabs.panel` components.

### tabs.panel

| Prop | Type | Description |
|---|---|---|
| `value` | string | Value of the item this panel belongs to. |
