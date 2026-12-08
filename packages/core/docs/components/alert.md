---
title: Alert
description: Inline or banner message with a tone, an icon, actions and a dismiss button.
---

```edge preview
@ui.alert({ tone: 'warning', title: 'Your trial ends in 3 days' })
  Add a payment method to keep your projects running.
@end
```

## Tones

Each tone has its own icon. `danger` and `warning` alerts use `role="alert"`, so screen readers announce them; the others use `role="status"`.

```edge preview
<div class="space-y-3">
  @ui.alert({ tone: 'info', title: 'Scheduled maintenance' })
    The dashboard will be read-only on Sunday from 02:00 to 03:00 UTC.
  @end
  @ui.alert({ tone: 'success', title: 'Domain verified' })
    ui.example.com now points to your app.
  @end
  @ui.alert({ tone: 'danger', title: 'Payment failed' })
    We could not charge your card ending in 4242.
  @end
  @ui.alert({ tone: 'brand', title: 'New: preview deployments' })
    Every pull request now gets its own URL.
  @end
</div>
```

## Actions and dismiss

```edge preview
@ui.alert({ tone: 'info', title: 'A new version is available', dismissible: true })
  Version 2.4 adds export to CSV.
  @slot('actions')
    @ui.button({ size: 'sm', tone: 'info' })
      Update now
    @end
    @ui.button({ size: 'sm', appearance: 'plain' })
      Release notes
    @end
  @end
@end
```

## Banner

The `banner` variant spans the full width without rounded corners, for messages at the top of a page.

```edge preview
@ui.alert({ variant: 'banner', tone: 'brand', icon: 'lucide:megaphone' })
  We are moving to a new data centre on May 12. No action is needed.
@end
```

## Without an icon

```edge preview
@ui.alert({ icon: 'none', tone: 'neutral' })
  Changes are saved automatically.
@end
```

## API

### Props

| Prop | Type | Default | Description |
|---|---|---|---|
| `tone` | `info` `success` `warning` `danger` `brand` `neutral` | `info` | Colour, icon and role. |
| `title` | string | – | Bold first line. |
| `icon` | string | per tone | Icon name, or `none` to hide it. |
| `variant` | `inline` `banner` | `inline` | Boxed message or full-width banner. |
| `dismissible` | boolean | `false` | Adds a close button (`<izzy-dismiss>`). |
| `dismissLabel` | string | `Dismiss` | Accessible name of the close button. |

### Slots

| Slot | Description |
|---|---|
| main | The message. |
| `actions` | Buttons shown under the message. |
