---
title: Pagination
description: Page navigation from a Lucid paginator, page numbers, or Livewire.
---

```edge preview
@!ui.pagination({ page: 6, lastPage: 20, baseUrl: '/posts' })
```

Links keep the other query parameters of `baseUrl`, so filters and sorting survive a page change.

## From a Lucid paginator

Pass the result of `.paginate()` and the component reads the current page, the last page and the URLs from it:

```ts
// app/controllers/posts_controller.ts
const posts = await Post.query().orderBy('created_at', 'desc').paginate(request.input('page', 1), 20)
posts.baseUrl('/posts')
return view.render('posts/index', { posts })
```

```edge
@!ui.pagination({ paginator: posts, summary: true })
```

## Summary and simple mode

```edge preview
<div class="space-y-6">
  @!ui.pagination({ page: 3, total: 248, perPage: 20, summary: true })
  @!ui.pagination({ page: 3, lastPage: 13, simple: true })
</div>
```

`simple` shows only the previous and next buttons with "Page 3 of 13", for narrow screens.

## Livewire

With `wire`, the pages are buttons that call a component method instead of links. `wire: true` calls `gotoPage(n)`. A string names another method:

```edge
@!ui.pagination({ page: page, lastPage: lastPage, wire: true })
@!ui.pagination({ page: page, lastPage: lastPage, wire: 'loadPage' })
```

## API

### Props

| Prop | Type | Default | Description |
|---|---|---|---|
| `paginator` | Lucid paginator | – | Reads `currentPage`, `lastPage`, `total`, `perPage` and `getUrl(n)`. |
| `page` | number | `1` | Current page, without a paginator. |
| `lastPage` | number | – | Last page. |
| `total`, `perPage` | number | –, `15` | Item count, used when `lastPage` is not given. |
| `baseUrl` | string | `''` | URL used to build page links. |
| `pageName` | string | `page` | Query parameter name. |
| `wire` | `true` or string | – | Livewire mode: `true` calls `gotoPage(n)`, a string calls that method. |
| `simple` | boolean | `false` | Previous and next only. |
| `summary` | boolean | `false` | Shows "Showing 41–60 of 248". |
| `siblings` | number | `1` | Pages shown around the current one. |
| `size` | `sm` `md` | `md` | Size of the buttons. |
| `label` | string | `Pagination` | Accessible name of the `<nav>`. |
| `previousLabel`, `nextLabel` | string | `Previous`, `Next` | Button texts. |

### Accessibility

The current page has `aria-current="page"`. The previous and next controls are disabled on the first and last pages.
