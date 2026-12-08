/*
 * Izzy UI component registry. Each entry lists the Edge templates it ships
 * (relative to `registry/izzy/`), the entries it depends on and the custom
 * elements it needs at runtime.
 */
import { fileURLToPath } from 'node:url'

export type Tier = 'free' | 'pro'

export interface RegistryEntry {
  name: string
  description: string
  /** `free` entries ship inside this package; `pro` entries are fetched from the Izzy UI registry. */
  tier: Tier
  /** Edge templates (relative to `registry/izzy/` for Free entries, to `componentsDir` once installed). */
  files: string[]
  deps: string[]
  elements: string[]
}

/** Absolute path of the bundled `registry/` folder (source or build). */
export const registryRoot = fileURLToPath(new URL('../registry/', import.meta.url))

type EntryOptions = { files?: string[]; deps?: string[]; elements?: string[] }

const make = (
  tier: Tier,
  name: string,
  description: string,
  options: EntryOptions = {}
): RegistryEntry => ({
  name,
  description,
  tier,
  files: [`${name}.edge`, ...(options.files ?? []).map((file) => `${file}.edge`)],
  deps: options.deps ?? [],
  elements: options.elements ?? [],
})
const free = (name: string, description: string, options?: EntryOptions) =>
  make('free', name, description, options)
const pro = (name: string, description: string, options?: EntryOptions) =>
  make('pro', name, description, options)

export const registry: RegistryEntry[] = [
  /* Free — foundations & forms */
  free('button', 'Pill button or link with tones, appearances, icons and loading state'),
  free('button-row', 'Joins buttons into a single group'),
  free('badge', 'Small pill label with tone, icon, status dot and remove button', {
    elements: ['izzy-dismiss'],
  }),
  free('alert', 'Inline or banner message with tone, icon, actions and dismiss', {
    elements: ['izzy-dismiss'],
  }),
  free('card', 'Surface with optional header, description and footer'),
  free('heading', 'Semantic heading with independent visual size'),
  free('text', 'Paragraph / inline text with size, tone and weight'),
  free('link', 'Inline link, optionally external'),
  free('kbd', 'Keyboard key chip'),
  free('divider', 'Horizontal or vertical separator with optional label'),
  free('form-field', 'Label, hint and error wrapper for any control'),
  free('fieldset', 'Groups related fields with a legend and description'),
  free('input', 'Text input with icons, add-ons, clear, reveal and copy tools', {
    deps: ['form-field'],
    elements: ['izzy-field-tools'],
  }),
  free('input-group', 'Joins an input with buttons, selects and add-ons', {
    files: ['input-addon'],
  }),
  free('textarea', 'Multi-line input with autosize and counter', {
    deps: ['form-field'],
    elements: ['izzy-autosize'],
  }),
  free('native-select', 'Styled native <select>', { deps: ['form-field'] }),
  free('checkbox', 'Single checkbox with indeterminate state'),
  free('checkbox-group', 'Group of checkboxes as list, cards or chips'),
  free('radio-group', 'Group of radios as list, cards or segmented control'),
  free('switch', 'On/off switch built on a checkbox with role=switch'),

  /* Free — overlays & navigation */
  free('menu', 'Menu button with items, checkboxes, radios and submenus', {
    files: [
      'menu-item',
      'menu-check',
      'menu-radio-group',
      'menu-radio',
      'menu-label',
      'menu-divider',
      'menu-sub',
    ],
    deps: ['kbd', 'button'],
    elements: ['izzy-menu'],
  }),
  free('popover', 'Non-modal floating panel anchored to a trigger', { elements: ['izzy-popover'] }),
  free('tooltip', 'Short description shown on hover and focus', { elements: ['izzy-tooltip'] }),
  free('dialog', 'Modal dialog on native <dialog>', {
    files: ['dialog-trigger'],
    deps: ['button'],
    elements: ['izzy-dialog'],
  }),
  free('confirm-dialog', 'Preset confirmation dialog', {
    deps: ['dialog', 'button'],
    elements: ['izzy-dialog'],
  }),
  free('toaster', 'Notification region for toasts', { elements: ['izzy-toaster'] }),
  free('tabs', 'Tabs with line, pill or boxed appearance', {
    files: ['tab-panel'],
    elements: ['izzy-tabs'],
  }),
  free('accordion', 'Stack of disclosure sections', {
    files: ['accordion-item'],
    elements: ['izzy-accordion'],
  }),
  free('breadcrumb', 'Breadcrumb trail', { files: ['breadcrumb-item'] }),
  free('pagination', 'Page navigation (links or Livewire)'),

  /* Free — data display */
  free('avatar', 'Image or initials avatar with status'),
  free('progress', 'Linear and circular progress', { files: ['progress-ring'] }),
  free('skeleton', 'Loading placeholders'),
  free('spinner', 'Animated loading indicator'),
  free('empty-state', 'Centered empty state with actions'),
  free('copy-button', 'Copy to clipboard button', { elements: ['izzy-copy'] }),

  /* Pro — fetched from the registry with a license key (`node ace izzy:login`) */
  pro('select', 'Custom listbox select: single/multiple, searchable, clearable', {
    files: ['select-option'],
    deps: ['form-field'],
  }),
  pro('combobox', 'Autocomplete combobox with chips, custom values and async search', {
    deps: ['form-field', 'select'],
  }),
  pro('toggle-group', 'Segmented control of pressable buttons', {
    files: ['toggle-group-item'],
  }),
  pro('slider', 'Single or range slider on native range inputs', {
    deps: ['form-field'],
  }),
  pro('otp', 'One-time code input', { deps: ['form-field'] }),
  pro('file-drop', 'Drag & drop zone around a native file input', {
    deps: ['form-field'],
  }),
  pro('color-picker', 'Swatches, native color input and hex field', {
    deps: ['form-field'],
  }),
  pro('context-menu', 'Right-click menu for a region', { deps: ['menu'] }),
  pro('drawer', 'Side or bottom sheet dialog', {}),
  pro('command', 'Command palette', {
    files: ['command-group', 'command-item'],
    deps: ['kbd'],
  }),
  pro('top-nav', 'Horizontal app navigation', {
    files: ['top-nav-item'],
    deps: ['drawer'],
  }),
  pro('side-nav', 'Vertical navigation list with sections', {
    files: ['side-nav-item', 'side-nav-section'],
  }),
  pro('sidebar', 'Collapsible app sidebar', {}),
  pro('app-shell', 'Page layout with sidebar, top bar and content', { deps: ['sidebar'] }),
  pro('user-chip', 'Avatar, name and secondary line', { deps: ['avatar'] }),
  pro('avatar-stack', 'Overlapping avatars with a +N overflow', { deps: ['avatar'] }),
  pro('table', 'Data table with sortable headers, density and states', {
    files: ['table-head', 'table-header', 'table-body', 'table-row', 'table-cell'],
    deps: ['spinner'],
  }),
  pro('stat', 'KPI tile with delta'),
  pro('calendar', 'Inline date grid', {}),
  pro('date-picker', 'Date input with calendar popover and presets', {
    deps: ['form-field', 'calendar'],
  }),
  pro('time-picker', 'Segmented time input', {
    deps: ['form-field'],
  }),
  pro('carousel', 'Scroll-snap carousel', {
    files: ['carousel-slide'],
  }),
  pro('editor', 'Lightweight rich-text editor', {
    deps: ['form-field'],
  }),
  pro('chart', 'Dependency-free SVG chart', {}),
  pro('timeline', 'Vertical activity list', { files: ['timeline-item'] }),
]

