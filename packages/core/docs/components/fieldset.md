---
title: Fieldset
description: Groups related fields under a legend and a description.
---

```edge preview
@ui.fieldset({ legend: 'Shipping address', description: 'Where we send your order.', class: 'max-w-md' })
  <div class="space-y-4">
    @!ui.input({ label: 'Street', name: 'street' })
    <div class="grid grid-cols-2 gap-4">
      @!ui.input({ label: 'City', name: 'city' })
      @!ui.input({ label: 'Postal code', name: 'zip' })
    </div>
  </div>
@end
```

## Disabled

`disabled` disables every native control inside, through the `disabled` attribute of `<fieldset>`.

```edge preview
@ui.fieldset({ legend: 'Billing', description: 'Managed by your organisation.', disabled: true, class: 'max-w-md' })
  @!ui.input({ label: 'Company', name: 'company', value: 'Acme Inc.' })
@end
```

## API

### Props

| Prop | Type | Default | Description |
|---|---|---|---|
| `legend` | string | – | Title of the group, read by screen readers with each field. |
| `description` | string | – | Text under the legend. |
| `disabled` | boolean | `false` | Disables every control inside. |

### Slots

| Slot | Description |
|---|---|
| main | The fields. |
