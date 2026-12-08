---
title: Empty state
description: Fills the space of a list or page that has nothing to show yet.
---

```edge preview
@ui.emptyState({ icon: 'lucide:folder-open', title: 'No projects yet', description: 'Projects group your deployments, domains and team members.', bordered: true })
  @slot('actions')
    @ui.button({ tone: 'brand', iconStart: 'lucide:plus' })
      Create a project
    @end
    @ui.button({ appearance: 'plain' })
      Import from GitHub
    @end
  @end
@end
```

A good empty state says why the space is empty and what to do next. For a search with no results, tell the user how to widen it.

## Small

```edge preview
@ui.emptyState({ size: 'sm', icon: 'lucide:search-x', title: 'No results for "invoice 2019"', description: 'Try another word or remove a filter.' })
  @slot('actions')
    @ui.button({ size: 'sm', appearance: 'outline' })
      Clear filters
    @end
  @end
@end
```

## API

### Props

| Prop | Type | Default | Description |
|---|---|---|---|
| `icon` | string | – | Icon above the title. |
| `title` | string | – | Main message. |
| `description` | string | – | Explanation or next step. |
| `size` | `sm` `md` | `md` | Spacing and icon size. |
| `bordered` | boolean | `false` | Dashed border around the area. |

### Slots

| Slot | Description |
|---|---|
| main | Extra content under the description. |
| `actions` | Buttons. |
