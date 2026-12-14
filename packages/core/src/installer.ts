/*
 * `ui:add` engine: resolves components across tiers, copies Free templates from
 * this package, fetches Pro items from the registry and keeps `<jsDir>/pro.js` up to date.
 * Nothing is written until every requested item (and its dependencies) has been resolved.
 */
import { access, mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, isAbsolute, join, normalize, sep } from 'node:path'
import { PRICING_URL } from './auth.js'
import { findComponent, freeRegistry, proRegistry, registry, registryRoot } from './registry.js'
import type { RegistryEntry, Tier } from './registry.js'
import { RegistryClient, RegistryError } from './registry_client.js'
import type { FetchLike, ProItemPayload } from './registry_client.js'

export interface InstallResult {
  /** Path relative to its target directory. */
  file: string
  destination: string
  target: 'views' | 'js'
  tier: Tier
  component: string
  status: 'created' | 'overwritten' | 'skipped'
}

export interface InstallReport {
  results: InstallResult[]
  /** Components installed, dependencies first. */
  components: { name: string; tier: Tier }[]
  /** State of `<jsDir>/pro.js` (only when Pro items were part of the run). */
  proEntry?: { path: string; status: 'created' | 'updated' | 'unchanged'; elements: string[] }
  /** Pro items left out of `--all` because no license key is configured. */
  skippedPro: string[]
}

export interface InstallOptions {
  names: string[]
  /** Where templates go (absolute). `targetDir` is accepted as an alias. */
  viewsDir?: string
  targetDir?: string
  /** Where Pro JavaScript goes (absolute). Required when Pro items are installed. */
  jsDir?: string
  all?: boolean
  force?: boolean
  /** Folder holding the bundled Free templates. */
  sourceDir?: string
  registryUrl?: string
  key?: string
  fetch?: FetchLike
  /**
   * Edge tag namespace the templates are installed under. Defaults to the one implied by
   * `viewsDir` (e.g. `resources/views/components/ui` → `ui`, `components/admin/kit` → `admin.kit`).
   */
  namespace?: string
}

/** Namespace the bundled and registry templates are written with. */
export const SOURCE_NAMESPACE = 'ui'

function camel(segment: string) {
  return segment.replace(/[-_]+([a-zA-Z0-9])/g, (_, char: string) => char.toUpperCase())
}

/**
 * Edge exposes `components/<a>/<b>/name.edge` as `@a.b.name`. Returns the `a.b` part for a
 * components directory, falling back to the folder name when it is outside `views/components`.
 */
export function edgeNamespace(viewsDir: string) {
  const parts = normalize(viewsDir)
    .split(/[\\/]+/)
    .filter(Boolean)
  const index = parts.lastIndexOf('components')
  const segments = index >= 0 && index < parts.length - 1 ? parts.slice(index + 1) : parts.slice(-1)
  return segments.map(camel).join('.')
}

/** Rewrites `@ui.x(` / `@!ui.x(` references between templates to `namespace`. */
export function rewriteNamespace(source: string, namespace: string) {
  if (!namespace || namespace === SOURCE_NAMESPACE) return source
  return source.replace(
    new RegExp(`(?<![\\w.@-])@(!?)${SOURCE_NAMESPACE.replace('.', '\\.')}\\.(?=[a-zA-Z])`, 'g'),
    `@$1${namespace}.`
  )
}

/**
 * Thrown when a template would give an Edge tag that another file already gives:
 * `menu.edge` and `menu/index.edge` both render as `@ui.menu`, and Edge would keep
 * one of them without saying which.
 */
export class LayoutConflictError extends Error {
  code = 'E_IZZY_LAYOUT_CONFLICT'
  constructor(public conflicts: { file: string; existing: string }[]) {
    super(
      `These templates would clash with files already in your components folder:\n` +
        conflicts
          .map((item) => `  ${item.file} and ${item.existing} give the same tag`)
          .join('\n') +
        `\nNothing was written. If these files come from an older Izzy UI, run "node ace ui:migrate" to move them; otherwise move or remove the existing file.`
    )
  }
}