/** Entries bundled with this package (installable offline). */
export const freeRegistry = registry.filter((item) => item.tier === 'free')
/** Pro entries known to this version of the CLI (their files come from the registry). */
export const proRegistry = registry.filter((item) => item.tier === 'pro')

/**
 * Find a registry entry by name. Sub-component names (e.g. `menu-item`) resolve to
 * their parent entry (`menu`).
 */
export function findComponent(name: string): RegistryEntry | undefined {
  const normalized = name
    .trim()
    .toLowerCase()
    .replace(/\.edge$/, '')
  return (
    registry.find((item) => item.name === normalized) ??
    registry.find((item) => item.files.includes(`${normalized}.edge`))
  )
}

/**
 * Resolve the given names and their dependencies (depth-first, dependencies first).
 * Throws an error listing the valid names when a name is unknown.
 */
export function resolveComponents(names: string[]): RegistryEntry[] {
  const unknown = names.filter((name) => !findComponent(name))
  if (unknown.length) {
    const error = new Error(
      `Unknown component${unknown.length > 1 ? 's' : ''}: ${unknown.join(', ')}. Valid names: ${registry
        .map((item) => item.name)
        .join(', ')}`
    )
    ;(error as any).code = 'E_UNKNOWN_IZZY_COMPONENT'
    throw error
  }

  const resolved = new Map<string, RegistryEntry>()
  const visiting = new Set<string>()
  const visit = (item: RegistryEntry) => {
    if (resolved.has(item.name)) return
    if (visiting.has(item.name)) throw new Error(`Circular dependency detected at "${item.name}"`)
    visiting.add(item.name)
    for (const dep of item.deps) {
      const depEntry = findComponent(dep)
      if (!depEntry) throw new Error(`"${item.name}" depends on unknown component "${dep}"`)
      visit(depEntry)
    }
    visiting.delete(item.name)
    resolved.set(item.name, item)
  }
  for (const name of names) visit(findComponent(name)!)
  return [...resolved.values()]
}
