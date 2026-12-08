---
title: Introduction
description: Server-rendered UI components for AdonisJS, with Web Components for behaviour.
---

Izzy UI is a set of UI components for **AdonisJS 6** apps that render HTML on the server with **Edge.js**. It works with plain forms, with **Livewire** and with **Alpine.js**, and needs no front-end framework.

```edge preview
<div class="flex flex-wrap items-center gap-3">
  @ui.button({ tone: 'brand', iconStart: 'lucide:plus' })
    New project
  @end
  @ui.badge({ tone: 'success', dot: true })
    Deployed
  @end
  @!ui.input({ name: 'search', placeholder: 'Search projects…', iconStart: 'lucide:search', 'aria-label': 'Search projects', class: 'w-64' })
</div>
```

## How it fits together

Izzy UI is made of three parts that you can adopt one at a time.

| Part | What it is |
|---|---|
| **Edge templates** | 36 components (49 templates) that `node ace ui:add` copies into `resources/views/components/ui`. From then on the code is yours: read it, change it, delete what you do not need. |
| **Web Components** | 11 `izzy-*` custom elements that add behaviour to that markup: menus, popovers, tooltips, dialogs, toasts, tabs, accordions and input tools. 9.3 KB min+gzip for all of them, no dependencies. |
| **One CSS file** | Tailwind CSS v4 design tokens (`bg-izzy-surface`, `text-izzy-ink`, `rounded-izzy-control`…) for light and dark mode. |

## Why server-rendered components

- **Fast first paint.** Pages arrive as finished HTML. Behaviour loads in one small script and upgrades the markup that is already on screen.
- **Works with what AdonisJS already does.** Validation errors come from the VineJS flash messages, pagination takes a Lucid paginator, forms submit natively.
- **Livewire-friendly.** Value-holding elements expose `.value` and fire `input` and `change`, so `wire:model` and `x-model` work on them directly. Elements survive Livewire morphs.
- **You own the markup.** Templates are copied into your app instead of hidden in a package, like a recipe you can adjust.

## Accessible by default

Interactive elements follow the [WAI-ARIA Authoring Practices](https://www.w3.org/WAI/ARIA/apg/) patterns: keyboard navigation, focus management, roles and states. The default themes meet WCAG AA contrast in light and dark mode, and animations stop when the user asks for reduced motion. See [Accessibility](/docs/accessibility).

## Free and Pro

Every component documented under Foundations, Forms, Overlays, Navigation and Data display is **free and MIT-licensed**. [Izzy UI Pro](/docs/pro) adds advanced components (select, combobox, command palette, date pickers, charts, data tables, app shell…) that install with the same command.

## Next steps

- [Install Izzy UI](/docs/installation) in an AdonisJS app.
- Learn the [conventions shared by every component](/docs/usage).
- Browse the components, starting with [Button](/docs/components/button).
