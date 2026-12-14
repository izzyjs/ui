/*
 * `ui:migrate` engine: moves installed templates from one file per part (`menu-item.edge`)
 * to a folder per family (`menu/item.edge`), and renames the tags in your templates
 * (`@ui.menuItem` → `@ui.menu.item`). Files keep their content, so local changes survive.
 */
import { access, mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { dirname, join, relative } from 'node:path'
import { edgeNamespace } from './installer.js'
import { tagFor } from './registry.js'

/** Families that move to a folder: the root becomes `index.edge`, each part gets its own file. */
const FAMILIES: Record<string, Record<string, string>> = {
  /* Free */
  'menu': {
    'menu-item': 'item',
    'menu-check': 'check',
    'menu-radio-group': 'radio-group',
    'menu-radio': 'radio',
    'menu-label': 'label',
    'menu-divider': 'divider',
    'menu-sub': 'sub',
  },
  'dialog': { 'dialog-trigger': 'trigger' },
  'tabs': { 'tab-panel': 'panel' },
  'accordion': { 'accordion-item': 'item' },
  'breadcrumb': { 'breadcrumb-item': 'item' },
  'input-group': { 'input-addon': 'addon' },
  'progress': { 'progress-ring': 'ring' },
  /* Pro */
  'select': { 'select-option': 'option' },
  'toggle-group': { 'toggle-group-item': 'item' },
  'command': { 'command-group': 'group', 'command-item': 'item' },
  'top-nav': { 'top-nav-item': 'item' },
  'side-nav': { 'side-nav-item': 'item', 'side-nav-section': 'section' },
  'table': {
    'table-head': 'head',
    'table-header': 'header',
    'table-body': 'body',
    'table-row': 'row',
    'table-cell': 'cell',
  },
  'carousel': { 'carousel-slide': 'slide' },
  'timeline': { 'timeline-item': 'item' },
}

export interface LayoutMove {
  /** Old file, relative to the components folder: `menu-item.edge`. */
  from: string
  /** New file: `menu/item.edge`. */
  to: string
}

/** Every file that moves, roots included (`menu.edge` → `menu/index.edge`). */
export const LAYOUT_MOVES: LayoutMove[] = Object.entries(FAMILIES).flatMap(([family, parts]) => [
  { from: `${family}.edge`, to: `${family}/index.edge` },
  ...Object.entries(parts).map(([part, file]) => ({
    from: `${part}.edge`,
    to: `${family}/${file}.edge`,
  })),
])

/** Tags that change name: `menuItem` → `menu.item`. Roots keep theirs (`menu` stays `menu`). */
export const TAG_RENAMES: [string, string][] = LAYOUT_MOVES.map(
  ({ from, to }) => [tagFor(from), tagFor(to)] as [string, string]
).filter(([from, to]) => from !== to)

/** First line of the templates that only forward an old tag to its new name. */
export const ALIAS_MARKER = 'izzy-alias'

/**
 * Renames old tags in a template: `@ui.menuItem(` and `@!ui.menuItem(` become
 * `@ui.menu.item(` and `@!ui.menu.item(`. Other text, including longer tag names
 * such as `@ui.menuItems(`, is left alone.
 */
export function renameTags(source: string, namespace: string, renames = TAG_RENAMES) {
  const ns = namespace.replace(/\./g, '\\.')
  let output = source
  for (const [from, to] of renames) {
    output = output.replace(
      new RegExp(`(?<![\\w.@-])@(!?)${ns}\\.${from}(?=\\s*\\()`, 'g'),
      `@$1${namespace}.${to}`
    )
  }
  return output
}

export interface MigrateReport {
  moved: LayoutMove[]
  /** Old forwarding templates removed because the new file is there. */
  removedAliases: string[]
  /** Moves left undone because both files exist and the old one is not an alias. */
  conflicts: LayoutMove[]
  /** Templates whose tags were renamed, relative to the views folder. */
  rewritten: string[]
}

export interface MigrateOptions {
  /** Components folder (absolute), e.g. `resources/views/components/ui`. */
  componentsDir: string
  /** Folder whose `.edge` files get their tags renamed (absolute), e.g. `resources/views`. */
  viewsDir: string
  /** Tag namespace; defaults to the one implied by `componentsDir`. */
  namespace?: string
  /** Report what would change without touching the disk. */
  dryRun?: boolean
}

async function exists(path: string) {
  try {
    await access(path)
    return true
  } catch {
    return false
  }
}

async function edgeFiles(dir: string): Promise<string[]> {
  if (!(await exists(dir))) return []
  const entries = await readdir(dir, { recursive: true, withFileTypes: true })
  return entries
    .filter((entry) => entry.isFile() && entry.name.endsWith('.edge'))
    .map((entry) => join(entry.parentPath, entry.name))
    .sort()
}

export async function migrateLayout(options: MigrateOptions): Promise<MigrateReport> {
  const { componentsDir, viewsDir, dryRun = false } = options
  const namespace = options.namespace ?? edgeNamespace(componentsDir)
  const report: MigrateReport = { moved: [], removedAliases: [], conflicts: [], rewritten: [] }

  /* 1. Move files. Both present: drop the old one if it is only an alias, else leave both. */
  for (const move of LAYOUT_MOVES) {
    const from = join(componentsDir, move.from)
    const to = join(componentsDir, move.to)
    if (!(await exists(from))) continue
    if (await exists(to)) {
      const source = await readFile(from, 'utf-8')
      if (source.includes(ALIAS_MARKER)) {
        report.removedAliases.push(move.from)
        if (!dryRun) await rm(from)
      } else {
        report.conflicts.push(move)
      }
      continue
    }
    report.moved.push(move)
    if (!dryRun) {
      await mkdir(dirname(to), { recursive: true })
      await rename(from, to)
    }
  }

  /* 2. Rename tags everywhere under the views folder (components included), except the
   *    ones whose old file stayed: those calls keep rendering your old template. */
  const kept = new Set(report.conflicts.map((move) => tagFor(move.from)))
  const renames = TAG_RENAMES.filter(([from]) => !kept.has(from))
  const files = new Set(await edgeFiles(viewsDir))
  if (!componentsDir.startsWith(viewsDir))
    for (const file of await edgeFiles(componentsDir)) files.add(file)
  for (const file of files) {
    const source = await readFile(file, 'utf-8')
    if (source.includes(ALIAS_MARKER)) continue
    const output = renameTags(source, namespace, renames)
    if (output === source) continue
    report.rewritten.push(relative(viewsDir, file))
    if (!dryRun) await writeFile(file, output)
  }

  /* In a dry run, files to move are still at their old place: list the new path instead. */
  if (dryRun) {
    const moved = new Map(report.moved.map((move) => [join(componentsDir, move.from), move.to]))
    report.rewritten = report.rewritten.map((file) => {
      const target = moved.get(join(viewsDir, file))
      return target ? relative(viewsDir, join(componentsDir, target)) : file
    })
  }
  return report
}
