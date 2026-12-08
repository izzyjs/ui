---
title: Checkbox group
description: A group of checkboxes shown as a list, cards or chips.
---

```edge preview
@!ui.checkboxGroup({ legend: 'Notify me about', name: 'events[]', options: ['Comments', 'Mentions', 'Deployments'], value: ['Mentions'] })
```

Use a name ending in `[]` so the browser submits every checked value.

## Cards

Options can have a description and an icon. The `cards` variant gives them more room.

```edge preview
@!ui.checkboxGroup({
  legend: 'Add-ons',
  name: 'addons[]',
  variant: 'cards',
  value: ['backups'],
  options: [
    { value: 'backups', label: 'Daily backups', description: 'Kept for 30 days.', icon: 'lucide:database' },
    { value: 'cdn', label: 'Global CDN', description: 'Assets served from 300 cities.', icon: 'lucide:globe' },
  ],
})
```

## Chips

```edge preview
@!ui.checkboxGroup({ legend: 'Skills', name: 'skills[]', variant: 'chips', options: ['TypeScript', 'Edge', 'Tailwind', 'SQL', 'Design'], value: ['TypeScript', 'Edge'] })
```

## Horizontal

```edge preview
@!ui.checkboxGroup({ legend: 'Days', name: 'days[]', direction: 'horizontal', options: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], hint: 'Pick the days the report runs.' })
```

## With Livewire

Unknown props are applied to every checkbox, so one binding covers the group:

```edge
@!ui.checkboxGroup({ legend: 'Channels', name: 'channels', options: ['Email', 'SMS'], 'wire:model': 'channels' })
```

## API

### Props

| Prop | Type | Default | Description |
|---|---|---|---|
| `legend` | string | – | Label of the group. |
| `name` | string | – | Name of every checkbox (add `[]` for form posts). |
| `options` | `string[]` or `{ value, label, description, icon, disabled }[]` | – | The options. |
| `value` | `string[]` | `[]` | Checked values. |
| `variant` | `list` `cards` `chips` | `list` | Layout. |
| `direction` | `vertical` `horizontal` | `vertical` | Direction of the `list` variant. |
| `hint`, `error` | string | – | Help and error text for the group. |
| `required`, `disabled` | boolean | `false` | States of the group. |

### Accessibility

The group is a `<fieldset>` with a `<legend>`, and its hint and error are linked with `aria-describedby`.
