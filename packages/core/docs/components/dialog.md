---
title: Dialog
description: A modal dialog built on the native dialog element.
---

```edge preview
@ui.dialog.trigger({ target: 'dialog-invite', tone: 'brand', iconStart: 'lucide:user-plus' })
  Invite people
@end

@ui.dialog({ id: 'dialog-invite', title: 'Invite people', description: 'They will get an email with a link to join.' })
  @!ui.input({ label: 'Email', name: 'email', type: 'email', placeholder: 'teammate@example.com' })
  @slot('footer')
    @ui.button({ appearance: 'outline', 'data-izzy-close': 'dialog-invite' })
      Cancel
    @end
    @ui.button({ tone: 'brand' })
      Send invite
    @end
  @end
@end
```

`<izzy-dialog>` opens a native `<dialog>` as a modal: focus moves inside and stays there, the page behind cannot scroll, and Escape, the × button or a click on the backdrop closes it. Focus then returns to the button that opened it.

## Opening and closing

A dialog needs an `id`. Open it with any of these:

- `dialog.trigger` with `target`, a button that takes every [button](/docs/components/button) prop;
- `data-izzy-open="<id>"` on any element;
- `IzzyUI.dialog.open('<id>')` in JavaScript;
- the `izzy:dialog-open` event, such as `this.dispatch('izzy:dialog-open', { id: 'invite' })` from Livewire.

Close it with `data-izzy-close="<id>"` (an empty value closes the dialog around the button), `IzzyUI.dialog.close('<id>')` or `izzy:dialog-close`. To open it on page load, pass `open: true`.

## Sizes

```edge preview
<div class="flex flex-wrap gap-2">
  @each(size in ['sm', 'md', 'lg', 'xl'])
    @ui.dialog.trigger({ target: 'dialog-size-' + size, appearance: 'outline', size: 'sm' })
      {{ size }}
    @end
    @ui.dialog({ id: 'dialog-size-' + size, title: 'Size ' + size, size: size })
      @!ui.text({ tone: 'soft', text: 'The width changes, the height follows the content and scrolls when needed.' })
    @end
  @end
</div>
```

`full` takes the whole viewport.

## Persistent

`persistent` ignores Escape and backdrop clicks, for flows the user must finish or cancel explicitly. Pair it with `closable: false` to hide the × button.

```edge preview
@ui.dialog.trigger({ target: 'dialog-terms', appearance: 'outline' })
  Review terms
@end

@ui.dialog({ id: 'dialog-terms', title: 'Updated terms of service', persistent: true, closable: false, size: 'sm' })
  @!ui.text({ tone: 'soft', text: 'We changed how we process invoices. Please accept to continue.' })
  @slot('footer')
    @ui.button({ tone: 'brand', 'data-izzy-close': '' })
      Accept
    @end
  @end
@end
```

## API

### Props

| Prop | Type | Default | Description |
|---|---|---|---|
| `id` | string | required | Id used to open and close the dialog. |
| `title` | string | – | Heading, also the accessible name. |
| `description` | string | – | Text under the title, linked with `aria-describedby`. |
| `size` | `sm` `md` `lg` `xl` `full` | `md` | Width. |
| `persistent` | boolean | `false` | Ignore Escape and backdrop clicks. |
| `closable` | boolean | `true` | Show the × button. |
| `closeLabel` | string | `Close` | Accessible name of the × button. |
| `open` | boolean | `false` | Open on page load. |
| `role` | `dialog` `alertdialog` | `dialog` | Use `alertdialog` for urgent confirmations. |

### Slots

| Slot | Description |
|---|---|
| main | Dialog content. It scrolls when it is too tall. |
| `footer` | Actions, aligned to the end. |

### dialog.trigger

| Prop | Type | Description |
|---|---|---|
| `target` | string | Id of the dialog to open. |

It also takes every [button](/docs/components/button) prop.
