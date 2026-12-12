---
title: Livewire & Alpine
description: Use the components with adonisjs-livewire and Alpine.js.
---

Izzy UI does not depend on Alpine.js or Livewire, and it works with both on the same page. Behaviour lives in native custom elements, so there is no conflict over who owns the markup.

`node ace configure @izzyjs/ui` sets the app up for one of two stacks: `livewire` (adonisjs-livewire, which brings Alpine) or `alpine` (Alpine.js only). See [Installation](/docs/installation). Templates can read the choice from `$ui.stack`:

```edge
@if($ui.stack === 'livewire')
  @!ui.pagination({ paginator: posts, wire: true })
@else
  @!ui.pagination({ paginator: posts })
@end
```

## Binding values

Pass `wire:*` and `x-*` attributes as props. They land on the element that holds the value:

```edge
@!ui.input({ label: 'Email', name: 'email', 'wire:model.live': 'email' })
@!ui.nativeSelect({ label: 'Country', name: 'country', options: countries, 'wire:model': 'country' })
@!ui.textarea({ label: 'Notes', name: 'notes', autosize: true, 'wire:model': 'notes' })
@!ui.switch({ label: 'Notifications', name: 'notify', 'x-model': 'notify' })
```

Group components apply the binding to every option:

```edge
@!ui.checkboxGroup({ legend: 'Channels', name: 'channels', options: ['Email', 'SMS', 'Push'], 'wire:model': 'channels' })
@!ui.radioGroup({ legend: 'Plan', name: 'plan', options: plans, variant: 'cards', 'wire:model.live': 'plan' })
```

Custom elements that hold a value, like `<izzy-tabs>`, expose `.value` and fire native `input` and `change` events. `wire:model` and `x-model` work on them as on any input:

```edge
@ui.tabs({ items: ['Overview', 'Activity'], value: 'Overview', 'wire:model': 'tab' })
  ...
@end
```

## Surviving morphs

Livewire updates the page by morphing the DOM. Izzy elements are built for that:

- they set themselves up in `connectedCallback` and clean up in `disconnectedCallback`;
- state that must survive an update (value, selected tab…) is reflected to attributes, so a morph keeps it;
- an overlay you opened in the browser (dialog, drawer, popover, menu) stays open, and parts an element draws itself, such as the segments of a time field, are left to it;
- a component's id comes from where it is written in your template, so it is the same on every render. Livewire matches elements by id when they have no `wire:key`, and keeps them instead of replacing them.

You do not need `wire:ignore` around Izzy components.

Pass an `id` yourself when the same template renders the same component more than once in separate renders: a partial used by two Livewire components on one page, or your own component that wraps an Izzy one. Components inside `@each` are numbered in order (`-2`, `-3`…), so give them an id from the row, such as `'menu-' + deal.id`, when rows can be added, removed or reordered.

To close a dialog from a component, dispatch `izzy:dialog-close` rather than stop rendering its `open` prop.

## Toasts from a component

Dispatch the `izzy:toast` browser event from a Livewire component. The [toaster](/docs/components/toaster) in your layout shows it:

```ts
// app/livewire/profile.ts
async save() {
  // ...
  this.dispatch('izzy:toast', { message: 'Profile saved', tone: 'success' })
}
```

From Alpine:

```edge
<button x-on:click="$dispatch('izzy:toast', { message: 'Copied!' })">Copy</button>
```

After a classic redirect, flash the toasts instead:

```ts
session.flash('izzy.toasts', [{ message: 'Project created', tone: 'success' }])
```

## Opening dialogs

Dialogs open by id. From a Livewire component:

```ts
this.dispatch('izzy:dialog-open', { id: 'invite' })
this.dispatch('izzy:dialog-close', { id: 'invite' })
```

From Alpine or plain JavaScript, use `IzzyUI.dialog.open('invite')`, or put `data-izzy-open="invite"` on any button. See [Dialog](/docs/components/dialog).

## Confirm before an action

[Confirm dialog](/docs/components/confirm-dialog) passes unknown attributes to its confirm button, so the Livewire action runs only after the user confirms:

```edge
@ui.button({ tone: 'danger', appearance: 'soft', 'data-izzy-open': 'delete-project' })
  Delete project
@end

@!ui.confirmDialog({
  id: 'delete-project',
  title: 'Delete this project?',
  message: 'Its deployments and logs are removed too. This cannot be undone.',
  confirmLabel: 'Delete',
  tone: 'danger',
  'wire:click': 'destroy',
})
```

## Pagination

[Pagination](/docs/components/pagination) renders buttons that call Livewire instead of links when you pass `wire`:

```edge
@!ui.pagination({ paginator: posts, wire: true })
```
