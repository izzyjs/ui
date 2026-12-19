# @izzyjs/ui

## 0.5.0

### Minor Changes

- [#9](https://github.com/izzyjs/ui/pull/9) [`88c43b8`](https://github.com/izzyjs/ui/commit/88c43b8fed25d905ac49dd102a739769128a83ee) Thanks [@lncitador](https://github.com/lncitador)! - Edge language server plug-in: through its `edgeLsp` field, the Edge language server (edge-volar) types Izzy UI components from the props tables of the bundled docs, so `@ui.button(...)` and `<x-ui.button>` check prop names and values and complete them. Attributes passed to the element (`wire:*`, `aria-*`, `data-*`, HTML attributes) stay accepted.
