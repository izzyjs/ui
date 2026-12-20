# @izzyjs/ui

## 0.5.3

### Patch Changes

- [#15](https://github.com/izzyjs/ui/pull/15) [`641c69d`](https://github.com/izzyjs/ui/commit/641c69d2c575d1b22fe5ec75969fe7d33bf76e01) Thanks [@lncitador](https://github.com/lncitador)! - Emit `@default` JSDoc tags on component prop definitions, component hover documentation (`componentDocs`) with slot summaries and docs links, `@svg` tag documentation, and fast named component interfaces (`_Izzy_* extends IzzyHtmlAttrs, IzzyPassthrough`) replacing `Exclude` mapped types in the Edge LSP plug-in.

## 0.5.2

### Patch Changes

- [#13](https://github.com/izzyjs/ui/pull/13) [`b91870d`](https://github.com/izzyjs/ui/commit/b91870d492e0da34bede34617ea01c328346d263) Thanks [@lncitador](https://github.com/lncitador)! - Edge language server plug-in: `input-group` and `input-group.addon` are typed (their `### ... props` headings were read as component names), a heading that names no component no longer produces typings, and `input` no longer declares `class` twice, which made the generated typings fail a strict check.

## 0.5.1

### Patch Changes

- [#11](https://github.com/izzyjs/ui/pull/11) [`246f764`](https://github.com/izzyjs/ui/commit/246f764fd68095368821357a80fd249ce980b4c7) Thanks [@lncitador](https://github.com/lncitador)! - Edge language server plug-in: declare the `svg()` global / `@svg()` tag registered via `edge-iconify`, and inherit `button` props on components that forward them (`dialog.trigger`, `confirm-dialog`).

## 0.5.0

### Minor Changes

- [#9](https://github.com/izzyjs/ui/pull/9) [`88c43b8`](https://github.com/izzyjs/ui/commit/88c43b8fed25d905ac49dd102a739769128a83ee) Thanks [@lncitador](https://github.com/lncitador)! - Edge language server plug-in: through its `edgeLsp` field, the Edge language server (edge-volar) types Izzy UI components from the props tables of the bundled docs, so `@ui.button(...)` and `<x-ui.button>` check prop names and values and complete them. Attributes passed to the element (`wire:*`, `aria-*`, `data-*`, HTML attributes) stay accepted.
