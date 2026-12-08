---
title: Form field
description: Label, hint and error around any control, including your own.
---

Every form component uses `form-field` for its label, hint and error. Use it directly to give a custom control the same layout and the same accessibility wiring.

```edge preview
@ui.formField({ label: 'Favourite colour', for: 'colour', hint: 'Used for your avatar background.', class: 'max-w-sm' })
  <input id="colour" name="colour" type="color" value="#e8590c" aria-describedby="colour-hint" class="h-10 w-20 rounded-izzy-control border-[1.5px] border-izzy-line bg-izzy-surface p-1">
@end
```

The hint and error get the ids `<for>-hint` and `<for>-error`. Point the control's `aria-describedby` at them.

## Errors

When `error` is not passed and `name` is, the field reads the first VineJS error for that name from the flash messages.

```edge preview
@ui.formField({ label: 'Website', for: 'site', error: 'The URL must start with https://', class: 'max-w-sm' })
  <input id="site" name="site" value="example.com" aria-invalid="true" aria-describedby="site-error" class="h-10 w-full rounded-izzy-control border-[1.5px] border-izzy-danger bg-izzy-surface px-3 text-sm">
@end
```

## Inline layout

`layout: 'inline'` puts the label in a column on the left from the `sm` breakpoint, for settings pages.

```edge preview
<div class="space-y-4">
  @!ui.input({ label: 'Display name', name: 'display', value: 'Ana Souza', layout: 'inline' })
  @!ui.input({ label: 'Email', name: 'mail', type: 'email', value: 'ana@example.com', layout: 'inline', hint: 'Only visible to your team.' })
</div>
```

## API

### Props

| Prop | Type | Default | Description |
|---|---|---|---|
| `label` | string | – | Label text. |
| `for` | string | – | Id of the control the label points to. |
| `hint` | string | – | Help text under the control. |
| `error` | string | from flash | Error message. Defaults to the VineJS error for `name`. |
| `name` | string | – | Field name used to look up the flash error. |
| `required` | boolean | `false` | Adds a `*` hidden from screen readers. Also set `required` on your control. |
| `layout` | `stacked` `inline` | `stacked` | Label above, or beside, the control. |
| `labelTag` | `label` `span` | `label` | Use `span` when the control is a group that has its own label. |

### Slots

| Slot | Description |
|---|---|
| main | The control. |
