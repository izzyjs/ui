---
title: Copy button
description: Copies a value to the clipboard and confirms it.
---

```edge preview
<div class="flex flex-wrap items-center gap-3">
  @!ui.copyButton({ value: 'npm i @izzyjs/ui' })
  @!ui.copyButton({ value: 'izzy_pk_9f2c4e', label: 'Copy API key', appearance: 'soft' })
  @!ui.copyButton({ value: 'https://ui.izzyjs.com', iconOnly: true, label: 'Copy link', size: 'sm', appearance: 'plain' })
</div>
```

After a copy, the icon turns into a check for 1.5 seconds and screen readers hear "Copied".

## Copying another element

`target` takes a CSS selector. The button copies that element's value, for inputs, or its text:

```edge preview
<div class="flex max-w-md items-center gap-2">
  <code id="install-command" class="flex-1 rounded-izzy-control bg-izzy-sunken px-3 py-2 font-mono text-sm">node ace ui:add --all</code>
  @!ui.copyButton({ target: '#install-command', iconOnly: true, label: 'Copy command' })
</div>
```

To copy the value of an input, the [input](/docs/components/input) `copyable` prop is simpler.

## API

### Props

| Prop | Type | Default | Description |
|---|---|---|---|
| `value` | string | – | Text to copy. |
| `target` | string | – | CSS selector of an element to copy from, when `value` is not given. |
| `label` | string | `Copy` | Button text, or accessible name with `iconOnly`. |
| `copiedLabel` | string | `Copied` | Text announced after copying. |
| `iconOnly` | boolean | `false` | Show only the icon. |
| `size` | `sm` `md` | `md` | Size. |
| `appearance` | `outline` `soft` `plain` | `outline` | Visual weight. |
