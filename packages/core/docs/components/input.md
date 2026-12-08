---
title: Input
description: Text input with a label, icons, prefixes and built-in clear, reveal and copy buttons.
---

```edge preview
@!ui.input({ label: 'Email', name: 'email', type: 'email', placeholder: 'you@example.com', hint: 'We never share it.', class: 'max-w-sm' })
```

## Icons, prefix and suffix

```edge preview
<div class="grid max-w-lg gap-4 sm:grid-cols-2">
  @!ui.input({ label: 'Search', name: 'q', iconStart: 'lucide:search', placeholder: 'Find a project' })
  @!ui.input({ label: 'Price', name: 'price', prefix: '$', suffix: 'USD', value: '49' })
</div>
```

## Clear, reveal and copy

These buttons are added by `<izzy-field-tools>`. They are keyboard accessible and announce their result.

```edge preview
<div class="grid max-w-lg gap-4">
  @!ui.input({ label: 'Filter', name: 'filter', value: 'status:open', clearable: true })
  @!ui.input({ label: 'Password', name: 'password', type: 'password', value: 'correct horse', revealable: true })
  @!ui.input({ label: 'API key', name: 'key', value: 'sk_live_51H8…', readonly: true, copyable: true })
</div>
```

## Sizes

```edge preview
<div class="grid max-w-sm gap-3">
  @!ui.input({ name: 's', size: 'sm', placeholder: 'Small', 'aria-label': 'Small' })
  @!ui.input({ name: 'm', placeholder: 'Medium', 'aria-label': 'Medium' })
  @!ui.input({ name: 'l', size: 'lg', placeholder: 'Large', 'aria-label': 'Large' })
</div>
```

## States and errors

```edge preview
<div class="grid max-w-lg gap-4 sm:grid-cols-2">
  @!ui.input({ label: 'Username', name: 'username', value: 'ana', error: 'This username is taken' })
  @!ui.input({ label: 'Workspace', name: 'workspace', value: 'acme', disabled: true })
</div>
```

Without `error`, the input shows the VineJS error for its `name` from the flash messages. See [Usage](/docs/usage#form-errors).

## With Livewire

Unknown props go to the `<input>`, so model bindings work as usual:

```edge
@!ui.input({ label: 'Search', name: 'q', iconStart: 'lucide:search', clearable: true, 'wire:model.live.debounce.300ms': 'q' })
```

Clearing fires `input` and `change`, so Livewire sees the empty value.

## API

### Props

| Prop | Type | Default | Description |
|---|---|---|---|
| `label` | string | – | Label text. Without it, pass an `aria-label`. |
| `name` | string | – | Field name, also used to find its flash error. |
| `id` | string | generated | Id of the `<input>`. |
| `type` | string | `text` | Input type. |
| `value`, `placeholder` | string | – | Native attributes. |
| `size` | `sm` `md` `lg` | `md` | Height. |
| `hint` | string | – | Help text. |
| `error` | string | from flash | Error message. |
| `required`, `disabled`, `readonly` | boolean | `false` | Native states. |
| `iconStart`, `iconEnd` | string | – | Icons inside the field. |
| `prefix`, `suffix` | string | – | Fixed text inside the field. |
| `clearable` | boolean | `false` | Button that clears the value. |
| `revealable` | boolean | `false` | Show/hide button for passwords. |
| `copyable` | boolean | `false` | Button that copies the value. |
| `layout` | `stacked` `inline` | `stacked` | Label above or beside the field. |
| `class` | string | – | Classes for the wrapper. |

Other props (`autocomplete`, `min`, `pattern`, `wire:model`…) go to the `<input>`.
