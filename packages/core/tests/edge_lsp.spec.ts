import { test } from '@japa/runner'
import ts from 'typescript'
import plugin, {
  componentContracts,
  componentDocs,
  componentNames,
  componentTypings,
  componentsDir,
  propType,
} from '../src/edge_lsp.js'
import { registry } from '../src/registry.js'

test.group('Edge language server plug-in', () => {
  test('reads component names from API headings', ({ assert }) => {
    assert.deepEqual(componentNames('menu.check, menu.radio'), ['menu.check', 'menu.radio'])
    assert.deepEqual(componentNames('input-group props'), ['input-group'])
    assert.deepEqual(componentNames('inputGroup.addon props'), ['input-group.addon'])
    assert.deepEqual(componentNames('Toast options'), [])
  })

  test('every contract key is a component name, and the typings pass a strict check', ({
    assert,
  }) => {
    const contracts = componentContracts()
    assert.isTrue(
      'input-group' in contracts && 'input-group.addon' in contracts,
      Object.keys(contracts).join(', ')
    )
    for (const key of Object.keys(contracts)) assert.match(key, /^[a-z0-9-]+(\.[a-z0-9-]+)*$/)

    const file = '/virtual/izzy_ui.d.ts'
    const text = componentTypings(contracts, 'resources/views/components/ui')
    const host = ts.createCompilerHost({})
    const read = host.getSourceFile.bind(host)
    host.getSourceFile = (name, language) =>
      name === file ? ts.createSourceFile(name, text, language) : read(name, language)
    const program = ts.createProgram(
      [file],
      { noEmit: true, strict: true, skipLibCheck: false },
      host
    )
    const messages = ts
      .getPreEmitDiagnostics(program)
      .map((d) => ts.flattenDiagnosticMessageText(d.messageText, ' '))
    assert.deepEqual(messages, [])
  })

  test('reads prop types from the Type column of the docs', ({ assert }) => {
    assert.equal(propType('string'), 'string')
    assert.equal(propType('`sm` `md` `lg`'), '"sm" | "md" | "lg"')
    assert.equal(propType('boolean'), "boolean | 'true' | 'false'")
    assert.equal(propType('number'), 'number | `${number}`')
    // open or descriptive types stay loose rather than wrong
    assert.equal(propType('`bottom-start`, `bottom-end`, `top-start`…'), 'any')
    assert.equal(propType('`string[]` or `{ value, label }[]`'), 'any')
    assert.equal(propType('`true` or string'), 'any')
  })

  test('every documented Free component gets its props, family parts included', ({ assert }) => {
    const contracts = componentContracts()
    assert.equal(
      contracts.button.props.tone,
      '"neutral" | "brand" | "danger" | "success" | "warning" | "info"'
    )
    assert.equal(contracts['menu.item'].props.tone, '"neutral" | "danger"')
    assert.property(contracts['menu.check'].props, 'checked')
    assert.property(contracts['menu.radio'].props, 'checked')

    const documented = registry.filter((e) => e.tier === 'free' && contracts[e.name])
    assert.isAbove(documented.length, 25)
  })

  test('emits valid EdgeComponents typings keyed by the installed views', ({ assert }) => {
    const typings = componentTypings(componentContracts(), 'resources/views/components/ui')
    const parsed = ts.createSourceFile('izzy_ui.d.ts', typings, ts.ScriptTarget.Latest)
    const diagnostics = (parsed as unknown as { parseDiagnostics: unknown[] }).parseDiagnostics
    assert.lengthOf(diagnostics, 0)
    assert.include(typings, '"components/ui/button": _Izzy_button')
    assert.include(typings, '"components/ui/menu/item": _Izzy_menu_item')
    assert.include(typings, 'interface IzzyHtmlAttrs {')
    assert.include(typings, 'interface _Izzy_button extends IzzyHtmlAttrs, IzzyPassthrough {')
  })

  test('follows componentsDir from config/ui.ts', async ({ assert, fs }) => {
    await fs.create(
      'config/ui.ts',
      "export default defineConfig({ componentsDir: 'resources/views/izzy' })"
    )
    const root = fs.basePath
    assert.equal(componentsDir(root), 'resources/views/izzy')
    const [file] = plugin.activate({ root }).emit()
    assert.include(file.content, '"izzy/button": _Izzy_button')
  })

  test('defaults to resources/views/components/ui', ({ assert }) => {
    assert.equal(componentsDir('/nowhere'), 'resources/views/components/ui')
  })

  test('forwarded button props reach dialog.trigger and confirm-dialog', ({ assert }) => {
    const contracts = componentContracts()
    assert.equal(contracts['dialog.trigger'].props.target, 'string')
    assert.equal(contracts['dialog.trigger'].props.appearance, contracts.button.props.appearance)
    assert.equal(contracts['dialog.trigger'].props.tone, contracts.button.props.tone)
    assert.equal(contracts['dialog.trigger'].props.iconStart, contracts.button.props.iconStart)
    assert.equal(contracts['confirm-dialog'].props.appearance, contracts.button.props.appearance)
    assert.property(contracts['confirm-dialog'].props, 'confirmLabel')
  })

  test('declares the svg global and @svg tag from edge-iconify', ({ assert }) => {
    const contribution = plugin.activate({ root: '/nowhere' })
    assert.include(contribution.globals, 'svg')
    assert.equal(contribution.tags.svg.block, false)
    assert.equal(contribution.tags.svg.seekable, true)
    assert.equal(contribution.tags.svg.call, 'svg')
    assert.isString(contribution.tags.svg.description)
    const [file] = contribution.emit()
    assert.include(file.content, 'declare function svg(')
  })

  test('emits @default in prop JSDoc and componentDocs with slots and links', ({ assert }) => {
    const typings = componentTypings(componentContracts(), 'resources/views/components/ui')
    assert.include(typings, 'Colour of the button.')
    assert.include(typings, '@default neutral')

    const docs = componentDocs('resources/views/components/ui')
    const button = docs['components/ui/button']
    assert.exists(button)
    assert.equal(button.title, 'Button')
    assert.equal(button.source, '@izzyjs/ui')
    assert.include(button.description, 'Pill-shaped button')
    assert.deepEqual(button.slots, [{ name: 'main', description: 'The label.' }])
    assert.deepEqual(button.references, [
      { name: 'Izzy UI Docs', url: 'https://ui.izzyjs.com/docs/components/button' },
    ])
    assert.exists(docs['components/ui/menu/item'])
  })

  test('named component interfaces keep narrow prop types and reject typos without Exclude mapped types', ({
    assert,
  }) => {
    const typings = componentTypings(componentContracts(), 'resources/views/components/ui')
    const dtsFile = '/virtual/izzy_ui.d.ts'
    const checkFile = '/virtual/check.ts'
    const checkSrc = [
      'declare function c<K extends keyof EdgeComponents>(k: K, props?: EdgeComponents[K]): void',
      `c('components/ui/button', { tone: 'brand', size: 'sm', id: 'ok', 'wire:click': 'save' })`,
      `c('components/ui/button', { size: 'xl' })`,
      `c('components/ui/button', { apperance: 'solid' })`,
    ].join('\n')

    const host = ts.createCompilerHost({})
    const read = host.getSourceFile.bind(host)
    host.getSourceFile = (name, language) => {
      if (name === dtsFile) return ts.createSourceFile(name, typings, language)
      if (name === checkFile) return ts.createSourceFile(name, checkSrc, language)
      return read(name, language)
    }
    const program = ts.createProgram([dtsFile, checkFile], { noEmit: true, strict: true }, host)
    const messages = ts
      .getPreEmitDiagnostics(program, program.getSourceFile(checkFile))
      .map((d) => ts.flattenDiagnosticMessageText(d.messageText, ' '))
    assert.lengthOf(messages, 2, messages.join(' | '))
    assert.isTrue(messages.some((m) => m.includes('"xl"')))
    assert.isTrue(messages.some((m) => m.includes('apperance')))
  })
})
