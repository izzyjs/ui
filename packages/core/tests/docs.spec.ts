import { test } from '@japa/runner'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  docKey,
  docsRoot,
  extractExamples,
  extractHeadings,
  slugify,
  loadDocs,
  parseFrontmatter,
  type DocPage,
} from '../src/docs.js'
import { freeRegistry, registry } from '../src/registry.js'
import { createEdge, fakeFlash } from './helpers.js'

const docs = loadDocs()
const pages = [...docs.pages.values()]
const listed = (kind: 'guides' | 'components') =>
  readdirSync(join(docsRoot, kind))
    .filter((file) => file.endsWith('.md'))
    .map((file) => file.replace(/\.md$/, ''))
    .sort()

test.group('docs · structure', () => {
  test('slugify and extractHeadings', ({ assert }) => {
    assert.equal(slugify('Events from the `elements`!'), 'events-from-the-elements')
    assert.equal(slugify('Livewire & Alpine'), 'livewire-alpine')
    assert.deepEqual(extractHeadings('## A b\n```md\n## not\n```\n### C'), [
      { level: 2, text: 'A b', id: 'a-b' },
      { level: 3, text: 'C', id: 'c' },
    ])
  })

  test('parseFrontmatter and extractExamples', ({ assert }) => {
    const { data, body } = parseFrontmatter(`---\ntitle: "Hi: there"\ndescription: x\n---\n\nBody`)
    assert.deepEqual(data, { title: 'Hi: there', description: 'x' })
    assert.equal(body.trim(), 'Body')
    const examples = extractExamples('a\n```edge preview\n@!ui.kbd()\n```\n\n```edge\nx\n```')
    assert.deepEqual(
      examples.map((example) => [example.preview, example.code, example.line]),
      [
        [true, '@!ui.kbd()', 2],
        [false, 'x', 6],
      ]
    )
  })

  test('every page listed in the navigation exists, and every file is listed', ({ assert }) => {
    const navigation = JSON.parse(readFileSync(join(docsRoot, 'navigation.json'), 'utf-8'))
    const guides = navigation.sections.flatMap((section: any) => section.guides ?? []).sort()
    const components = navigation.sections
      .flatMap((section: any) => section.components ?? [])
      .sort()
    assert.deepEqual(guides, listed('guides'))
    assert.deepEqual(components, listed('components'))
    assert.equal(new Set(guides).size, guides.length, 'a guide is listed twice')
    assert.equal(new Set(components).size, components.length, 'a component is listed twice')
  })

  test('every free component has a page', ({ assert }) => {
    assert.deepEqual(listed('components'), freeRegistry.map((entry) => entry.name).sort())
  })

  test('pages have a title, a description and no level-1 heading', ({ assert }) => {
    for (const page of pages) {
      assert.isAbove(page.title.length, 1, page.source)
      assert.isAbove(page.description.length, 10, `${page.source}: description`)
      assert.notMatch(page.body, /^# /m, `${page.source}: the title comes from the frontmatter`)
    }
  })

  test('component pages have a live example and an API section', ({ assert }) => {
    for (const page of pages.filter((item) => item.kind === 'component')) {
      assert.isTrue(
        extractExamples(page.body).some((example) => example.preview),
        `${page.source}: no \`edge preview\` example`
      )
      assert.match(page.body, /^## API$/m, `${page.source}: no "## API" section`)
    }
  })

  test('icon names used in examples exist in Lucide', ({ assert }) => {
    const collection = JSON.parse(
      readFileSync(
        new URL('../node_modules/@iconify-json/lucide/icons.json', import.meta.url),
        'utf-8'
      )
    )
    for (const page of pages) {
      for (const [, name] of page.body.matchAll(/'lucide:([a-z0-9-]+)'/g)) {
        assert.isTrue(
          name in collection.icons || name in (collection.aliases ?? {}),
          `${page.source}: unknown icon lucide:${name}`
        )
      }
    }
  })

  test('internal links point to existing pages', ({ assert }) => {
    const names = new Set(registry.map((entry) => entry.name))
    for (const page of pages) {
      for (const [, href] of page.body.matchAll(/\]\((\/[^)\s]*)\)/g)) {
        const [path, hash] = href.split('#')
        if (path === '/pricing') continue
        const target = /^\/docs\/components\/([\w-]+)$/.test(path)
          ? docs.pages.get(docKey('component', path.split('/').pop()!))
          : docs.pages.get(docKey('guide', path.replace(/^\/docs\//, '')))
        if (hash && target) {
          assert.include(
            extractHeadings(target.body).map((heading) => heading.id),
            hash,
            `${page.source}: no heading #${hash} in ${target.source}`
          )
        }
        const component = /^\/docs\/components\/([\w-]+)$/.exec(path)
        if (component) {
          assert.isTrue(names.has(component[1]), `${page.source}: unknown component ${href}`)
          continue
        }
        const guide = /^\/docs\/([\w-]+)$/.exec(path)
        assert.isTrue(
          !!guide && docs.pages.has(docKey('guide', guide[1])),
          `${page.source}: broken link ${href}`
        )
      }
    }
  })
})

test.group('docs · examples', () => {
  const edge = createEdge()

  for (const page of pages) {
    test(`${page.source} examples render`, async ({ assert }) => {
      for (const example of extractExamples(page.body).filter((item) => item.preview)) {
        const html = await render(page, example.code, example.line)
        assert.match(html, /data-izzy=|class=/, `${page.source}:${example.line} rendered nothing`)
        assert.notMatch(
          html,
          /@!?ui\./,
          `${page.source}:${example.line}: an Edge tag was left as text (tags must start a line)`
        )
      }
    })
  }

  async function render(page: DocPage, code: string, line: number) {
    try {
      return await edge.renderRaw(code, { flashMessages: fakeFlash() })
    } catch (error) {
      throw new Error(`${page.source}:${line}: ${(error as Error).message}`)
    }
  }
})
