---
title: Web Components
description: The izzy-* custom elements behind the interactive components.
---

The interactive templates render plain HTML wrapped in an `izzy-*` custom element. The element adds keyboard support, focus management and ARIA states once the script loads. Before that, the content is already on screen, and native parts such as `<details>`, `<dialog>` and form controls keep working.

All the elements:

- render in the **light DOM**, so Tailwind classes and your CSS apply to everything inside;
- set themselves up in `connectedCallback` and clean up in `disconnectedCallback`, which makes them safe with Livewire morphs and with markup added later;
- reflect the state that must survive a re-render (`open`, `value`) to attributes;
- emit bubbling events, listed in the [Client API](/docs/client-api#events-from-the-elements).

You rarely write these elements by hand: the templates do it. This page is a reference for when you build your own markup around them.

## Overlays

| Element | Pattern | Attributes |
|---|---|---|
| `izzy-menu` | [Menu button](https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/): arrow keys with wrap, Home and End, typeahead, Escape returns focus to the trigger, checkbox and radio items, submenus | `placement` (default `bottom-start`), `open`, `trigger="context"` to open on right-click |
| `izzy-popover` | Non-modal disclosure: focus moves into the panel, Escape and a click outside close it | `placement` (default `bottom-center`), `open` |
| `izzy-tooltip` | [Tooltip](https://www.w3.org/WAI/ARIA/apg/patterns/tooltip/): shows on hover and focus, Escape hides it, linked with `aria-describedby` | `placement` (default `top`), `delay` in ms (default 150) |
| `izzy-dialog` | [Modal dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) on the native `<dialog>`: focus trap, focus returns to the opener, page scroll locked, Escape and backdrop close it | `open`, `persistent`, `variant` (`modal`, `drawer`), `side` (`start`, `end`, `bottom`) for drawers |
| `izzy-toaster` | Live region for notifications: pauses while hovered or focused, swipe to dismiss | `max` (default 5), `duration` in ms (default 5000), `data-initial` (JSON list of toasts to show on load) |

Floating panels are placed in the top layer with the Popover API, so they are never clipped by an `overflow: hidden` parent. They flip and shift to stay inside the viewport.

## Navigation

| Element | Pattern | Attributes |
|---|---|---|
| `izzy-tabs` | [Tabs](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/) with automatic activation and roving tabindex | `value`, `orientation` (`horizontal`, `vertical`), `disabled`, `required`, `name`. Form-associated: it submits its value with the form |
| `izzy-accordion` | Group of `<details>` disclosures with an animated height | `type` (`single` closes the others, `multiple`) |

## Form helpers

| Element | What it does | Attributes |
|---|---|---|
| `izzy-autosize` | Grows a textarea with its content | `max-rows` |
| `izzy-field-tools` | Clear, show/hide password and copy buttons inside an input | `label-hide`, `label-show`, `label-copied` |
| `izzy-copy` | Copies a value to the clipboard and announces "Copied" | `value`, or `target` (CSS selector of an element whose value or text is copied), `label-copied` |
| `izzy-dismiss` | Removes or hides its target, used by dismissible alerts and badges | `remove` |

## Values and forms

Elements that hold a value work like native inputs:

```js
const tabs = document.querySelector('izzy-tabs')
tabs.value              // 'activity'
tabs.value = 'overview' // selects the tab
tabs.addEventListener('change', () => console.log(tabs.value))
```

They are form-associated custom elements (`ElementInternals`): give them a `name` and their value is submitted with the surrounding `<form>`, and they take part in `reset` and `disabled` fieldsets. An empty value is not submitted, like an unchecked checkbox.

## Building on the runtime

The elements share a small runtime, published as `@izzyjs/ui/client/runtime` (3.9 KB min+gzip). It exports the base classes (`IzzyElement`, `IzzyFormElement`), positioning (`openFloating`, `computePosition`), keyboard helpers (`typeahead`, `matchesShortcut`) and event helpers (`emit`, `fireValueEvents`). Its API follows semver: a breaking change means a new major version. [Pro](/docs/pro) elements are built on it.
