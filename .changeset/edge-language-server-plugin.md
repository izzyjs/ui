---
'@izzyjs/ui': minor
---

Edge language server plug-in: through its `edgeLsp` field, the Edge language server (edge-volar) types Izzy UI components from the props tables of the bundled docs, so `@ui.button(...)` and `<x-ui.button>` check prop names and values and complete them. Attributes passed to the element (`wire:*`, `aria-*`, `data-*`, HTML attributes) stay accepted.
