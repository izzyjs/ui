import { build } from 'esbuild'
import { readdirSync, readFileSync, statSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'

const root = new URL('..', import.meta.url).pathname
const out = join(root, 'build/client')
mkdirSync(out, { recursive: true })

const elements = readdirSync(join(root, 'client/elements')).filter((file) => file.endsWith('.ts'))
const entryPoints = { index: join(root, 'client/index.ts'), runtime: join(root, 'client/runtime.ts') }
for (const file of elements) entryPoints[file.replace(/\.ts$/, '')] = join(root, 'client/elements', file)

const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf-8'))
const common = {
  bundle: true,
  target: 'es2022',
  legalComments: 'none',
  logLevel: 'warning',
  define: { IZZY_PACKAGE_VERSION: JSON.stringify(version) },
}

// Tree-shakable ESM: one entry per element + index (shared code in chunks)
await build({ ...common, entryPoints, outdir: out, format: 'esm', splitting: true, chunkNames: 'chunks/[name]-[hash]' })
// Single-file ESM and IIFE bundles for <script> usage
await build({ ...common, entryPoints: [join(root, 'client/index.ts')], outfile: join(out, 'izzy.js'), format: 'esm', minify: true })
await build({ ...common, entryPoints: [join(root, 'client/index.ts')], outfile: join(out, 'izzy.min.js'), format: 'iife', minify: true })

const min = readFileSync(join(out, 'izzy.min.js'))
const gz = gzipSync(min, { level: 9 }).length
const runtime = await build({
  ...common,
  entryPoints: [join(root, 'client/runtime.ts')],
  format: 'esm',
  minify: true,
  write: false,
})
const runtimeGzip = gzipSync(runtime.outputFiles[0].contents, { level: 9 }).length
const report = {
  elements: elements.length,
  minBytes: statSync(join(out, 'izzy.min.js')).size,
  gzipBytes: gz,
  runtimeGzipBytes: runtimeGzip,
}
writeFileSync(join(out, 'size.json'), JSON.stringify(report, null, 2))
console.log(
  `client: ${elements.length} elements, izzy.min.js ${(report.minBytes / 1024).toFixed(1)} KB min, ${(gz / 1024).toFixed(1)} KB min+gzip (runtime alone ${(runtimeGzip / 1024).toFixed(1)} KB min+gzip)`
)
if (gz > 30 * 1024) {
  console.error('client bundle exceeds the 30 KB min+gzip budget')
  process.exit(1)
}
