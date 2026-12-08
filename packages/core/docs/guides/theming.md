---
title: Theming
description: Design tokens, and how to change colours, radii, shadows and fonts.
---

All styling goes through design tokens declared with Tailwind CSS v4 `@theme` in `@izzyjs/ui/css`. Because they are theme variables, every token is also a Tailwind utility you can use in your own markup: `bg-izzy-surface`, `text-izzy-ink-soft`, `rounded-izzy-panel`, `shadow-izzy-raised`…

## Surfaces and text

| Token | Utility | Used for |
|---|---|---|
| `--color-izzy-canvas` | `bg-izzy-canvas` | Page background, a warm off-white |
| `--color-izzy-surface` | `bg-izzy-surface` | Cards, inputs, popovers |
| `--color-izzy-sunken` | `bg-izzy-sunken` | Soft fills, wells, hover states |
| `--color-izzy-ink` | `text-izzy-ink` | Main text |
| `--color-izzy-ink-soft` | `text-izzy-ink-soft` | Secondary text |
| `--color-izzy-line` | `border-izzy-line` | Borders and dividers |

```edge preview
<div class="grid gap-3 sm:grid-cols-3">
  <div class="rounded-izzy-panel bg-izzy-canvas p-4 ring-1 ring-izzy-line"><p class="text-sm font-semibold">canvas</p></div>
  <div class="rounded-izzy-panel bg-izzy-surface p-4 shadow-izzy-raised"><p class="text-sm font-semibold">surface</p></div>
  <div class="rounded-izzy-panel bg-izzy-sunken p-4"><p class="text-sm font-semibold">sunken</p><p class="text-sm text-izzy-ink-soft">ink-soft text</p></div>
</div>
```

## Tones

There are five tones (`brand`, `danger`, `success`, `warning`, `info`), plus `neutral`, which uses the ink colours. Each tone comes in five variables:

| Variable | Utility example | Meaning |
|---|---|---|
| `--color-izzy-<tone>` | `bg-izzy-brand` | The tone itself, used for accents and focus rings |
| `--color-izzy-<tone>-solid` | `bg-izzy-brand-solid` | Fill of solid buttons and badges, with AA contrast against `-ink` |
| `--color-izzy-<tone>-ink` | `text-izzy-brand-ink` | Text on a solid fill |
| `--color-izzy-<tone>-soft` | `bg-izzy-danger-soft` | A light tint for soft backgrounds |
| `--color-izzy-<tone>-text` | `text-izzy-success-text` | Tone-coloured text on surfaces, with AA contrast |

```edge preview
<div class="flex flex-wrap gap-2">
  @each(tone in ['brand', 'danger', 'success', 'warning', 'info', 'neutral'])
    @ui.badge({ tone: tone, appearance: 'solid' })
      {{ tone }}
    @end
    @ui.badge({ tone: tone })
      {{ tone }}
    @end
  @end
</div>
```

## Shape, depth, type and motion

| Token | Utility | Default |
|---|---|---|
| `--radius-izzy-control` | `rounded-izzy-control` | `0.875rem`, inputs and menus (buttons and badges are pills) |
| `--radius-izzy-panel` | `rounded-izzy-panel` | `1.25rem`, cards, dialogs, popovers |
| `--shadow-izzy-raised` | `shadow-izzy-raised` | Cards and raised controls |
| `--shadow-izzy-overlay` | `shadow-izzy-overlay` | Menus, popovers, dialogs, toasts |
| `--font-izzy` | `font-izzy` | Inter Variable, then the system UI font |
| `--ease-izzy` | `ease-izzy` | Easing of transitions |

Animations (`animate-izzy-pop`, `animate-izzy-shimmer`, `animate-izzy-indeterminate`) stop when the user asks for reduced motion.

## Changing the theme

Override the variables after importing Izzy UI. Tailwind reads the last declaration, so a second `@theme` block wins:

```css
/* resources/css/app.css */
@import "tailwindcss";
@import "@izzyjs/ui/css";
@source "../views";

@theme {
  /* A violet brand instead of ember orange */
  --color-izzy-brand: oklch(0.6 0.2 295);
  --color-izzy-brand-solid: oklch(0.52 0.2 295);
  --color-izzy-brand-text: oklch(0.48 0.19 295);

  /* Tighter corners */
  --radius-izzy-control: 0.5rem;
  --radius-izzy-panel: 0.75rem;

  --font-izzy: "Geist", ui-sans-serif, system-ui, sans-serif;
}

.dark {
  --color-izzy-brand: oklch(0.7 0.17 295);
  --color-izzy-brand-solid: oklch(0.7 0.17 295);
  --color-izzy-brand-text: oklch(0.8 0.12 295);
}
```

The `-soft` tints are mixed from the tone and the surface with `color-mix()`, so they follow your colours without extra work. When you change a `-solid` or `-text` colour, check its contrast: `-solid` against `-ink`, and `-text` against `--color-izzy-surface`, both should reach 4.5:1.

> Izzy UI does not load a font. To use Inter, add it to your app, for example with the `@fontsource-variable/inter` package.
