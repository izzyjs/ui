---
title: CLI
description: The ace commands that install components and manage a Pro license.
---

The provider registers five ace commands. Run `node ace list ui` to see them.

## ui:add

Copies components into `componentsDir`, with their dependencies.

```sh
node ace ui:add button                 # one component
node ace ui:add input dialog tabs      # several
node ace ui:add --all                  # every component you have access to
node ace ui:add input --force          # overwrite files that already exist
```

| Flag | Effect |
|---|---|
| `--force` | Overwrites existing files. Without it, they are skipped and listed as `skipped (exists)`. |
| `--all` | Adds every Free component, and every Pro component when a license key is set. |

- Dependencies are resolved for you: `input` also installs `form-field`.
- A part installs its whole component, in any spelling: `menu-item`, `menuItem`, `menu.item` and `menu/item` all add `menu` with its parts.
- Two files that give the same Edge tag can't live side by side: `menu.edge` and `menu/index.edge` are both `@ui.menu`. If a component would add one while the other is already there, `ui:add` stops before writing anything and names both files, even with `--force`.
- An unknown name exits with code 1 and lists the valid names.
- Free components are read from the installed package, without network access.
- Pro components are downloaded from the registry with your license key, see [Pro](/docs/pro).

## ui:migrate

Moves the components you installed from one file per part to a folder per family, and renames their tags in your templates.

```sh
node ace ui:migrate --dry-run   # list what would change
node ace ui:migrate             # do it
```

| Before | After |
|---|---|
| `menu.edge` → `@ui.menu` | `menu/index.edge` → `@ui.menu` |
| `menu-item.edge` → `@ui.menuItem` | `menu/item.edge` → `@ui.menu.item` |
| `tab-panel.edge` → `@ui.tabPanel` | `tabs/panel.edge` → `@ui.tabs.panel` |
| `input-addon.edge` → `@ui.inputAddon` | `input-group/addon.edge` → `@ui.inputGroup.addon` |

- Files are moved, not replaced: changes you made to a template stay.
- Every `.edge` file under `resources/views` gets the new tag names, components included. Root tags such as `@ui.menu` keep their name.
- When both the old and the new file exist, both stay, the calls keep the old tag, and the command lists the pair so you can pick one.
- Running it again on a migrated app changes nothing.
- Pro components move too. Since 0.3, `ui:add` installs Pro components in the folder layout, so run `ui:migrate` before adding new ones to an older app.

## ui:login

Stores your Izzy UI Pro license key after checking it against the registry.

```sh
node ace ui:login                      # asks for the key (hidden input)
node ace ui:login --key izzy_pro_...   # for scripts
```

The key is saved in `~/.config/izzy-ui/auth.json`, readable only by your user. In CI, set the `IZZY_LICENSE_KEY` environment variable instead.

## ui:whoami

Shows the license in use and where it comes from. The key is never printed in full, only as `izzy_pro_…abcd`.

## ui:logout

Removes the stored key.

## Environment variables

| Variable | Purpose |
|---|---|
| `IZZY_LICENSE_KEY` | License key, takes precedence over the stored one |
| `IZZY_REGISTRY_URL` | Registry URL, takes precedence over `registryUrl` in `config/ui.ts` |
