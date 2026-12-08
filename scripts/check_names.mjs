#!/usr/bin/env node
/**
 * Name hygiene check (SPEC §7.5):
 *  1. no file outside SPEC.md mentions the forbidden third-party product name (case-insensitive);
 *  2. no element tag uses the "ui" prefix (`ui` + hyphen);
 *  3. every custom element tag (an HTML tag containing a hyphen, or a `define()` /
 *     `customElements.define()` call) starts with `izzy-`;
 *  4. the Free code (package sources, templates, showcase) contains no Izzy UI Pro element (PRO.md §1):
 *     no Pro tag in markup and no `define()` of a Pro element.
 * The forbidden name is stored base64-encoded so this file does not match itself.
 */
import { execFileSync } from 'node:child_process'
import { readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const forbidden = Buffer.from('Zmx1eA==', 'base64').toString('utf8')
const forbiddenRe = new RegExp(forbidden, 'i')
const binary = /\.(png|jpe?g|gif|webp|ico|woff2?|ttf|zip|gz)$/i
const tagSources = /\.(edge|html|ts|js|mjs|cjs|md)$/i
const skipDirs = /(^|\/)(node_modules|dist|build|\.git|test-results|playwright-report|\.views|\.tmp)(\/|$)/

const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: root, encoding: 'utf8' })
  .split('\n')
  .filter(Boolean)
  .filter((file) => !skipDirs.test(file))

const proElements = [
  'select', 'combobox', 'command', 'calendar', 'date-picker', 'time-picker', 'editor', 'chart', 'sortable',
  'file-drop', 'color-picker', 'slider', 'otp', 'carousel', 'sidebar', 'toggle-group',
].map((name) => `izzy-${name}`)
const freeCode = /^(packages\/core\/(client|registry|css|src|commands|providers)\/|showcase\/(sections|e2e|showcase\.edge|render\.ts))/
const proTagRe = new RegExp(`<\\/?(${proElements.join('|')})[\\s>/]|define\\(\\s*['"\`](${proElements.join('|')})['"\`]`)

const problems = []
let scanned = 0
for (const file of files) {
  const path = join(root, file)
  let stats
  try {
    stats = statSync(path)
  } catch {
    continue // deleted but still in the index
  }
  if (!stats.isFile()) continue
  scanned++
  if (file !== 'SPEC.md' && forbiddenRe.test(file)) problems.push(`${file}: file name contains the forbidden product name`)
  if (binary.test(file) || file === 'SPEC.md') continue
  const lines = readFileSync(path, 'utf8').split('\n')
  lines.forEach((line, index) => {
    const where = `${file}:${index + 1}`
    if (forbiddenRe.test(line)) problems.push(`${where}: forbidden product name`)
    if (/<\/?ui-/i.test(line)) problems.push(`${where}: tag with the "ui-" prefix`)
    if (freeCode.test(file) && proTagRe.test(line)) problems.push(`${where}: Izzy UI Pro element in Free code`)
    if (!tagSources.test(file)) return
    for (const match of line.matchAll(/<\/?([a-z][a-z0-9]*-[a-z0-9-]*)[\s>/]/g)) {
      if (!match[1].startsWith('izzy-')) problems.push(`${where}: custom element <${match[1]}> must start with "izzy-"`)
    }
    for (const match of line.matchAll(/\bdefine\(\s*['"`]([a-z][a-z0-9-]*)['"`]/g)) {
      if (!match[1].startsWith('izzy-')) problems.push(`${where}: custom element "${match[1]}" must start with "izzy-"`)
    }
  })
}

if (problems.length) {
  console.error(`check:names failed (${problems.length} problem${problems.length === 1 ? '' : 's'}):`)
  for (const problem of problems) console.error(`  ${problem}`)
  process.exit(1)
}
console.log(`check:names passed: ${scanned} files scanned (${relative(process.cwd(), root) || '.'})`)
