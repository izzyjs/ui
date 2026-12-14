---
title: Usage
description: Conventions shared by every component: tags, props, slots, classes and form errors.
---

## Calling a component

Components are Edge components. With the default folder (`resources/views/components/ui`) they are called with the `ui` namespace:

```edge
{{-- With content: open the tag and close it with @end --}}
@ui.button({ tone: 'brand' })
  Save changes
@end

{{-- Without content: the self-closing form starts with @! --}}
@!ui.input({ label: 'Email', name: 'email', type: 'email' })
```

Files with a hyphen are called in camelCase: `confirm-dialog.edge` is `@ui.confirmDialog(...)`.

Components made of parts live in a folder. The root is `index.edge` and keeps the folder's name, each part adds a dot:

```edge
{{-- menu/index.edge, menu/item.edge, menu/radio-group.edge --}}
@ui.menu({ trigger: 'Options' })
  @ui.menu.item({ value: 'edit' })
    Edit
  @end
  @ui.menu.radioGroup({ label: 'Sort' })
    …
  @end
@end
```

The families are `menu`, `dialog`, `tabs`, `accordion`, `breadcrumb`, `inputGroup` and `progress`. Apps installed before 0.3 can switch with `node ace ui:migrate`, see [CLI](/docs/cli).

> If you install the components in another folder, the namespace follows it. See [Customizing](/docs/customizing#the-namespace).

## Props

Props are a plain object. A few names mean the same thing everywhere:

| Prop | Values |
|---|---|
| `size` | `sm`, `md` (default), `lg` |
| `tone` | `neutral`, `brand`, `danger`, `success`, `warning`, `info` |
| `appearance` | `solid`, `soft`, `outline`, `plain` (the set varies per component) |
| icons | Iconify names, such as `lucide:plus`. See [Icons](/docs/icons). |

Boolean props accept `true`, `'true'`, `''` and `'1'`. So `required: true` and an attribute-style `required: ''` behave the same.

```edge preview
<div class="flex flex-wrap items-center gap-3">
  @ui.button({ size: 'sm', tone: 'success', appearance: 'soft' })
    Small
  @end
  @ui.button({ tone: 'brand', iconEnd: 'lucide:arrow-right' })
    Medium
  @end
  @ui.button({ size: 'lg', appearance: 'outline' })
    Large
  @end
</div>
```

## Attributes pass through

Props that a component does not know become HTML attributes. They go to the element that matters: the root element, or the native control for form components. That is how `id`, `name`, `aria-*`, `data-*`, `wire:*` and `x-*` reach the right place:

```edge
@!ui.input({ name: 'q', placeholder: 'Search', 'wire:model.live.debounce.300ms': 'q', autocomplete: 'off' })
```

## Classes merge

`class` is merged with [tailwind-merge](https://github.com/dcastil/tailwind-merge), so when your class conflicts with a default one, yours wins:

```edge preview
@ui.button({ tone: 'brand', class: 'rounded-md px-8' })
  Square-ish and wide
@end
```

## Slots

Besides the main content, some components have named slots, such as `footer` on a dialog or `actions` on an alert:

```edge preview
@ui.card({ title: 'Billing', description: 'Your plan renews on May 1.', class: 'max-w-sm' })
  @!ui.progress({ label: 'Seats used', value: 7, max: 10, showValue: true })
  @slot('footer')
    @ui.button({ size: 'sm', appearance: 'outline' })
      Manage seats
    @end
  @end
@end
```

## Form errors

Form controls take `label`, `hint` and `error`. They wire `for`, `id`, `aria-describedby` and `aria-invalid` for you.

When `error` is not passed, the control reads the first VineJS error for its `name` from the flash messages (`inputErrorsBag.<name>`). A form that fails validation and redirects back shows its errors without any extra code:

```edge
<form method="POST" action="{{ urlFor('profile.update') }}">
  {{ csrfField() }}
  @!ui.input({ label: 'Display name', name: 'name', value: old('name') })
  @!ui.input({ label: 'Email', name: 'email', type: 'email', value: old('email') })
  @ui.button({ type: 'submit', tone: 'brand' })
    Save
  @end
</form>
```

```edge preview
@!ui.input({ label: 'Email', name: 'email', value: 'ana@', error: 'Enter a valid email address', class: 'max-w-sm' })
```

## Styling hooks

Every root element has `data-izzy="<component>"`, and inner parts have `data-izzy-part="<part>"`. Use them for tests or for CSS that targets a component from outside:

```css
[data-izzy="card"] [data-izzy-part="footer"] { justify-content: flex-end; }
```
