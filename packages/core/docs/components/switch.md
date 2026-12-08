---
title: Switch
description: An on/off control for settings that apply immediately.
---

```edge preview
@!ui.switch({ label: 'Email notifications', name: 'notify', checked: true })
```

The switch is a native checkbox with `role="switch"`. It submits like a checkbox and works with `wire:model` and `x-model`.

## With a hint and the label first

`labelPosition: 'start'` puts the label on the left and the switch at the end of the row, as in a settings list.

```edge preview
<div class="max-w-md divide-y divide-izzy-line">
  <div class="py-3">
    @!ui.switch({ label: 'Two-factor authentication', hint: 'Ask for a code when signing in on a new device.', name: 'mfa', labelPosition: 'start', checked: true })
  </div>
  <div class="py-3">
    @!ui.switch({ label: 'Weekly digest', hint: 'A summary of activity every Monday.', name: 'digest', labelPosition: 'start' })
  </div>
</div>
```

## Sizes and states

```edge preview
<div class="space-y-3">
  @!ui.switch({ label: 'Small', name: 'small', size: 'sm', checked: true })
  @!ui.switch({ label: 'Disabled', name: 'disabled', disabled: true })
</div>
```

## API

### Props

| Prop | Type | Default | Description |
|---|---|---|---|
| `label` | string | – | Label text. |
| `hint` | string | – | Text under the label. |
| `error` | string | from flash | Error message. |
| `name`, `id`, `value` | string | – | Native attributes. |
| `checked` | boolean | `false` | On state. |
| `labelPosition` | `end` `start` | `end` | Label after or before the switch. |
| `size` | `sm` `md` | `md` | Size. |
| `required`, `disabled` | boolean | `false` | Native states. |

Other props (`wire:model`, `x-model`…) go to the `<input>`.