/** The other file that gives the same Edge tag: `menu/index.edge` ↔ `menu.edge`. */
export function sameTagFile(file: string) {
  return file.endsWith('/index.edge')
    ? file.slice(0, -'/index.edge'.length) + '.edge'
    : file.replace(/\.edge$/, '/index.edge')
}

/** Thrown when Pro items are requested without a license key. */
export class LicenseRequiredError extends Error {
  code = 'E_IZZY_LICENSE_REQUIRED'
  constructor(public items: string[]) {
    super(
      `${items.join(', ')} ${items.length > 1 ? 'are' : 'is'} part of Izzy UI Pro and need${
        items.length > 1 ? '' : 's'
      } a license key.\n` +
        `Run "node ace ui:login" to add your key (or set IZZY_LICENSE_KEY), or get a license at ${PRICING_URL}`
    )
  }
}

async function exists(path: string) {
  try {
    await access(path)
    return true
  } catch {
    return false
  }
}

function unknownError(names: string[]) {
  const error = new Error(
    `Unknown component${names.length > 1 ? 's' : ''}: ${names.join(', ')}. Valid names: ${registry
      .map((item) => item.name)
      .join(', ')}`
  )
  ;(error as any).code = 'E_UNKNOWN_IZZY_COMPONENT'
  return error
}

/** Joins a registry-provided relative path, refusing anything that escapes `base`. */
function safeJoin(base: string, relative: string, item: string) {
  const cleaned = normalize(relative)
  if (
    !relative ||
    isAbsolute(relative) ||
    cleaned.split(/[\\/]/).includes('..') ||
    cleaned.startsWith(sep)
  ) {
    throw new RegistryError(
      `Refusing unsafe path "${relative}" in Pro component "${item}"`,
      'E_IZZY_INVALID_RESPONSE'
    )
  }
  return join(base, cleaned)
}

type PlanItem =
  { tier: 'free'; entry: RegistryEntry } | { tier: 'pro'; name: string; payload: ProItemPayload }

