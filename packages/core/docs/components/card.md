---
title: Card
description: A surface with an optional title, description and footer.
---

```edge preview
@ui.card({ title: 'Team plan', description: 'Billed yearly. Renews on May 1, 2027.', class: 'max-w-md' })
  <p class="text-3xl font-bold tracking-tight">$480 <span class="text-base font-medium text-izzy-ink-soft">/ year</span></p>
  @slot('footer')
    @ui.button({ size: 'sm', appearance: 'outline' })
      Change plan
    @end
    @ui.button({ size: 'sm', tone: 'brand' })
      Add seats
    @end
  @end
@end
```

## Padding

```edge preview
<div class="grid gap-4 sm:grid-cols-3">
  @each(padding in ['sm', 'md', 'lg'])
    @ui.card({ padding: padding })
      <p class="text-sm font-semibold">padding: {{ padding }}</p>
    @end
  @end
</div>
```

Use `padding: 'none'` when the content brings its own spacing, such as a table or an image.

## Custom header

The `header` slot replaces the title block:

```edge preview
@ui.card({ class: 'max-w-md' })
  @slot('header')
    <div class="flex items-center justify-between">
      @!ui.heading({ level: 3, size: 'md', text: 'Deployments' })
      @ui.badge({ tone: 'success', dot: true })
        Healthy
      @end
    </div>
  @end
  @!ui.text({ tone: 'soft', size: 'sm', text: 'Last deploy 12 minutes ago from main.' })
@end
```

## Semantics

The card renders a `<section>` by default. Use `as: 'article'` for self-contained content, such as a post in a feed, or `as: 'div'` when it is only visual. Set `headingLevel` so the title fits the outline of the page.

## API

### Props

| Prop | Type | Default | Description |
|---|---|---|---|
| `id` | string | – | Id of the card. The title gets `<id>-title`. |
| `title` | string | – | Card title. |
| `description` | string | – | Text under the title. |
| `padding` | `none` `sm` `md` `lg` | `md` | Inner spacing. |
| `as` | `section` `article` `div` | `section` | Root element. |
| `headingLevel` | 1–6 | `3` | Heading level of the title. |

### Slots

| Slot | Description |
|---|---|
| main | Card content. |
| `header` | Replaces the title and description. |
| `footer` | Actions at the bottom, under a border. |
