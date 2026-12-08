---
title: Divider
description: Horizontal or vertical separator, with an optional label.
---

```edge preview
<div class="max-w-sm space-y-4">
  @!ui.text({ text: 'Sign in with your email' })
  @!ui.divider({ label: 'or' })
  @ui.button({ appearance: 'outline', iconStart: 'lucide:github', block: true })
    Continue with GitHub
  @end
</div>
```

## Vertical

```edge preview
<div class="flex h-6 items-center gap-3 text-sm">
  <span>Docs</span>
  @!ui.divider({ orientation: 'vertical' })
  <span>Pricing</span>
  @!ui.divider({ orientation: 'vertical' })
  <span>Blog</span>
</div>
```

## API

### Props

| Prop | Type | Default | Description |
|---|---|---|---|
| `orientation` | `horizontal` `vertical` | `horizontal` | Direction. |
| `label` | string | – | Text in the middle of a horizontal divider. |

### Accessibility

The divider has `role="separator"` and the matching `aria-orientation`.
