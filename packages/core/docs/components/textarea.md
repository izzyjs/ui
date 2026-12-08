---
title: Textarea
description: Multi-line input that can grow with its content and count characters.
---

```edge preview
@!ui.textarea({ label: 'Message', name: 'message', placeholder: 'Write a few words…', hint: 'Markdown is supported.', class: 'max-w-md' })
```

## Autosize

`autosize` grows the field as the user types (`<izzy-autosize>`). `maxRows` caps the growth, after which it scrolls.

```edge preview
@!ui.textarea({ label: 'Notes', name: 'notes', rows: 2, autosize: true, maxRows: 8, value: 'Type here and the field grows with the text.', class: 'max-w-md' })
```

## Character counter

`counter` shows the characters used out of `maxlength`, such as `34/160`. Screen readers hear it as "34 of 160" through `aria-describedby`.

```edge preview
@!ui.textarea({ label: 'Bio', name: 'bio', maxlength: 160, counter: true, value: 'Designer and developer in Lisbon.', class: 'max-w-md' })
```

## Initial value from the slot

```edge preview
@ui.textarea({ label: 'Address', name: 'address', rows: 3, class: 'max-w-md' })
221B Baker Street
London NW1 6XE
@end
```

## API

### Props

| Prop | Type | Default | Description |
|---|---|---|---|
| `label`, `hint`, `error` | string | – | Same as [input](/docs/components/input). |
| `name`, `id`, `value`, `placeholder` | string | – | Native attributes. |
| `rows` | number | `4` | Initial height. |
| `autosize` | boolean | `false` | Grow with the content. |
| `maxRows` | number | – | Maximum rows when autosizing. |
| `counter` | boolean | `false` | Show the character count, out of `maxlength` when set. |
| `required`, `disabled`, `readonly` | boolean | `false` | Native states. |
| `layout` | `stacked` `inline` | `stacked` | Label above or beside the field. |

Other props (`maxlength`, `wire:model`…) go to the `<textarea>`.

### Slots

| Slot | Description |
|---|---|
| main | Initial value, when `value` is not given. |
