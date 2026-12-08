/**
 * Renders the Kore UI showcase (showcase.edge) with the registry templates mounted as
 * `components/kore`, exactly as they would be after `node ace kore:add --all`.
 */
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import { Edge } from 'edge.js'
import { edgeIconify, addCollection } from 'edge-iconify'
import { koreHelpers } from '@kore-ui/core'
import { demoData, demoFlash } from './data.js'

const require = createRequire(import.meta.url)
const root = fileURLToPath(new URL('./', import.meta.url))
const dist = join(root, 'dist')
const registry = fileURLToPath(new URL('../packages/core/registry/kore', import.meta.url))

mkdirSync(join(root, 'components'), { recursive: true })
if (!existsSync(join(root, 'components/kore')))
  symlinkSync(registry, join(root, 'components/kore'), 'dir')
mkdirSync(dist, { recursive: true })

const edge = Edge.create()
edge.use(edgeIconify)
addCollection(JSON.parse(readFileSync(require.resolve('@iconify-json/lucide/icons.json'), 'utf-8')))
edge.global('$kore', koreHelpers)
edge.mount(root)

const renderer = edge.createRenderer()
renderer.share({ flashMessages: demoFlash })
const html = await renderer.render('showcase', demoData)
writeFileSync(join(dist, 'index.html'), html)

const coreClient = fileURLToPath(new URL('../packages/core/build/client/', import.meta.url))
copyFileSync(join(coreClient, 'kore.min.js'), join(dist, 'kore.min.js'))
copyFileSync(join(coreClient, 'kore.js'), join(dist, 'kore.js'))
copyFileSync(require.resolve('alpinejs/dist/cdn.min.js'), join(dist, 'alpine.min.js'))
console.log(`showcase rendered: ${(html.length / 1024).toFixed(0)} KB → dist/index.html`)
