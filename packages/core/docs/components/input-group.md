---
title: Input group
description: Joins an input with add-ons, buttons and selects into one control.
---

```edge preview
@ui.inputGroup({ label: 'Website', class: 'max-w-md' })
  @!ui.inputGroup.addon({ text: 'https://' })
  @!ui.input({ name: 'domain', placeholder: 'example.com', 'aria-label': 'Domain' })
@end
```

The group joins the borders of its children. Add-ons come from `inputGroup.addon`, which is installed with the group.

## With a button

```edge preview
@ui.inputGroup({ label: 'Invite by email', class: 'max-w-md' })
  @!ui.input({ name: 'invite', type: 'email', placeholder: 'teammate@example.com', 'aria-label': 'Email' })
  @ui.button({ tone: 'brand' })
    Invite
  @end
@end
```

## With a select and an icon

```edge preview
@ui.inputGroup({ label: 'Amount', class: 'max-w-md' })
  @!ui.inputGroup.addon({ icon: 'lucide:banknote' })
  @!ui.input({ name: 'amount', type: 'number', value: '120', 'aria-label': 'Amount' })
  @!ui.nativeSelect({ name: 'currency', options: ['USD', 'EUR', 'BRL'], 'aria-label': 'Currency' })
@end
```

## API

### input-group props

| Prop | Type | Default | Description |
|---|---|---|---|
| `label` | string | – | Accessible name of the group (`aria-label`). |

### inputGroup.addon props

| Prop | Type | Default | Description |
|---|---|---|---|
| `text` | string | – | Static text. |
| `icon` | string | – | Icon name. |

### Slots

| Slot | Description |
|---|---|
| main | Inputs, buttons, native selects and add-ons, in order. |

### Accessibility

The group has `role="group"`. Give each control inside an accessible name, since their labels are not shown.
