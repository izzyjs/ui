---
title: Izzy UI Pro
description: Advanced components that install with the same CLI, with a license key.
---

Izzy UI Pro adds components that take longer to build well: select, combobox, command palette, calendar, date and time pickers, rich-text editor, charts, data tables, file drop, colour picker, slider, one-time code input, carousel, context menu, drawer, and an app shell with sidebar and navigation.

They follow the same rules as the free components: Edge templates you own, `izzy-*` elements for behaviour, the same tokens and the same accessibility bar.

[See the plans](/pricing) · [Browse the Pro components](/docs/components/select)

## Installing Pro components

Log in once with your license key, then add components as usual:

```sh
node ace ui:login                    # asks for your key and checks it
node ace ui:add select date-picker   # Pro components and their dependencies
```

`ui:add` downloads Pro components from the registry. It writes the templates next to the free ones and the JavaScript of their elements under `jsDir` (`resources/js/izzy` by default). It also keeps `resources/js/izzy/pro.js` up to date, with one import per installed Pro element. Import that file once, after the free elements:

```js
// resources/js/app.js
import '@izzyjs/ui/client'
import './izzy/pro.js'
```

Pro elements only import from `@izzyjs/ui/client/runtime`, so your bundler shares one runtime between free and Pro elements.

## In CI and on servers

Set `IZZY_LICENSE_KEY` instead of running `ui:login`:

```sh
IZZY_LICENSE_KEY=izzy_pro_... node ace ui:add --all
```

Most teams commit the installed templates and JavaScript, so production builds do not need the key at all.

## Without a key

`ui:add` names the Pro components you asked for, points to `ui:login` and the pricing page, writes nothing and exits with code 1. `ui:add --all` installs the free components only.

## License

The free components are MIT-licensed. Pro components are covered by the Izzy UI Pro license, whose terms are on the [pricing page](/pricing).
