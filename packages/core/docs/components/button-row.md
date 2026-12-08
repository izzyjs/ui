---
title: Button row
description: Joins buttons into one group with a shared border.
---

```edge preview
@ui.buttonRow({ label: 'Text alignment' })
  @!ui.button({ appearance: 'outline', iconOnly: true, iconStart: 'lucide:align-left', 'aria-label': 'Align left' })
  @!ui.button({ appearance: 'outline', iconOnly: true, iconStart: 'lucide:align-center', 'aria-label': 'Align center' })
  @!ui.button({ appearance: 'outline', iconOnly: true, iconStart: 'lucide:align-right', 'aria-label': 'Align right' })
@end
```

The buttons keep their own props. The row removes the inner corners and joins the borders, so it works best with `outline` and `soft` buttons of the same size.

## With labels

```edge preview
@ui.buttonRow({ label: 'Pagination' })
  @ui.button({ appearance: 'outline', iconStart: 'lucide:chevron-left' })
    Previous
  @end
  @ui.button({ appearance: 'outline', iconEnd: 'lucide:chevron-right' })
    Next
  @end
@end
```

## Vertical

```edge preview
@ui.buttonRow({ label: 'Zoom', orientation: 'vertical' })
  @!ui.button({ appearance: 'outline', iconOnly: true, iconStart: 'lucide:plus', 'aria-label': 'Zoom in' })
  @!ui.button({ appearance: 'outline', iconOnly: true, iconStart: 'lucide:minus', 'aria-label': 'Zoom out' })
@end
```

## API

### Props

| Prop | Type | Default | Description |
|---|---|---|---|
| `label` | string | – | Accessible name of the group (`aria-label`). |
| `orientation` | `horizontal` `vertical` | `horizontal` | Direction of the row. |

### Slots

| Slot | Description |
|---|---|
| main | The buttons. |

### Accessibility

The row has `role="group"`. Give it a `label` that describes what the buttons do together.
