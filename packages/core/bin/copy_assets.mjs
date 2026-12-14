import { cpSync, mkdirSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const root = new URL('..', import.meta.url).pathname
cpSync(join(root, 'registry'), join(root, 'build/registry'), { recursive: true })
cpSync(join(root, 'docs'), join(root, 'build/docs'), { recursive: true })
cpSync(join(root, 'devtools'), join(root, 'build/devtools'), { recursive: true })
mkdirSync(join(root, 'build/stubs'), { recursive: true })
cpSync(join(root, 'stubs'), join(root, 'build/stubs'), {
  recursive: true,
  filter: (src) => !src.endsWith('.ts'),
})
console.log(`copied ${readdirSync(join(root, 'registry/ui')).length} templates and stubs`)
