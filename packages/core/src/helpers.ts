/*
 * Izzy UI — server-side helpers exposed to Edge templates as `$ui`.
 */
import { createHash, randomBytes } from 'node:crypto'
import { cnMerge, createTV } from 'tailwind-variants'

/**
 * tailwind-merge configuration that knows about the Izzy design tokens, so
 * `rounded-izzy-control` and `rounded-full` (or `shadow-izzy-raised` and
 * `shadow-none`) are recognised as conflicting classes.
 */
export const izzyMergeConfig = {
  extend: {
    theme: {
      radius: ['izzy-control', 'izzy-panel'],
      shadow: ['izzy-raised', 'izzy-overlay'],
    },
  },
}

/**
 * `tv` from tailwind-variants, configured with tailwind-merge and the Izzy tokens.
 */
export const tv = createTV({ twMerge: true, twMergeConfig: izzyMergeConfig })

type ClassInput =
  string | number | null | undefined | false | ClassInput[] | Record<string, unknown>

function flatten(value: ClassInput, out: string[]) {
  if (!value && value !== 0) return
  if (typeof value === 'string' || typeof value === 'number') {
    out.push(String(value))
    return
  }
  if (Array.isArray(value)) {
    for (const item of value) flatten(item, out)
    return
  }
  if (typeof value === 'object') {
    for (const [key, enabled] of Object.entries(value)) {
      if (enabled) out.push(key)
    }
  }
}

/**
 * Merge class values. Accepts strings, arrays and `{ class: condition }` objects,
 * drops falsy values and resolves Tailwind conflicts (last one wins).
 */
export function cx(...inputs: ClassInput[]): string {
  const parts: string[] = []
  for (const value of inputs) flatten(value, parts)
  const joined = parts.join(' ').replace(/\s+/g, ' ').trim()
  if (!joined) return ''
  return String(cnMerge(joined)({ twMergeConfig: izzyMergeConfig }) ?? '')
}

/** Where a component was written: Edge's `$caller` inside a component template. */
export interface IdCaller {
  filename: string
  line: number
  col: number
}

const seen = new WeakMap<object, Map<string, number>>()

/**
 * Generates an id for a component, e.g. `izzy-input-3f9a2c`.
 *
 * Components call it as `$ui.id('izzy-input', $caller, $context)`. The id then
 * comes from where the component is written in your template, so the same
 * component gets the same id on every render. Livewire needs that: it matches
 * elements by id when they have no `wire:key`, and an id that changed made it
 * replace the element on every update (closing popovers, losing what the
 * element had drawn). Components written at the same place in one render,
 * e.g. inside `@each`, are numbered: `izzy-input-3f9a2c`, `-2`, `-3`…
 *
 * Without `$caller` the id is random, unique per call.
 */
export function id(
  prefix: string = 'izzy',
  caller?: IdCaller | null,
  context?: object | null
): string {
  if (!caller?.filename) return `${prefix}-${randomBytes(3).toString('hex')}`
  const site = `${prefix}|${relativeToCwd(caller.filename)}|${caller.line}|${caller.col}`
  const hash = createHash('sha1').update(site).digest('hex').slice(0, 6)
  if (!context || typeof context !== 'object') return `${prefix}-${hash}`
  let counts = seen.get(context)
  if (!counts) seen.set(context, (counts = new Map()))
  const n = (counts.get(site) ?? 0) + 1
  counts.set(site, n)
  return n === 1 ? `${prefix}-${hash}` : `${prefix}-${hash}-${n}`
}

/** Keeps ids the same wherever the app is checked out. */
function relativeToCwd(filename: string): string {
  const cwd = process.cwd().replace(/\\/g, '/') + '/'
  const file = filename.replace(/\\/g, '/')
  return file.startsWith(cwd) ? file.slice(cwd.length) : file
}

/**
 * Parses boolean-ish template values.
 * `true`, `'true'`, `''`, `'1'`, `1` → true. Everything else → false.
 */
export function bool(value: unknown): boolean {
  if (value === true || value === 1) return true
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase()
    return normalized === '' || normalized === 'true' || normalized === '1'
  }
  return false
}

interface FlashBag {
  get(key: string, defaultValue?: unknown): unknown
}

/**
 * Returns the first validation message for a field, using the AdonisJS 7
 * flash-messages format (`inputErrorsBag.<field>` → string or array of
 * strings). The older `errors.<field>` key is read as a fallback.
 */
