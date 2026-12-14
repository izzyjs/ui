#!/usr/bin/env node
/**
 * Copies the version of packages/core/package.json to the places that repeat it:
 * RUNTIME_VERSION in the browser runtime and the example in the README.
 * Runs after `changeset version` (see `pnpm version-packages`).
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const { version } = JSON.parse(readFileSync(`${root}packages/core/package.json`, 'utf8'))

const targets = [
  ['packages/core/client/runtime.ts', /(export const RUNTIME_VERSION = ')[^']+(')/],
  ['README.md', /(IzzyUI\.version\s+\/\/ ')[^']+(')/],
]

for (const [file, pattern] of targets) {
  const path = `${root}${file}`
  const text = readFileSync(path, 'utf8')
  if (!pattern.test(text)) throw new Error(`No version found in ${file}`)
  writeFileSync(path, text.replace(pattern, `$1${version}$2`))
}

console.log(`Version ${version} copied to ${targets.map(([file]) => file).join(', ')}`)
