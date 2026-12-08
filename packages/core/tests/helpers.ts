import { existsSync, mkdirSync, readFileSync, symlinkSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Edge } from 'edge.js'
import { edgeIconify, addCollection } from 'edge-iconify'
import { parseHTML } from 'linkedom'
import { izzyHelpers } from '../src/helpers.js'

export const registryDir = fileURLToPath(new URL('../registry/ui/', import.meta.url))
const iconsPath = fileURLToPath(
  new URL('../node_modules/@iconify-json/lucide/icons.json', import.meta.url)
)
let iconsLoaded = false

/**
 * A views folder whose `components/ui` is a symlink to `registry/ui`.
 */
function viewsDir() {
  const root = fileURLToPath(new URL('./.views/', import.meta.url))
  const components = join(root, 'components')
  if (!existsSync(join(components, 'ui'))) {
    mkdirSync(components, { recursive: true })
    symlinkSync(registryDir, join(components, 'ui'), 'dir')
  }
  return root
}

/**
 * Creates an Edge instance where `registry/ui/*.edge` is available as `components/ui/*`,
 * i.e. exactly like after `node ace ui:add`.
 */
export function createEdge() {
  const edge = Edge.create()
  edge.use(edgeIconify)
  if (!iconsLoaded) {
    addCollection(JSON.parse(readFileSync(iconsPath, 'utf-8')))
    iconsLoaded = true
  }
  edge.global('$ui', izzyHelpers)
  edge.mount(viewsDir())
  return edge
}

export function fakeFlash(
  errors: Record<string, string | string[]> = {},
  extra: Record<string, unknown> = {}
) {
  return {
    get(key: string) {
      if (key.startsWith('inputErrorsBag.')) return errors[key.slice('inputErrorsBag.'.length)]
      return extra[key]
    },
  }
}

export async function render(
  source: string,
  state: Record<string, unknown> = {},
  edge = createEdge()
) {
  const renderer = edge.createRenderer()
  renderer.share({ flashMessages: state.flashMessages ?? fakeFlash() })
  const html = await renderer.renderRaw(source, state)
  const { document } = parseHTML(`<!doctype html><html><body>${html}</body></html>`)
  return {
    html,
    document,
    $: (selector: string) => document.querySelector(selector) as any,
    $$: (selector: string) => Array.from(document.querySelectorAll(selector)) as any[],
  }
}