export async function installComponents(options: InstallOptions): Promise<InstallReport> {
  const viewsDir = options.viewsDir ?? options.targetDir
  if (!viewsDir) throw new Error('installComponents: viewsDir is required')
  const sourceDir = options.sourceDir ?? join(registryRoot, 'ui')
  const namespace = options.namespace ?? edgeNamespace(viewsDir)
  const skippedPro: string[] = []

  let requested: string[]
  if (options.all) {
    requested = freeRegistry.map((item) => item.name)
    if (options.key) requested.push(...proRegistry.map((item) => item.name))
    else skippedPro.push(...proRegistry.map((item) => item.name))
  } else {
    const unknown = options.names.filter((name) => !findComponent(name))
    if (unknown.length) throw unknownError(unknown)
    requested = options.names.map((name) => findComponent(name)!.name)
  }

  const needsPro = [...new Set(requested.filter((name) => findComponent(name)?.tier === 'pro'))]
  if (needsPro.length && !options.key) throw new LicenseRequiredError(needsPro)

  const client = new RegistryClient(options.registryUrl ?? 'https://ui.izzyjs.com', {
    key: options.key,
    fetch: options.fetch,
  })

  /* 1. Resolve everything (dependencies first) before touching the disk. */
  const plan = new Map<string, PlanItem>()
  const visiting = new Set<string>()
  const visit = async (name: string, parent?: string): Promise<void> => {
    const local = findComponent(name)
    const key = local?.name ?? name
    if (plan.has(key)) return
    if (visiting.has(key)) throw new Error(`Circular dependency detected at "${key}"`)
    visiting.add(key)
    if (local?.tier === 'free') {
      for (const dep of local.deps) await visit(dep, local.name)
      plan.set(key, { tier: 'free', entry: local })
    } else {
      if (!local && !parent) throw unknownError([name])
      if (!options.key) throw new LicenseRequiredError([key])
      const payload = await client.proItem(key)
      for (const dep of payload.deps) await visit(dep, key)
      plan.set(key, { tier: 'pro', name: key, payload })
    }
    visiting.delete(key)
  }
  for (const name of requested) await visit(name)

  if (plan.size && [...plan.values()].some((item) => item.tier === 'pro') && !options.jsDir) {
    throw new Error('installComponents: jsDir is required to install Pro components')
  }

  /* 2. Refuse templates whose tag another file already gives, before writing anything. */
  const viewsFiles = [...plan.values()].flatMap((item) =>
    item.tier === 'free'
      ? item.entry.files.map((file) => ({ file, component: item.entry.name }))
      : item.payload.files
          .filter((file) => file.target === 'views')
          .map((file) => ({ file: file.path, component: item.name }))
  )
  const planned = new Set(viewsFiles.map((item) => item.file))
  const conflicts: { file: string; existing: string }[] = []
  for (const { file, component } of viewsFiles) {
    const other = sameTagFile(file)
    if (!planned.has(other) && (await exists(safeJoin(viewsDir, other, component))))
      conflicts.push({ file, existing: other })
  }
  if (conflicts.length) throw new LayoutConflictError(conflicts)

  /* 3. Write files. */
  const results: InstallResult[] = []
  const write = async (
    item: {
      component: string
      tier: Tier
      target: 'views' | 'js'
      file: string
      destination: string
    },
    produce: (destination: string) => Promise<void>
  ) => {
    const present = await exists(item.destination)
    if (present && !options.force) {
      results.push({ ...item, status: 'skipped' })
      return
    }
    await mkdir(dirname(item.destination), { recursive: true })
    await produce(item.destination)
    results.push({ ...item, status: present ? 'overwritten' : 'created' })
  }

  for (const item of plan.values()) {
    if (item.tier === 'free') {
      for (const file of item.entry.files) {
        await write(
          {
            component: item.entry.name,
            tier: 'free',
            target: 'views',
            file,
            destination: join(viewsDir, file),
          },
          async (destination) =>
            writeFile(
              destination,
              rewriteNamespace(await readFile(join(sourceDir, file), 'utf-8'), namespace)
            )
        )
      }
      continue
    }
    for (const file of item.payload.files) {
      const base = file.target === 'js' ? options.jsDir! : viewsDir
      if (file.target !== 'js' && file.target !== 'views') {
        throw new RegistryError(
          `Unknown file target "${file.target}" in "${item.name}"`,
          'E_IZZY_INVALID_RESPONSE'
        )
      }
      await write(
        {
          component: item.name,
          tier: 'pro',
          target: file.target,
          file: file.path,
          destination: safeJoin(base, file.path, item.name),
        },
        (destination) =>
          writeFile(
            destination,
            file.target === 'views' ? rewriteNamespace(file.content, namespace) : file.content
          )
      )
    }
  }

  const components = [...plan.values()].map((item) =>
    item.tier === 'free'
      ? { name: item.entry.name, tier: 'free' as const }
      : { name: item.name, tier: 'pro' as const }
  )
  const report: InstallReport = { results, components, skippedPro }
  if (components.some((item) => item.tier === 'pro'))
    report.proEntry = await syncProEntry(options.jsDir!)
  return report
}

export const PRO_ENTRY_HEADER = [
  '// Generated by `node ace ui:add`: one import per installed Izzy UI Pro element.',
  "// Import it once from your JS entry, after '@izzyjs/ui/client'.",
]

/**
 * Rewrites `<jsDir>/pro.js` so it imports every `<jsDir>/elements/*.js` file.
 */
export async function syncProEntry(jsDir: string): Promise<NonNullable<InstallReport['proEntry']>> {
  const path = join(jsDir, 'pro.js')
  let elements: string[] = []
  try {
    const files = await readdir(join(jsDir, 'elements'))
    elements = files
      .filter((file) => file.endsWith('.js'))
      .map((file) => file.slice(0, -3))
      .sort()
  } catch {}
  const content =
    [...PRO_ENTRY_HEADER, ...elements.map((name) => `import './elements/${name}.js'`)].join('\n') +
    '\n'
  let previous: string | null = null
  try {
    previous = await readFile(path, 'utf-8')
  } catch {}
  if (previous === content) return { path, status: 'unchanged', elements }
  await mkdir(jsDir, { recursive: true })
  await writeFile(path, content)
  return { path, status: previous === null ? 'created' : 'updated', elements }
}