export function fieldError(ctx: unknown, name?: string | null): string | null {
  if (!ctx || !name) return null
  const holder = ctx as { flashMessages?: FlashBag; session?: { flashMessages?: FlashBag } }
  const bag = holder.flashMessages ?? holder.session?.flashMessages
  if (!bag || typeof bag.get !== 'function') return null
  const key = String(name).replace(/\[(\w*)\]/g, (_, part) => (part ? `.${part}` : ''))
  const value = bag.get(`inputErrorsBag.${key}`) ?? bag.get(`errors.${key}`)
  if (Array.isArray(value)) return value.length ? String(value[0]) : null
  if (value === undefined || value === null || value === '') return null
  return String(value)
}

/**
 * Normalises `options` props (`['a', 'b']` or `[{ value, label, ... }]`).
 */
export function options<T extends Record<string, unknown>>(
  list: unknown
): Array<T & { value: string; label: string; disabled?: boolean }> {
  if (!Array.isArray(list)) return []
  return list.map((item) => {
    if (item !== null && typeof item === 'object') {
      const option = item as Record<string, unknown>
      const value = String(option.value ?? option.label ?? '')
      return { ...option, value, label: String(option.label ?? value) } as any
    }
    return { value: String(item), label: String(item) } as any
  })
}

/**
 * Initials from a full name: first letter of the first and last word.
 */
export function initials(name?: string | null): string {
  if (!name) return ''
  const words = String(name).trim().split(/\s+/).filter(Boolean)
  if (!words.length) return ''
  const first = words[0][0] ?? ''
  const last = words.length > 1 ? (words[words.length - 1][0] ?? '') : ''
  return (first + last).toUpperCase()
}

/**
 * Serialises a value as JSON safe to embed in an HTML attribute or a <script> tag.
 */
export function json(value: unknown): string {
  return JSON.stringify(value ?? null)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
}

/**
 * Checks whether a list of selected values contains the given value.
 */
export function includes(list: unknown, value: unknown): boolean {
  if (list === undefined || list === null) return false
  if (Array.isArray(list)) return list.map(String).includes(String(value))
  return String(list) === String(value)
}

/**
 * Groups normalised options by their `group` key, keeping the first-seen order.
 */
export function groups<T extends { group?: unknown }>(
  list: T[]
): Array<{ name: string; options: T[] }> {
  const result: Array<{ name: string; options: T[] }> = []
  for (const option of list) {
    const name = option.group ? String(option.group) : ''
    let group = result.find((item) => item.name === name)
    if (!group) {
      group = { name, options: [] }
      result.push(group)
    }
    group.options.push(option)
  }
  return result
}

/**
 * Normalises a value prop into a list of strings (`'a,b'`, `['a', 'b']`, `'a'`).
 */
export function values(value: unknown, multiple = true): string[] {
  if (value === undefined || value === null || value === '') return []
  if (Array.isArray(value)) return value.map(String)
  return multiple
    ? String(value)
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)
    : [String(value)]
}

/**
 * Page numbers to display in a pagination control: `null` marks a gap (ellipsis).
 * Always includes the first and last pages and `siblings` pages around the current one.
 */
export function pages(current: number, last: number, siblings = 1): Array<number | null> {
  const total = Math.max(1, Math.floor(last))
  const page = Math.min(Math.max(1, Math.floor(current) || 1), total)
  const slots = 5 + siblings * 2
  if (total <= slots) return Array.from({ length: total }, (_, i) => i + 1)
  const range = (from: number, to: number) =>
    Array.from({ length: to - from + 1 }, (_, i) => from + i)
  if (page <= 3 + siblings) return [...range(1, slots - 2), null, total]
  if (page >= total - 2 - siblings) return [1, null, ...range(total - (slots - 3), total)]
  return [1, null, ...range(page - siblings, page + siblings), null, total]
}

/** Builds the URL of page `n` from a base URL, keeping its other query parameters. */
export function pageUrl(base: string | null | undefined, n: number, name = 'page'): string {
  const url = base ?? ''
  const [path, hash] = url.split('#')
  const [pathname, query = ''] = path.split('?')
  const params = new URLSearchParams(query)
  params.set(name, String(n))
  return `${pathname}?${params.toString()}${hash ? `#${hash}` : ''}`
}

export const izzyHelpers = {
  tv,
  cx,
  id,
  bool,
  fieldError,
  options,
  groups,
  values,
  initials,
  json,
  includes,
  pages,
  pageUrl,
}
export type IzzyHelpers = typeof izzyHelpers
