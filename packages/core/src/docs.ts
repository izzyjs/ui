/*
 * Izzy UI documentation content. The Markdown sources live in `docs/` and ship
 * with the package, so a site can render the docs that match the installed
 * version. Rendering (Markdown → HTML, live previews) is left to the site.
 *
 *   docs/navigation.json     sidebar sections (guides and components, in order)
 *   docs/guides/<slug>.md    guide pages        → /docs/<slug>
 *   docs/components/<n>.md   one page per entry → /docs/components/<n>
 *
 * Fenced blocks tagged `edge preview` are examples: the site renders them live
 * and shows their source. Plain `edge` blocks are shown as code only.
 */
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

/** Absolute path of the bundled `docs/` folder (source or build). */
export const docsRoot = fileURLToPath(new URL('../docs/', import.meta.url))

export type DocKind = 'guide' | 'component'

export interface DocPage {
  kind: DocKind
  slug: string
  title: string
  description: string
  /** Markdown body, without the frontmatter. */
  body: string
  /** Path relative to the docs root, e.g. `components/button.md` (for "edit this page" links). */
  source: string
}

export interface DocNavItem {
  kind: DocKind
  slug: string
  title: string
}

export interface DocNavSection {
  title: string
  items: DocNavItem[]
}

export interface DocExample {
  code: string
  preview: boolean
  /** 1-based line of the opening fence in the Markdown body. */
  line: number
}

interface NavigationFile {
  sections: { title: string; guides?: string[]; components?: string[] }[]
}

/**
 * Minimal frontmatter parser: a leading `---` block of `key: value` lines.
 * Values may be wrapped in single or double quotes.
 */
export function parseFrontmatter(source: string) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(source)
  const data: Record<string, string> = {}
  if (!match) return { data, body: source }
  for (const line of match[1].split(/\r?\n/)) {
    const pair = /^([A-Za-z][\w-]*):\s*(.*)$/.exec(line)
    if (!pair) continue
    let value = pair[2].trim()
    if (/^(['"]).*\1$/.test(value)) value = value.slice(1, -1)
    data[pair[1]] = value
  }
  return { data, body: source.slice(match[0].length) }
}

/** Fenced `edge` blocks of a Markdown body (`edge preview` ones are live examples). */
export function extractExamples(body: string): DocExample[] {
  const examples: DocExample[] = []
  const lines = body.split(/\r?\n/)
  for (let index = 0; index < lines.length; index++) {
    const open = /^(`{3,}|~{3,})\s*edge\b(.*)$/.exec(lines[index])
    if (!open) continue
    const fence = open[1]
    const start = index
    const code: string[] = []
    index++
    while (index < lines.length && !lines[index].startsWith(fence)) code.push(lines[index++])
    examples.push({
      code: code.join('\n'),
      preview: /\bpreview\b/.test(open[2]),
      line: start + 1,
    })
  }
  return examples
}

function readPage(root: string, kind: DocKind, slug: string): DocPage | null {
  const source = `${kind === 'guide' ? 'guides' : 'components'}/${slug}.md`
  const path = join(root, source)
  if (!existsSync(path)) return null
  const { data, body } = parseFrontmatter(readFileSync(path, 'utf-8'))
  return {
    kind,
    slug,
    title: data.title ?? slug,
    description: data.description ?? '',
    body,
    source,
  }
}

/**
 * Reads the navigation and every page it lists. Pages listed in the navigation
 * but missing on disk are skipped (the package tests make sure there are none).
 */
export function loadDocs(root: string = docsRoot) {
  const navigation = JSON.parse(
    readFileSync(join(root, 'navigation.json'), 'utf-8')
  ) as NavigationFile
  const pages = new Map<string, DocPage>()
  const sections: DocNavSection[] = []

  for (const section of navigation.sections) {
    const items: DocNavItem[] = []
    const entries = [
      ...(section.guides ?? []).map((slug) => ['guide', slug] as const),
      ...(section.components ?? []).map((slug) => ['component', slug] as const),
    ]
    for (const [kind, slug] of entries) {
      const page = readPage(root, kind, slug)
      if (!page) continue
      pages.set(docKey(kind, slug), page)
      items.push({ kind, slug, title: page.title })
    }
    sections.push({ title: section.title, items })
  }

  return { sections, pages }
}

/**
 * Anchor id of a heading, shared by the site renderer and the link checks:
 * "Events from the elements" → `events-from-the-elements`.
 */
export function slugify(text: string) {
  return text
    .toLowerCase()
    .replace(/<[^>]+>/g, '')
    .replace(/[`*_]/g, '')
    .replace(/[^\p{Letter}\p{Number}\s-]/gu, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
}

/** `##` and `###` headings of a Markdown body, outside fenced code blocks. */
export function extractHeadings(body: string) {
  const headings: { level: 2 | 3; text: string; id: string }[] = []
  let fence: string | null = null
  for (const line of body.split(/\r?\n/)) {
    const marker = /^(`{3,}|~{3,})/.exec(line)
    if (marker) {
      if (!fence) fence = marker[1]
      else if (line.startsWith(fence)) fence = null
      continue
    }
    if (fence) continue
    const heading = /^(#{2,3})\s+(.+?)\s*#*$/.exec(line)
    if (heading) {
      const text = heading[2].replace(/`/g, '')
      headings.push({ level: heading[1].length as 2 | 3, text, id: slugify(text) })
    }
  }
  return headings
}

/** Map key of a page in `loadDocs().pages`. */
export function docKey(kind: DocKind, slug: string) {
  return `${kind}:${slug}`
}
