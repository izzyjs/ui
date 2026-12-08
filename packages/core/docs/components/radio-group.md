---
title: Radio group
description: One choice among several, as a list, cards or a segmented control.
---

```edge preview
@!ui.radioGroup({ legend: 'Visibility', name: 'visibility', value: 'team', options: [
  { value: 'private', label: 'Private', description: 'Only you can see it.' },
  { value: 'team', label: 'Team', description: 'Everyone in your workspace.' },
  { value: 'public', label: 'Public', description: 'Anyone with the link.' },
] })
```

## Cards

```edge preview
@!ui.radioGroup({
  legend: 'Plan',
  name: 'plan',
  variant: 'cards',
  value: 'pro',
  options: [
    { value: 'hobby', label: 'Hobby', description: 'Free for personal projects', icon: 'lucide:leaf' },
    { value: 'pro', label: 'Pro', description: '$20 per month', icon: 'lucide:rocket' },
  ],
})
```

## Segmented

A compact control for two to five short options, such as a view switcher:

```edge preview
<div class="flex flex-wrap items-center gap-4">
  @!ui.radioGroup({ legend: 'Period', name: 'period', variant: 'segmented', options: ['Day', 'Week', 'Month'], value: 'Week' })
  @!ui.radioGroup({ legend: 'Size', name: 'density', variant: 'segmented', size: 'sm', options: ['Compact', 'Comfortable'], value: 'Compact' })
</div>
```

## Horizontal

```edge preview
@!ui.radioGroup({ legend: 'Shirt size', name: 'shirt', direction: 'horizontal', options: ['S', 'M', 'L', 'XL'] })
```

## API

### Props

| Prop | Type | Default | Description |
|---|---|---|---|
| `legend` | string | – | Label of the group. |
| `name` | string | – | Name of the radios. |
| `options` | `string[]` or `{ value, label, description, icon, disabled }[]` | – | The options. |
| `value` | string | – | Selected value. |
| `variant` | `list` `cards` `segmented` | `list` | Layout. |
| `direction` | `vertical` `horizontal` | `vertical` | Direction of the `list` variant. |
| `size` | `sm` `md` `lg` | `md` | Size of the `segmented` variant. |
| `hint`, `error` | string | – | Help and error text. |
| `required`, `disabled` | boolean | `false` | States of the group. |

Other props (`wire:model`, `x-model`…) are applied to every radio.

### Accessibility

The group is a `<fieldset>` of native radios: arrow keys move the selection, and Tab enters and leaves the group.
