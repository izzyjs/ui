import { existsSync, mkdirSync, readFileSync, symlinkSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Edge } from 'edge.js'
import { edgeIconify, addCollection } from 'edge-iconify'
import { parseHTML } from 'linkedom'
import { izzyHelpers } from '../src/helpers.js'

export const registryDir = fileURLToPath(new URL('../registry/izzy/', import.meta.url))
const iconsPath = fileURLToPath(
  new URL('../node_modules/@iconify-json/lucide/icons.json', import.meta.url)
)
let iconsLoaded = false

/**
 * A views folder whose `components/izzy` is a symlink to `registry/izzy`.
 */
function viewsDir() {
  const root = fileURLToPath(new URL('./.views/', import.meta.url))
  const components = join(root, 'components')
  if (!existsSync(join(components, 'izzy'))) {
    mkdirSync(components, { recursive: true })
    symlinkSync(registryDir, join(components, 'izzy'), 'dir')
  }
  return root
}

/**
 * Creates an Edge instance where `registry/izzy/*.edge` is available as `components/izzy/*`,
 * i.e. exactly like after `node ace izzy:add`.
 */
export function createEdge() {
  const edge = Edge.create()
  edge.use(edgeIconify)
  if (!iconsLoaded) {
    addCollection(JSON.parse(readFileSync(iconsPath, 'utf-8')))
    iconsLoaded = true
  }
  edge.global('$izzy', izzyHelpers)
  edge.mount(viewsDir())
  return edge
}

export function fakeFlash(
  errors: Record<string, string | string[]> = {},
  extra: Record<string, unknown> = {}
) {
  return {
    get(key: string) {
      if (key.startsWith('errors.')) return errors[key.slice(7)]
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
