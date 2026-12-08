---
title: Dark mode
description: Turn on the dark palette with a class, follow the system setting and avoid a flash on load.
---

The dark palette turns on with the `dark` class. Put it on `<html>` to switch the whole page:

```edge
<html lang="en" class="dark">
```

The class also works on a part of the page: every token is declared again under `.dark`, so a single card or sidebar can be dark on a light page.

```edge preview
<div class="grid gap-4 sm:grid-cols-2">
  @ui.card({ title: 'Light', description: 'The default palette.' })
    @ui.button({ tone: 'brand', size: 'sm' })
      Action
    @end
  @end
  <div class="dark rounded-izzy-panel bg-izzy-canvas p-3 text-izzy-ink">
    @ui.card({ title: 'Dark', description: 'The same card inside a .dark wrapper.' })
      @ui.button({ tone: 'brand', size: 'sm' })
        Action
      @end
    @end
  </div>
</div>
```

The `dark:` variant of Tailwind follows the same class, because Izzy UI defines it as `@custom-variant dark (&:where(.dark, .dark *))`.

## Follow the system and remember the choice

Set the class before the page is painted, in the `<head>`. Otherwise a dark-mode user sees a white flash on every load:

```edge
<head>
  <script>
    (() => {
      const stored = localStorage.getItem('theme')
      const dark = stored ? stored === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches
      document.documentElement.classList.toggle('dark', dark)
    })()
  </script>
  @vite(['resources/css/app.css', 'resources/js/app.js'])
</head>
```

A toggle then flips the class and stores the choice:

```edge
@ui.button({
  appearance: 'plain',
  iconOnly: true,
  iconStart: 'lucide:moon',
  'aria-label': 'Toggle dark mode',
  onclick: "const dark = document.documentElement.classList.toggle('dark'); localStorage.setItem('theme', dark ? 'dark' : 'light')",
})
@end
```

## Rendering the theme on the server

To avoid any script, store the theme in a cookie and set the class when rendering:

```edge
<html lang="en" class="{{ request.cookie('theme') === 'dark' ? 'dark' : '' }}">
```

Izzy UI also sets `color-scheme`, so native scrollbars, date inputs and autofill follow the theme.
