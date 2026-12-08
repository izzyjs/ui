---
title: Native select
description: A styled native select, the right choice for short lists and mobile.
---

```edge preview
@!ui.nativeSelect({ label: 'Role', name: 'role', options: ['Owner', 'Admin', 'Editor', 'Viewer'], value: 'Editor', class: 'max-w-xs' })
```

It keeps the native `<select>`, so the platform picker, autofill and form submission work everywhere. For search, multiple values or rich options, see the Pro [select](/docs/components/select) and [combobox](/docs/components/combobox).

## Options with values

Options can be strings or objects with `value`, `label` and `disabled`. `placeholder` adds a first option that cannot be chosen again.

```edge preview
@!ui.nativeSelect({
  label: 'Region',
  name: 'region',
  placeholder: 'Choose a region',
  options: [
    { value: 'gru', label: 'São Paulo' },
    { value: 'iad', label: 'Washington, D.C.' },
    { value: 'fra', label: 'Frankfurt' },
    { value: 'nrt', label: 'Tokyo', disabled: true },
  ],
  class: 'max-w-xs',
})
```

## Raw options

Without `options`, the main slot is used, so you can write `<optgroup>`s yourself:

```edge preview
@ui.nativeSelect({ label: 'Time zone', name: 'tz', class: 'max-w-xs' })
  <optgroup label="Americas">
    <option>America/Sao_Paulo</option>
    <option>America/New_York</option>
  </optgroup>
  <optgroup label="Europe">
    <option>Europe/Lisbon</option>
  </optgroup>
@end
```

## API

### Props

| Prop | Type | Default | Description |
|---|---|---|---|
| `label`, `hint`, `error` | string | – | Same as [input](/docs/components/input). |
| `name`, `id` | string | – | Native attributes. |
| `options` | `string[]` or `{ value, label, disabled }[]` | – | The options. |
| `value` | string | – | Selected value. |
| `placeholder` | string | – | Disabled first option, selected when there is no value. |
| `size` | `sm` `md` `lg` | `md` | Height. |
| `required`, `disabled` | boolean | `false` | Native states. |
| `layout` | `stacked` `inline` | `stacked` | Label above or beside the field. |

Other props (`wire:model`, `x-model`, `autocomplete`…) go to the `<select>`.

### Slots

| Slot | Description |
|---|---|
| main | Raw `<option>` and `<optgroup>` elements, when `options` is not given. |
