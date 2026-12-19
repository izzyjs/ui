---
'@izzyjs/ui': patch
---

Edge language server plug-in: `input-group` and `input-group.addon` are typed (their `### ... props` headings were read as component names), a heading that names no component no longer produces typings, and `input` no longer declares `class` twice, which made the generated typings fail a strict check.
