---
title: Checkbox
description: A single checkbox with a label, a hint and an indeterminate state.
---

```edge preview
@!ui.checkbox({ label: 'I accept the terms of service', name: 'terms', required: true })
```

## With a hint

```edge preview
@!ui.checkbox({ label: 'Product updates', hint: 'One email a month about new features.', name: 'updates', checked: true })
```

## States

`indeterminate` shows a dash, for a "select all" box when only some items are selected.

```edge preview
<div class="space-y-3">
  @!ui.checkbox({ label: 'Select all', name: 'all', indeterminate: true })
  @!ui.checkbox({ label: 'Archived (read-only)', name: 'archived', checked: true, disabled: true })
  @!ui.checkbox({ label: 'Confirm the migration', name: 'confirm', error: 'You must confirm before continuing' })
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
| `checked` | boolean | `false` | Checked state. |
| `indeterminate` | boolean | `false` | Mixed state. |
| `required`, `disabled` | boolean | `false` | Native states. |

Other props (`wire:model`, `x-model`…) go to the `<input>`.

For several related options, use [checkbox group](/docs/components/checkbox-group).
