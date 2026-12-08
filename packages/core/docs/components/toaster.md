---
title: Toaster
description: The region that shows toast notifications from the server, Livewire and JavaScript.
---

Place one toaster in your main layout:

```edge
@!ui.toaster()
```

Then show toasts from anywhere:

```edge preview
<div class="flex flex-wrap gap-2">
  @ui.button({ onclick: "IzzyUI.toast('Changes saved', { tone: 'success' })" })
    Success
  @end
  @ui.button({ appearance: 'outline', onclick: "IzzyUI.toast('We could not reach the server. Retrying…', { tone: 'danger', title: 'Connection lost' })" })
    Error with a title
  @end
  @ui.button({ appearance: 'outline', onclick: "IzzyUI.toast('This one stays until you close it.', { duration: 0 })" })
    Sticky
  @end
</div>
```

## Sources

| From | How |
|---|---|
| JavaScript | `IzzyUI.toast(message, { tone, title, duration })` |
| Livewire | `this.dispatch('izzy:toast', { message: 'Saved', tone: 'success' })` |
| Alpine | `$dispatch('izzy:toast', { message: 'Saved' })` |
| A redirect | `session.flash('izzy.toasts', [{ message: 'Project created', tone: 'success' }])` |
| The current render | `@!ui.toaster({ toasts: [{ message: 'Welcome back' }] })` |

Flashed toasts are read on the next page load, so they survive the redirect after a form post:

```ts
// app/controllers/projects_controller.ts
async store({ session, response }: HttpContext) {
  // ...
  session.flash('izzy.toasts', [{ message: 'Project created', tone: 'success' }])
  return response.redirect().toRoute('projects.index')
}
```

## Behaviour

- Toasts close after 5 seconds, or `duration` ms. `duration: 0` keeps a toast until the user closes it.
- The timer pauses while the pointer is over the stack or focus is inside it.
- On touch screens, a swipe dismisses a toast.
- At most 5 toasts are shown, the oldest go first.
- Toasts are announced by screen readers. Danger toasts are announced at once, as alerts.

## API

### Props

| Prop | Type | Default | Description |
|---|---|---|---|
| `position` | `bottom-end` `bottom-start` `bottom-center` `top-end` `top-start` `top-center` | `bottom-end` | Corner of the stack. |
| `duration` | number | `5000` | Default duration in ms. |
| `max` | number | `5` | Maximum visible toasts. |
| `toasts` | `{ message, tone, title, duration }[]` | – | Toasts to show on load, besides the flashed ones. |
| `label` | string | `Notifications` | Accessible name of the region. |
| `closeLabel` | string | `Dismiss notification` | Accessible name of each close button. |

### Toast options

| Option | Type | Default | Description |
|---|---|---|---|
| `message` | string | – | Text of the toast. |
| `title` | string | – | Bold first line. |
| `tone` | `neutral` `brand` `success` `warning` `danger` `info` | `neutral` | Colour and icon. |
| `duration` | number | toaster's | Time on screen in ms, `0` for sticky. |
