---
title: Progress
description: Linear and circular indicators for the progress of a task.
---

```edge preview
<div class="max-w-md space-y-5">
  @!ui.progress({ label: 'Uploading report.pdf', value: 64, showValue: true })
  @!ui.progress({ label: 'Storage', value: 92, tone: 'warning', valueText: '9.2 of 10 GB', showValue: true })
</div>
```

## Indeterminate

Without a `value`, or with `indeterminate`, the bar animates to show that work is in progress without a known end.

```edge preview
@!ui.progress({ label: 'Preparing your export', class: 'max-w-md' })
```

## Tones and sizes

```edge preview
<div class="max-w-md space-y-3">
  @!ui.progress({ value: 30, size: 'sm', tone: 'info', 'aria-label': 'Small' })
  @!ui.progress({ value: 55, tone: 'success', 'aria-label': 'Medium' })
  @!ui.progress({ value: 80, size: 'lg', tone: 'danger', 'aria-label': 'Large' })
</div>
```

## Progress ring

`progress.ring` is installed with `progress`. It suits dashboards and small spaces.

```edge preview
<div class="flex flex-wrap items-center gap-6">
  @!ui.progress.ring({ value: 72, label: 'Profile completion' })
  @!ui.progress.ring({ value: 45, size: 'lg', tone: 'success', label: 'Tasks done' })
  @!ui.progress.ring({ indeterminate: true, size: 'sm', label: 'Loading' })
  @ui.progress.ring({ value: 3, max: 5, size: 'xl', label: 'Steps' })
    <span class="text-sm font-semibold">3/5</span>
  @end
</div>
```

## API

### progress

| Prop | Type | Default | Description |
|---|---|---|---|
| `value` | number | – | Current value. Omit it for an indeterminate bar. |
| `max` | number | `100` | Maximum value. |
| `label` | string | – | Visible label, also the accessible name. |
| `showValue` | boolean | `false` | Show the percentage, or `valueText`. |
| `valueText` | string | – | Text that replaces the percentage, also read by screen readers. |
| `indeterminate` | boolean | `false` | Animated bar with no value. |
| `tone` | `brand` `success` `warning` `danger` `info` `neutral` | `brand` | Colour. |
| `size` | `sm` `md` `lg` | `md` | Thickness. |

Without a visible `label`, pass an `aria-label`.

### progress.ring

| Prop | Type | Default | Description |
|---|---|---|---|
| `value`, `max` | number | –, `100` | Progress. |
| `label` | string | – | Accessible name. |
| `showValue` | boolean | `true` | Show the percentage in the centre. |
| `size` | `sm` `md` `lg` `xl` | `md` | Diameter. |
| `thickness` | number | by size | Stroke width. |
| `tone` | same as progress | `brand` | Colour. |
| `indeterminate` | boolean | `false` | Spinning ring. |

Slot: main, custom content in the centre.

### Accessibility

Both have `role="progressbar"` with `aria-valuenow`, `aria-valuemin` and `aria-valuemax`, which are left out when the progress is indeterminate.
