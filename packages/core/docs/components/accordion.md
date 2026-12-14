---
title: Accordion
description: A stack of sections that expand and collapse.
---

```edge preview
@ui.accordion({ class: 'max-w-xl' })
  @ui.accordion.item({ title: 'Is Izzy UI free?', open: true })
    Yes. The components on this site are MIT-licensed. Pro components are sold separately.
  @end
  @ui.accordion.item({ title: 'Does it need Alpine.js?' })
    No. Behaviour comes from small custom elements. Alpine and Livewire work alongside them.
  @end
  @ui.accordion.item({ title: 'Can I change the templates?' })
    Yes, they are copied into your app and belong to you.
  @end
@end
```

Each item is a native `<details>`, so it opens without JavaScript and the browser's find-in-page reveals hidden text. `<izzy-accordion>` adds the animation and closes the other items when `type` is `single`.

## Multiple open items and appearances

```edge preview
<div class="grid gap-6 lg:grid-cols-2">
  @ui.accordion({ type: 'multiple', appearance: 'separated' })
    @ui.accordion.item({ title: 'Shipping', icon: 'lucide:truck', description: '2–4 business days' })
      Free shipping on orders over $50.
    @end
    @ui.accordion.item({ title: 'Returns', icon: 'lucide:undo-2', description: '30 days' })
      Return any item in its original packaging.
    @end
  @end
  @ui.accordion({ appearance: 'plain' })
    @ui.accordion.item({ title: 'Plain item' })
      No border, for use inside other surfaces.
    @end
    @ui.accordion.item({ title: 'Disabled item', disabled: true })
      Not reachable.
    @end
  @end
</div>
```

## API

### accordion

| Prop | Type | Default | Description |
|---|---|---|---|
| `type` | `single` `multiple` | `single` | Whether opening an item closes the others. |
| `appearance` | `contained` `separated` `plain` | `contained` | One box, separate boxes, or no box. |

Slot: main, the `accordion.item` components.

### accordion.item

| Prop | Type | Default | Description |
|---|---|---|---|
| `title` | string | – | Text of the header button. |
| `description` | string | – | Second line in the header. |
| `icon` | string | – | Icon before the title. |
| `open` | boolean | `false` | Open on load. |
| `disabled` | boolean | `false` | Cannot be toggled. |

Slots: main (content), `title` (custom header content).
