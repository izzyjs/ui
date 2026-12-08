---
title: Spinner
description: An animated indicator for short waits.
---

```edge preview
<div class="flex items-center gap-4">
  @!ui.spinner({ size: 'sm' })
  @!ui.spinner()
  @!ui.spinner({ size: 'lg', class: 'text-izzy-brand' })
</div>
```

The spinner uses the current text colour, so it follows the surrounding text or a `text-*` class. It has screen-reader text, `Loading` by default.

For waits longer than a second or two, prefer a [progress bar](/docs/components/progress) or [skeletons](/docs/components/skeleton), which say more about what is happening.

## In a button

[Button](/docs/components/button) has its own `loading` prop that shows a spinner.

## API

### Props

| Prop | Type | Default | Description |
|---|---|---|---|
| `size` | `sm` `md` `lg` | `md` | Size. |
| `label` | string | `Loading` | Screen-reader text. |
