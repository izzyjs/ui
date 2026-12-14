/*
 * Izzy UI in the adonisjs-livewire devtools panel: a tab listing the installed components
 * (and whether each template still matches this version), a card on the Overview tab and
 * the ui:add / ui:migrate commands.
 *
 * Nothing here imports adonisjs-livewire: the panel is typed by the methods we call, and
 * `registerDevtools` does nothing when the app has no panel.
 */
import { access, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { registry, registryRoot, type Tier } from './registry.js'
import { edgeNamespace, rewriteNamespace } from './installer.js'
import { migrateLayout, type MigrateReport } from './migrate.js'

/** The part of adonisjs-livewire's `DevtoolsPanel` this module uses. */
export interface DevtoolsPanelLike {
  registerTab(tab: {
    id: string
    title: string
    order?: number
    source?: string
    script?: string | URL
  }): unknown
  /** `options.mcp` (adonisjs-livewire 2.2+) also gives the function to coding agents. */
  rpc(
    name: string,
    handler: (input: any) => unknown,
    options?: { mcp?: { name?: string; description: string; inputSchema?: object } }
  ): unknown
  addOverviewSection(section: {
    id: string
    title: string
    source?: string
    order?: number
    load: () => Promise<{
      items: Array<{ level: 'ok' | 'info' | 'warning' | 'error'; text: string }>
      actions?: Array<{ label: string; tab?: string; command?: string; args?: string[] }>
    }>
  }): unknown
  registerCommand(command: {
    name: string
    title?: string
    description: string
    source?: string
    flags?: string[]
    args?: Array<{ name: string; placeholder?: string; pattern?: RegExp; required?: boolean }>
    writes?: boolean
    variants?: Array<{ label: string; flags: string[]; writes?: boolean }>
  }): unknown
}

export const DEVTOOLS_SOURCE = '@izzyjs/ui'
export const DEVTOOLS_BINDING = 'livewire.devtools.panel'

/** The tab's browser module (plain JS, served by the panel). */
export const devtoolsTabScript = fileURLToPath(new URL('../devtools/tab.js', import.meta.url))

/**
 * `same`: identical to the template this version ships. `changed`: edited (or from another
 * version). `installed`: a Pro template, which can't be compared offline. `missing`: listed by
 * the registry but not on disk.
 */
export type FileState = 'same' | 'changed' | 'installed' | 'missing'

export interface ComponentStatus {
  name: string
  tier: Tier
  description: string
  files: Array<{ path: string; state: FileState }>
}

export interface IzzyStatus {
  version: string
  componentsDir: string
  namespace: string
  components: ComponentStatus[]
  layout: { pending: number; conflicts: number; rewrites: number }
  totals: Record<FileState, number>
}

export interface StatusOptions {
  /** Absolute components folder (the config's `componentsDir`). */
  componentsDir: string
  /** Absolute views folder, whose templates `ui:migrate` rewrites. */
  viewsDir: string
  /** Shown in the panel, e.g. `resources/views/components/ui`. */
  componentsLabel?: string
}

async function exists(path: string) {
  try {
    await access(path)
    return true
  } catch {
    return false
  }
}

const normalized = (text: string) => text.replace(/\r\n/g, '\n').trimEnd()

let cachedVersion: string | undefined
export async function packageVersion() {
  if (!cachedVersion) {
    const file = fileURLToPath(new URL('../package.json', import.meta.url))
    const parsed = JSON.parse(await readFile(file, 'utf-8').catch(() => '{}'))
    /* From build/src the package.json is two levels up. */
    if (!parsed.version) {
      const up = fileURLToPath(new URL('../../package.json', import.meta.url))
      cachedVersion = JSON.parse(await readFile(up, 'utf-8').catch(() => '{}')).version ?? '?'
    } else cachedVersion = parsed.version
  }
  return cachedVersion!
}

/** Compares every installed template with the one this version of the package ships. */
export async function componentStatus(options: StatusOptions): Promise<IzzyStatus> {
  const { componentsDir, viewsDir } = options
  const namespace = edgeNamespace(componentsDir)
  const totals: Record<FileState, number> = { same: 0, changed: 0, installed: 0, missing: 0 }
  const components: ComponentStatus[] = []

  for (const entry of registry) {
    const files: ComponentStatus['files'] = []
    for (const path of entry.files) {
      const target = join(componentsDir, path)
      if (!(await exists(target))) {
        files.push({ path, state: 'missing' })
        continue
      }
      if (entry.tier === 'pro') {
        files.push({ path, state: 'installed' })
        continue
      }
      const [installed, shipped] = await Promise.all([
        readFile(target, 'utf-8'),
        readFile(join(registryRoot, 'ui', path), 'utf-8').catch(() => null),
      ])
      const same =
        shipped !== null &&
        normalized(installed) === normalized(rewriteNamespace(shipped, namespace))
      files.push({ path, state: same ? 'same' : 'changed' })
    }
    if (files.every((file) => file.state === 'missing')) continue
    for (const file of files) totals[file.state]++
    components.push({ name: entry.name, tier: entry.tier, description: entry.description, files })
  }

  let report: MigrateReport = { moved: [], conflicts: [], rewritten: [] }
  try {
    report = await migrateLayout({ componentsDir, viewsDir, dryRun: true })
  } catch {}

  return {
    version: await packageVersion(),
    componentsDir: options.componentsLabel ?? componentsDir,
    namespace,
    components,
    layout: {
      pending: report.moved.length,
      conflicts: report.conflicts.length,
      rewrites: report.rewritten.length,
    },
    totals,
  }
}

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`

/** Overview card: what is installed, what drifted, whether the layout needs `ui:migrate`. */
export async function overviewCard(options: StatusOptions) {
  const status = await componentStatus(options)
  const items: Array<{ level: 'ok' | 'info' | 'warning' | 'error'; text: string }> = []
  const actions: Array<{ label: string; tab?: string; command?: string; args?: string[] }> = []
  const pro = status.components.filter((item) => item.tier === 'pro').length

  items.push({
    level: status.components.length ? 'ok' : 'info',
    text: status.components.length
      ? `${plural(status.components.length, 'component')} in ${status.componentsDir}` +
        (pro ? ` (${pro} Pro)` : '')
      : `No components installed in ${status.componentsDir} yet`,
  })
  if (status.totals.changed)
    items.push({
      level: 'info',
      text: `${plural(status.totals.changed, 'template')} ${status.totals.changed === 1 ? 'differs' : 'differ'} from @izzyjs/ui ${status.version}`,
    })
  else if (status.totals.same)
    items.push({ level: 'ok', text: `Free templates match @izzyjs/ui ${status.version}` })
  if (status.totals.missing)
    items.push({
      level: 'warning',
      text: `${plural(status.totals.missing, 'file')} of installed components are missing`,
    })
  if (status.layout.pending || status.layout.rewrites) {
    items.push({
      level: 'warning',
      text: `${plural(status.layout.pending + status.layout.rewrites, 'file')} still use the 0.2 layout`,
    })
    actions.push({ label: 'Show migration plan', command: 'ui:migrate' })
  }
  if (status.layout.conflicts)
    items.push({
      level: 'warning',
      text: `${plural(status.layout.conflicts, 'family')} exist in both layouts: keep one, delete the other`,
    })
  actions.unshift({ label: 'Open Izzy UI', tab: 'izzy-ui' })
  return { items, actions }
}

/** Registers the Izzy UI tab, Overview card, RPC and commands on a devtools panel. */
export function registerDevtools(panel: DevtoolsPanelLike, options: StatusOptions) {
  panel.registerTab({
    id: 'izzy-ui',
    title: 'Izzy UI',
    order: 100,
    source: DEVTOOLS_SOURCE,
    script: devtoolsTabScript,
  })
  panel.rpc('izzy-ui:status', () => componentStatus(options), {
    mcp: {
      name: 'izzy_ui_components',
      description:
        'Izzy UI components installed in the app, and for each template file whether it matches the version of @izzyjs/ui in node_modules (same), was edited in the app or is older (changed), or is missing. `node ace ui:add <name> --force` brings a component up to date.',
    },
  })
  panel.addOverviewSection({
    id: 'izzy-ui',
    title: 'Izzy UI',
    source: DEVTOOLS_SOURCE,
    order: 100,
    load: () => overviewCard(options),
  })
  panel.registerCommand({
    name: 'ui:add',
    title: 'Add a component',
    description: 'Copies a component (and the ones it uses) into your components folder.',
    source: DEVTOOLS_SOURCE,
    args: [
      {
        name: 'component',
        placeholder: 'button, menu, dialog…',
        pattern: /^[a-z0-9-]+(\/[a-z0-9-]+)?$/i,
        required: true,
      },
    ],
    writes: true,
  })
  panel.registerCommand({
    name: 'ui:migrate',
    title: 'Move to the folder layout',
    description: 'Moves 0.2 templates such as menu-item.edge to menu/item.edge and renames tags.',
    source: DEVTOOLS_SOURCE,
    variants: [
      { label: 'Show plan', flags: ['--dry-run'] },
      { label: 'Apply', flags: [], writes: true },
    ],
  })
}
