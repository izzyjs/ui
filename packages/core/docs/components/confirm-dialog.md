---
title: Confirm dialog
description: A ready-made dialog that asks the user to confirm an action.
---

```edge preview
@ui.button({ tone: 'danger', appearance: 'soft', iconStart: 'lucide:trash-2', 'data-izzy-open': 'confirm-delete' })
  Delete project
@end

@!ui.confirmDialog({
  id: 'confirm-delete',
  title: 'Delete this project?',
  message: 'Its deployments, logs and domains are removed too. This cannot be undone.',
  confirmLabel: 'Delete project',
})
```

It uses `role="alertdialog"` and puts focus on the cancel button first, so pressing Enter by accident does not confirm.

## Running the action

Props that the component does not know go to the confirm button. Attach the action there:

```edge
{{-- Livewire --}}
@!ui.confirmDialog({ id: 'confirm-archive', title: 'Archive?', confirmLabel: 'Archive', tone: 'brand', 'wire:click': 'archive' })

{{-- Submit a form by id --}}
<form id="delete-form" method="POST" action="{{ urlFor('projects.destroy', { id: project.id }) }}">
  {{ csrfField() }}
</form>
@!ui.confirmDialog({ id: 'confirm-destroy', title: 'Delete?', type: 'submit', form: 'delete-form' })
```

The confirm button also closes the dialog.

For full control, replace the confirm button with the `confirm` slot:

```edge
@ui.confirmDialog({ id: 'confirm-leave', title: 'Leave the workspace?', tone: 'danger' })
  @slot('confirm')
    <form method="POST" action="/workspace/leave">
      {{ csrfField() }}
      @ui.button({ type: 'submit', tone: 'danger' })
        Leave
      @end
    </form>
  @end
@end
```

## Tones

```edge preview
@ui.button({ appearance: 'outline', 'data-izzy-open': 'confirm-publish' })
  Publish
@end

@!ui.confirmDialog({
  id: 'confirm-publish',
  tone: 'brand',
  title: 'Publish the changes?',
  message: 'Visitors will see the new version right away.',
  confirmLabel: 'Publish',
  cancelLabel: 'Not yet',
})
```

## API

### Props

| Prop | Type | Default | Description |
|---|---|---|---|
| `id` | string | required | Id used to open the dialog. |
| `title` | string | `Are you sure?` | Question. |
| `message` | string | – | Consequences of the action. |
| `confirmLabel` | string | `Confirm` | Text of the confirm button. |
| `cancelLabel` | string | `Cancel` | Text of the cancel button. |
| `tone` | `danger` `brand` `warning`… | `danger` | Colour of the icon and confirm button. |
| `icon` | string | per tone | Icon next to the title. |
| `persistent` | boolean | `false` | Ignore Escape and backdrop clicks. |
| `open` | boolean | `false` | Open on page load. |

Other props go to the confirm button.

### Slots

| Slot | Description |
|---|---|
| main | Extra content under the message. |
| `confirm` | Replaces the confirm button. |
