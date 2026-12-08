---
title: Avatar
description: A user picture, or initials when there is none, with an optional status.
---

```edge preview
<div class="flex items-center gap-3">
  @!ui.avatar({ name: 'Ana Souza' })
  @!ui.avatar({ name: 'Bruno Lima', shape: 'circle' })
  @!ui.avatar({ name: 'Chen Wei', status: 'online' })
</div>
```

The avatar shows the initials of the first and last words of `name`, on a colour picked from the name, so the same person always gets the same colour. With `src`, the picture covers the initials, and if it fails to load the initials stay:

```edge
@!ui.avatar({ name: user.fullName, src: user.avatarUrl })
```

The avatar has `role="img"` and the name, with the status, as its accessible name.

## Sizes and shapes

```edge preview
<div class="flex flex-wrap items-end gap-3">
  @each(size in ['xs', 'sm', 'md', 'lg', 'xl'])
    @!ui.avatar({ name: 'Dara Okafor', size: size })
  @end
  @!ui.avatar({ name: 'Dara Okafor', size: 'xl', shape: 'circle' })
</div>
```

## Status

```edge preview
<div class="flex items-center gap-3">
  @!ui.avatar({ name: 'Eva Novak', status: 'online' })
  @!ui.avatar({ name: 'Felipe Rocha', status: 'away' })
  @!ui.avatar({ name: 'Grace Hopper', status: 'busy' })
  @!ui.avatar({ name: 'Hugo Martin', status: 'offline', statusLabel: 'Offline since Monday' })
</div>
```

Screen readers hear the status with the name, such as "Eva Novak (Online)". `statusLabel` replaces the status text.

## API

### Props

| Prop | Type | Default | Description |
|---|---|---|---|
| `name` | string | – | Person's name: initials, colour and accessible name. |
| `src` | string | – | Image URL. |
| `size` | `xs` `sm` `md` `lg` `xl` | `md` | Size. |
| `shape` | `squircle` `circle` | `squircle` | Shape. |
| `status` | `online` `away` `busy` `offline` | – | Status dot. |
| `statusLabel` | string | `Online`, `Away`… | Text of the status in the accessible name. |
