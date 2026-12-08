---
title: Skeleton
description: Placeholders that hold the shape of content while it loads.
---

```edge preview
<div class="flex max-w-md items-start gap-4">
  @!ui.skeleton({ shape: 'circle', width: 'size-12', label: 'Loading profile' })
  <div class="flex-1">
    @!ui.skeleton({ lines: 3 })
  </div>
</div>
```

The shimmer stops when the user asks for reduced motion. Each skeleton is a polite live region with screen-reader text, `Loading…` by default.

## Shapes

```edge preview
<div class="grid max-w-lg gap-4 sm:grid-cols-[auto_1fr]">
  @!ui.skeleton({ shape: 'circle', width: 'size-16' })
  @!ui.skeleton({ shape: 'block', height: 'h-24' })
</div>
```

## With Livewire

Show skeletons while a lazy component loads:

```edge
<div wire:loading.delay>
  @!ui.skeleton({ lines: 4, label: 'Loading comments' })
</div>
```

## API

### Props

| Prop | Type | Default | Description |
|---|---|---|---|
| `shape` | `line` `block` `circle` | `line` | Shape. |
| `lines` | number | `1` | Number of text lines (`line` shape). The last is shorter. |
| `width` | string | `w-full`, `size-10` for circles | Tailwind width class. |
| `height` | string | `h-32` | Tailwind height class (`block` shape). |
| `label` | string | `Loading…` | Screen-reader text. |
