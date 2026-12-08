---
title: Client API
description: window.IzzyUI, the declarative attributes and the events emitted by the elements.
---

Importing `@izzyjs/ui/client` registers the elements and a small global API on `window.IzzyUI`.

## IzzyUI

```js
IzzyUI.toast('Saved', { tone: 'success', title: 'Done', duration: 4000 })
IzzyUI.dialog.open('invite')
IzzyUI.dialog.close('invite')
IzzyUI.version   // version of @izzyjs/ui, such as '0.1.1'
```

| Member | Description |
|---|---|
| `toast(message, options?)` | Shows a toast in the page's [toaster](/docs/components/toaster). Options: `tone` (`neutral`, `brand`, `danger`, `success`, `warning`, `info`), `title`, `duration` in ms (`0` keeps it until closed). |
| `dialog.open(id)` | Opens the [dialog](/docs/components/dialog) with that id. |
| `dialog.close(id)` | Closes it. |
| `version` | The package version. |

## Declarative attributes

No JavaScript is needed to open and close dialogs:

```edge
<button type="button" data-izzy-open="invite">Invite</button>
<button type="button" data-izzy-close="invite">Cancel</button>
```

An empty `data-izzy-close` closes the dialog that contains the button.

```edge preview
<div class="flex gap-3">
  @ui.button({ tone: 'brand', onclick: "IzzyUI.toast('Changes saved', { tone: 'success' })" })
    Show a toast
  @end
  @ui.button({ appearance: 'outline', 'data-izzy-open': 'client-api-demo' })
    Open a dialog
  @end
</div>

@ui.dialog({ id: 'client-api-demo', title: 'Opened with data-izzy-open', size: 'sm' })
  @!ui.text({ text: 'Close it with Escape, the × button or the button below.' })
  @slot('footer')
    @ui.button({ 'data-izzy-close': '' })
      Close
    @end
  @end
@end
```

## Window events

The elements listen on `window`, so the server, Livewire or Alpine can drive them:

| Event | Detail | Effect |
|---|---|---|
| `izzy:toast` | `{ message, tone?, title?, duration? }`, or an array of them | Shows toasts |
| `izzy:dialog-open` | `{ id }` | Opens a dialog |
| `izzy:dialog-close` | `{ id }` | Closes a dialog |

## Events from the elements

Elements dispatch bubbling events you can listen to with `addEventListener`, `x-on` or `wire:`:

| Event | Fired by | Detail |
|---|---|---|
| `izzy:open`, `izzy:close` | Menus, popovers, dialogs | – |
| `izzy:select` | Menus | `{ value, checked? }` of the chosen item |
| `input`, `change` | Elements that hold a value, such as tabs | Native events, after a change made by the user |

```edge
@ui.menu({ trigger: 'Sort', 'x-on:izzy:select': 'sort = $event.detail.value' })
  ...
@end
```

## Translating the built-in texts

Templates expose their visible texts as props (`closeLabel`, `copiedLabel`, `previousLabel`…). Texts created by the elements themselves can be changed with `label-*` attributes on the element, such as `label-copied="Copié"`.

## Loading only some elements

`@izzyjs/ui/client` registers all of them (9.3 KB min+gzip). To load less, import elements one by one:

```js
import '@izzyjs/ui/client/menu'
import '@izzyjs/ui/client/dialog'
```

Each import registers its element. `window.IzzyUI` and the `data-izzy-open` / `data-izzy-close` attributes come with the `dialog` and `toaster` modules, which need them. The available modules are `accordion`, `autosize`, `copy`, `dialog`, `dismiss`, `field-tools`, `menu`, `popover`, `tabs`, `toaster` and `tooltip`.
