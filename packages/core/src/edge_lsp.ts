/*
 * Plug-in for the Edge language server (edge-volar), found through the `edgeLsp` field of package.json.
 * It types Izzy UI components from the props tables of the docs that ship with this package, so
 * `@ui.button({ size: 'xl' })` and `<x-ui.button size="xl" />` report `size` and complete its values.
 */
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { loadDocs } from './docs.js'
import { defaultIzzyConfig } from './define_config.js'

/*
 * The part of edge-volar's plug-in contract this plug-in uses (edge-volar/types).
 * shortcut: copied until edge-volar is on npm, then `import type { EdgePlugin } from 'edge-volar/types'`.
 */
interface DocReference {
  name: string
  url: string
}

export interface ComponentDoc {
  title?: string
  source?: string
  description: string
  slots?: { name: string; description: string }[]
  references?: DocReference[]
}

interface EdgePlugin {
  name: string
  api: 2
  activate(context: { root: string }): {
    watch: string[]
    globals: string[]
    tags: Record<
      string,
      {
        block: boolean
        seekable: boolean
        call?: string
        description?: string
        references?: DocReference[]
      }
    >
    componentDocs: Record<string, ComponentDoc>
    emit: () => { path: string; content: string }[]
  }
}

const DOCS_URL = 'https://ui.izzyjs.com'

// Components that forward unknown props to another Izzy component (`@ui.button($props.except(...).all())`).
const FORWARDS: Record<string, string[]> = {
  'dialog.trigger': ['button'],
  'confirm-dialog': ['button'],
}

export interface ComponentContract {
  /** prop name -> TypeScript type */
  props: Record<string, string>
  /** prop name -> default value from the docs (when one is documented) */
  defaults: Record<string, string>
  /** prop name -> description from the docs */
  docs: Record<string, string>
}

// Izzy hands attributes it does not know to the rendered element, so plain HTML attributes are valid props.
// Listed (not an index signature) so a misspelled prop such as `apperance` still errors.
const HTML_ATTRIBUTES = [
  'accesskey',
  'autocapitalize',
  'autocomplete',
  'autofocus',
  'contenteditable',
  'dir',
  'draggable',
  'enterkeyhint',
  'hidden',
  'id',
  'inert',
  'inputmode',
  'is',
  'lang',
  'nonce',
  'popover',
  'role',
  'slot',
  'spellcheck',
  'style',
  'tabindex',
  'title',
  'translate',
  'type',
  'name',
  'value',
  'form',
  'href',
  'target',
  'rel',
  'download',
  'disabled',
  'required',
  'readonly',
  'placeholder',
  'min',
  'max',
  'step',
  'minlength',
  'maxlength',
  'pattern',
  'multiple',
  'accept',
  'src',
  'alt',
  'for',
  'action',
  'method',
  'rows',
  'cols',
  'checked',
  'selected',
  'open',
  // Izzy's own variant marker, passed between its components
  'izzy',
]

/** The Type column of a props table as TypeScript. Edge attributes arrive as strings, hence the string forms. */
export function propType(cell: string): string {
  const text = cell.trim()
  if (text === 'string') return 'string'
  // `$ui.bool()` reads "true" / "false" too
  if (text === 'boolean') return "boolean | 'true' | 'false'"
  if (text === 'number') return 'number | `${number}`'
  // a closed list of values: `sm` `md` `lg`
  const values = text.match(/`([^`]+)`/g)?.map((v) => v.slice(1, -1))
  const closedList = /^(`[^`[\]{}()]+`[\s,]*)+$/.test(text) && !text.includes('…')
  if (values && closedList) return values.map((v) => JSON.stringify(v)).join(' | ')
  return 'any'
}

/**
 * Component names of a `###` heading, as the component tags write them: `menu.check, menu.radio`,
 * `inputGroup.addon props` -> `input-group.addon`. A heading that names no component (`Toast options`) gives none,
 * so its table is skipped rather than typed under a key no view has.
 */
export function componentNames(heading: string): string[] {
  return heading
    .split(',')
    .map((n) =>
      n
        .trim()
        .replace(/\s+props$/i, '')
        .replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)
    )
    .filter((n) => /^[a-z0-9-]+(\.[a-z0-9-]+)*$/.test(n))
}

/**
 * Component contracts from the `| Prop | Type |` tables of the component docs, keyed like the component tags:
 * `button`, `menu.item`. A table belongs to the `###` heading above it (`### menu.check, menu.radio`), or to the
 * page itself when that heading is `### Props`.
 */
export function componentContracts(docsRoot?: string): Record<string, ComponentContract> {
  const contracts: Record<string, ComponentContract> = {}
  for (const page of loadDocs(docsRoot).pages.values()) {
    if (page.kind !== 'component') continue
    let names = [page.slug]
    let inPropsTable = false
    for (const line of page.body.split(/\r?\n/)) {
      const heading = /^###\s+(.+?)\s*$/.exec(line)
      if (heading) {
        const text = heading[1].replace(/`/g, '')
        names = /^props$/i.test(text) ? [page.slug] : componentNames(text)
        inPropsTable = false
        continue
      }
      if (/^\|\s*Prop\s*\|\s*Type\s*\|/i.test(line)) {
        inPropsTable = true
        continue
      }
      if (!line.startsWith('|')) {
        inPropsTable = false
        continue
      }
      if (!inPropsTable || /^\|\s*-/.test(line)) continue
      const [propsCell = '', typeCell = '', defaultCell = '', descriptionCell = ''] = line
        .split('|')
        .slice(1)
      const defaultValue = defaultCell.trim().replace(/^`|`$/g, '')
      const hasDefault = !!defaultValue && !/^[-–—]$/.test(defaultValue)
      for (const prop of propsCell.match(/`([^`]+)`/g) ?? []) {
        const key = prop.slice(1, -1)
        for (const name of names) {
          contracts[name] ??= { props: {}, defaults: {}, docs: {} }
          contracts[name].props[key] = propType(typeCell)
          if (hasDefault) contracts[name].defaults[key] = defaultValue
          contracts[name].docs[key] = descriptionCell.trim()
        }
      }
    }
  }
  for (const [name, bases] of Object.entries(FORWARDS)) {
    const target = contracts[name]
    if (!target) continue
    for (const baseName of bases) {
      const base = contracts[baseName]
      if (!base) continue
      target.props = { ...base.props, ...target.props }
      target.defaults = { ...base.defaults, ...target.defaults }
      target.docs = { ...base.docs, ...target.docs }
    }
  }
  return contracts
}

/** Extracts `| Slot | Description |` rows from a component doc page body. */
function parseSlots(body: string): { name: string; description: string }[] {
  const slots: { name: string; description: string }[] = []
  let inSlotsTable = false
  for (const line of body.split(/\r?\n/)) {
    if (/^\|\s*Slot\s*\|\s*Description\s*\|/i.test(line)) {
      inSlotsTable = true
      continue
    }
    if (!line.startsWith('|')) {
      inSlotsTable = false
      continue
    }
    if (!inSlotsTable || /^\|\s*-/.test(line)) continue
    const [slotCell = '', descCell = ''] = line.split('|').slice(1)
    const name = slotCell.trim().replace(/^`|`$/g, '')
    const description = descCell.trim()
    if (name && description) slots.push({ name, description })
  }
  return slots
}

/** Component hover/completion documentation keyed by view path (`components/ui/button`, `components/ui/menu/item`, ...). */
export function componentDocs(
  dir: string = defaultIzzyConfig.componentsDir,
  docsRoot?: string
): Record<string, ComponentDoc> {
  const prefix = dir.replace(/^\.?\/?resources\/views\/?/, '').replace(/\/?$/, '/')
  const docs: Record<string, ComponentDoc> = {}

  for (const page of loadDocs(docsRoot).pages.values()) {
    if (page.kind !== 'component' || !page.description) continue
    const slots = parseSlots(page.body)
    const references: DocReference[] = [
      { name: 'Izzy UI Docs', url: `${DOCS_URL}/docs/components/${page.slug}` },
    ]
    const pageNames = new Set<string>([page.slug])

    for (const line of page.body.split(/\r?\n/)) {
      const heading = /^###\s+(.+?)\s*$/.exec(line)
      if (!heading) continue
      const text = heading[1].replace(/`/g, '')
      if (/^(props|slots)$/i.test(text)) continue
      for (const name of componentNames(text)) pageNames.add(name)
    }

    for (const name of pageNames) {
      const view = `${prefix}${name.split('.').join('/')}`
      docs[view] = {
        title: name === page.slug ? page.title : `${page.title} (${name})`,
        source: '@izzyjs/ui',
        description: page.description,
        ...(slots.length ? { slots } : {}),
        references,
      }
    }
  }

  return docs
}

/** `componentsDir` from the app's config/ui.ts, else the default (`ui:add` writes the templates there). */
export function componentsDir(root: string): string {
  const config = join(root, 'config/ui.ts')
  const source = existsSync(config) ? readFileSync(config, 'utf8') : ''
  return /componentsDir:\s*['"]([^'"]+)['"]/.exec(source)?.[1] ?? defaultIzzyConfig.componentsDir
}

/** The EdgeComponents typings for the components installed under componentsDir. */
export function componentTypings(
  contracts: Record<string, ComponentContract>,
  dir: string
): string {
  // views are named from the Edge views root: resources/views/components/ui -> components/ui
  const prefix = dir.replace(/^\.?\/?resources\/views\/?/, '').replace(/\/?$/, '/')
  const interfaces: string[] = []
  const entries: string[] = []

  for (const [name, contract] of Object.entries(contracts)) {
    const view = `${prefix}${name.split('.').join('/')}`
    const ifaceName = `_Izzy_${name.replace(/[^a-zA-Z0-9]/g, '_')}`
    const props = Object.entries(contract.props).map(([prop, type]) => {
      const doc = contract.docs[prop]?.replace(/\*\//g, '')
      const def = contract.defaults[prop]?.replace(/\*\//g, '')
      const commentLines = [doc, def ? `@default ${def}` : ''].filter(Boolean)
      const jsdoc =
        commentLines.length === 1
          ? `/** ${commentLines[0]} */\n  `
          : commentLines.length > 1
            ? `/**\n   * ${commentLines.join('\n   * ')}\n   */\n  `
            : ''
      return `  ${jsdoc}${JSON.stringify(prop)}?: ${type} | null`
    })
    // every component takes `class`; a docs table that lists it already declared it above
    const classProp = 'class' in contract.props ? '' : '\n  class?: string | null'
    // Named interface extending static base interfaces lets TS cache each component once (O(1) lookup, no Exclude/mapped types)
    interfaces.push(
      `interface ${ifaceName} extends IzzyHtmlAttrs, IzzyPassthrough {\n${props.join('\n')}${classProp}\n}`
    )
    entries.push(`  ${JSON.stringify(view)}: ${ifaceName}`)
  }

  const htmlAttrs = HTML_ATTRIBUTES.map((a) => `  ${JSON.stringify(a)}?: any`).join('\n')
  const passthrough = [
    'interface IzzyPassthrough {',
    '  [key: `wire:${string}`]: any',
    '  [key: `aria-${string}`]: any',
    '  [key: `data-${string}`]: any',
    '  [key: `x-${string}`]: any',
    '  [key: `on${string}`]: any',
    '  [key: `@${string}`]: any',
    '}',
  ].join('\n')

  return [
    '// generated by @izzyjs/ui from the props tables of its docs',
    'declare function svg(name: string, props?: Record<string, any>): string',
    passthrough,
    `interface IzzyHtmlAttrs {\n${htmlAttrs}\n}`,
    ...interfaces,
    `interface EdgeComponents {\n${entries.join('\n')}\n}`,
    '',
  ].join('\n')
}

const plugin: EdgePlugin = {
  name: 'izzy-ui',
  api: 2,
  activate({ root }) {
    const contracts = componentContracts()
    const dir = componentsDir(root)
    return {
      watch: ['config/ui.ts'],
      globals: ['svg'],
      tags: {
        svg: {
          block: false,
          seekable: true,
          call: 'svg',
          description: 'Render an SVG icon from Iconify (e.g. `lucide:plus`).',
          references: [{ name: 'Izzy UI Icons', url: `${DOCS_URL}/docs/icons` }],
        },
      },
      componentDocs: componentDocs(dir),
      emit: () => [
        { path: 'izzy_ui.d.ts', content: componentTypings(contracts, componentsDir(root)) },
      ],
    }
  },
}

export default plugin
