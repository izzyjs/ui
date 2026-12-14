import { test } from '@japa/runner'
import { AceFactory } from '@adonisjs/core/factories'
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import IzzyAdd from '../commands/ui_add.js'
import IzzyLogin from '../commands/ui_login.js'
import IzzyLogout from '../commands/ui_logout.js'
import IzzyWhoami from '../commands/ui_whoami.js'
import { authFilePath, maskKey, resolveLicenseKey, resolveRegistryUrl } from '../src/auth.js'
import { syncProEntry } from '../src/installer.js'
import { EXPIRED_KEY, startMockRegistry, VALID_KEY, type MockRegistry } from './mock_registry.js'

const VIEWS = 'resources/views/components/ui'
const JS = 'resources/js/izzy'

async function makeAce(baseUrl: URL) {
  const ace = await new AceFactory().make(baseUrl, { importer: (path) => import(path) })
  ace.ui.switchMode('raw')
  return ace
}

function allLogs(command: any): string {
  return command.logger
    .getLogs()
    .map((log: { message: string }) => log.message)
    .join('\n')
}

function assertKeyNeverPrinted(assert: any, command: any) {
  const logs = allLogs(command)
  assert.notInclude(logs, VALID_KEY)
  assert.notInclude(logs, EXPIRED_KEY)
}

let registry: MockRegistry
const savedEnv = { ...process.env }

function useEnv(group: any) {
  group.each.setup(async ({ context }: any) => {
    registry = await startMockRegistry()
    process.env.XDG_CONFIG_HOME = join(context.fs.basePath, '.config')
    process.env.IZZY_REGISTRY_URL = registry.url
    delete process.env.IZZY_LICENSE_KEY
    return async () => {
      await registry.close()
      process.env = { ...savedEnv }
    }
  })
}

test.group('auth helpers', () => {
  test('auth file location, env overrides and masking', async ({ assert }) => {
    assert.equal(authFilePath({ XDG_CONFIG_HOME: '/x' }), join('/x', 'izzy-ui', 'auth.json'))
    assert.equal(resolveRegistryUrl('https://a.test/', {}), 'https://a.test')
    assert.equal(
      resolveRegistryUrl('https://a.test', { IZZY_REGISTRY_URL: 'http://b.test' }),
      'http://b.test'
    )
    assert.equal(resolveRegistryUrl(undefined, {}), 'https://ui.izzyjs.com')
    assert.deepEqual(
      await resolveLicenseKey({ IZZY_LICENSE_KEY: VALID_KEY, XDG_CONFIG_HOME: '/nope' }),
      {
        key: VALID_KEY,
        source: 'env',
      }
    )
    assert.equal(maskKey(VALID_KEY), 'izzy_pro_…cdef')
  })
})

test.group('ui:login / whoami / logout', (group) => {
  useEnv(group)

  test('login with --key verifies and stores the key with mode 0600', async ({ fs, assert }) => {
    const ace = await makeAce(fs.baseUrl)
    const command = await ace.create(IzzyLogin, ['--key', VALID_KEY])
    await command.exec()
    command.assertSucceeded()
    command.assertLogMatches(/Logged in as Dev Example <dev@example.com> \(license active/)
    const file = authFilePath()
    assert.deepEqual(JSON.parse(await readFile(file, 'utf-8')), {
      registryUrl: registry.url,
      key: VALID_KEY,
    })
    assert.equal((await stat(file)).mode & 0o777, 0o600)
    assert.deepEqual(JSON.parse(registry.requests[0].body!), { token: VALID_KEY })
    assertKeyNeverPrinted(assert, command)
  })

  test('login prompts for the key with hidden input', async ({ fs, assert }) => {
    const ace = await makeAce(fs.baseUrl)
    const command = await ace.create(IzzyLogin, [])
    command.prompt.trap('Izzy UI Pro license key').replyWith(VALID_KEY)
    await command.exec()
    command.assertSucceeded()
    assert.equal((await resolveLicenseKey())?.key, VALID_KEY)
    assertKeyNeverPrinted(assert, command)
  })

  test('login rejects malformed and unknown keys without storing them', async ({ fs, assert }) => {
    const ace = await makeAce(fs.baseUrl)
    const malformed = await ace.create(IzzyLogin, ['--key', 'abc'])
    await malformed.exec()
    malformed.assertFailed()
    malformed.assertLogMatches(/does not look like a Izzy UI Pro license key/)
    assert.lengthOf(registry.requests, 0)

    const rejected = await ace.create(IzzyLogin, ['--key', EXPIRED_KEY])
    await rejected.exec()
    rejected.assertFailed()
    rejected.assertLogMatches(/invalid, revoked or expired.*pricing/)
    assert.isNull(await resolveLicenseKey())
    assertKeyNeverPrinted(assert, rejected)
  })

  test('whoami shows the license with a masked key; logout removes it', async ({ fs, assert }) => {
    const ace = await makeAce(fs.baseUrl)
    const anonymous = await ace.create(IzzyWhoami, [])
    await anonymous.exec()
    anonymous.assertSucceeded()
    anonymous.assertLogMatches(/Not logged in/)

    await (await ace.create(IzzyLogin, ['--key', VALID_KEY])).exec()
    const whoami = await ace.create(IzzyWhoami, [])
    await whoami.exec()
    whoami.assertSucceeded()
    whoami.assertLogMatches(/Dev Example <dev@example.com> \(@dev\)/)
    whoami.assertLogMatches(/izzy_pro_…cdef \(stored key\)/)
    assertKeyNeverPrinted(assert, whoami)

    const logout = await ace.create(IzzyLogout, [])
    await logout.exec()
    logout.assertSucceeded()
    await assert.fileNotExists('.config/izzy-ui/auth.json')
  })

  test('whoami reports an expired env key without printing it', async ({ fs, assert }) => {
    process.env.IZZY_LICENSE_KEY = EXPIRED_KEY
    const ace = await makeAce(fs.baseUrl)
    const whoami = await ace.create(IzzyWhoami, [])
    await whoami.exec()
    whoami.assertFailed()
    whoami.assertLogMatches(/IZZY_LICENSE_KEY \(izzy_pro_…ffff\) is invalid/)
    assertKeyNeverPrinted(assert, whoami)
  })
})

test.group('ui:add (Pro, registry)', (group) => {
  useEnv(group)

  test('fetches a Pro item with its cross-tier deps and maintains pro.js', async ({
    fs,
    assert,
  }) => {
    process.env.IZZY_LICENSE_KEY = VALID_KEY
    const ace = await makeAce(fs.baseUrl)
    const command = await ace.create(IzzyAdd, ['date-picker'])
    await command.exec()
    command.assertSucceeded()

    // Free dep from the bundled templates, Pro dep + item from the registry
    assert.include(
      await readFile(join(fs.basePath, VIEWS, 'form-field.edge'), 'utf-8'),
      'Izzy UI · form-field'
    )
    await assert.fileExists(`${VIEWS}/calendar.edge`)
    await assert.fileExists(`${VIEWS}/date-picker.edge`)
    assert.include(
      await readFile(join(fs.basePath, JS, 'elements/date-picker.js'), 'utf-8'),
      "from '@izzyjs/ui/client/runtime'"
    )
    const proJs = await readFile(join(fs.basePath, JS, 'pro.js'), 'utf-8')
    assert.include(proJs, "import './elements/calendar.js'\nimport './elements/date-picker.js'\n")
    command.assertLogMatches(/create resources\/js\/izzy\/pro\.js/)

    const auth = registry.requests.filter((req) => req.url.startsWith('/api/v1/registry/pro/'))
    assert.deepEqual(
      auth.map((req) => req.url),
      [
        '/api/v1/registry/pro/date-picker.json?layout=folders',
        '/api/v1/registry/pro/calendar.json?layout=folders',
      ]
    )
    assert.isTrue(auth.every((req) => req.authorization === `Bearer ${VALID_KEY}`))
    assertKeyNeverPrinted(assert, command)

    // A second Pro item appends to pro.js; existing files are skipped
    const second = await ace.create(IzzyAdd, ['select', 'calendar'])
    await second.exec()
    second.assertSucceeded()
    second.assertLogMatches(/create .*calendar\.edge.*skipped \(exists\)/)
    assert.equal(
      await readFile(join(fs.basePath, JS, 'pro.js'), 'utf-8'),
      [
        '// Generated by `node ace ui:add`: one import per installed Izzy UI Pro element.',
        "// Import it once from your JS entry, after '@izzyjs/ui/client'.",
        "import './elements/calendar.js'",
        "import './elements/date-picker.js'",
        "import './elements/select.js'",
        '',
      ].join('\n')
    )
  })

  test('uses the key stored by ui:login and --force overwrites Pro files', async ({
    fs,
    assert,
  }) => {
    const ace = await makeAce(fs.baseUrl)
    await (await ace.create(IzzyLogin, ['--key', VALID_KEY])).exec()
    await mkdir(join(fs.basePath, VIEWS, 'select'), { recursive: true })
    await writeFile(join(fs.basePath, VIEWS, 'select/index.edge'), 'MINE')

    const kept = await ace.create(IzzyAdd, ['select'])
    await kept.exec()
    kept.assertSucceeded()
    assert.equal(await readFile(join(fs.basePath, VIEWS, 'select/index.edge'), 'utf-8'), 'MINE')

    const forced = await ace.create(IzzyAdd, ['select-option', '--force'])
    await forced.exec()
    forced.assertSucceeded()
    assert.include(
      await readFile(join(fs.basePath, VIEWS, 'select/index.edge'), 'utf-8'),
      'data-izzy="select"'
    )
  })

  test('without a key: clear message, exit 1, nothing written, no request', async ({
    fs,
    assert,
  }) => {
    const ace = await makeAce(fs.baseUrl)
    const command = await ace.create(IzzyAdd, ['button', 'select'])
    await command.exec()
    command.assertFailed()
    command.assertLogMatches(/select is part of Izzy UI Pro/)
    command.assertLogMatches(/node ace ui:login/)
    command.assertLogMatches(/https:\/\/ui\.izzyjs\.com\/pricing/)
    await assert.fileNotExists(`${VIEWS}/button.edge`)
    assert.lengthOf(registry.requests, 0)
  })

  test('401 from the registry: readable error, nothing written, key scrubbed', async ({
    fs,
    assert,
  }) => {
    process.env.IZZY_LICENSE_KEY = EXPIRED_KEY
    const ace = await makeAce(fs.baseUrl)
    const command = await ace.create(IzzyAdd, ['select'])
    await command.exec()
    command.assertFailed()
    command.assertLogMatches(/rejected your license key/)
    command.assertLogMatches(/IZZY_LICENSE_KEY/)
    assert.include(allLogs(command), '[redacted]')
    await assert.fileNotExists(`${VIEWS}/form-field.edge`)
    assertKeyNeverPrinted(assert, command)
  })

  test('404 from the registry names the component', async ({ fs, assert }) => {
    process.env.IZZY_LICENSE_KEY = VALID_KEY
    const ace = await makeAce(fs.baseUrl)
    const command = await ace.create(IzzyAdd, ['chart'])
    await command.exec()
    command.assertFailed()
    command.assertLogMatches(/Pro component "chart" was not found in the registry/)
    assertKeyNeverPrinted(assert, command)
  })

  test('429 asks to retry later', async ({ fs, assert }) => {
    await registry.close()
    registry = await startMockRegistry({ rateLimit: true })
    process.env.IZZY_REGISTRY_URL = registry.url
    process.env.IZZY_LICENSE_KEY = VALID_KEY
    const ace = await makeAce(fs.baseUrl)
    const command = await ace.create(IzzyAdd, ['select'])
    await command.exec()
    command.assertFailed()
    command.assertLogMatches(/Too many requests/)
    assertKeyNeverPrinted(assert, command)
  })

  test('refuses a registry that still sends the old layout, writing nothing', async ({
    fs,
    assert,
  }) => {
    await registry.close()
    registry = await startMockRegistry({ legacy: true })
    process.env.IZZY_REGISTRY_URL = registry.url
    process.env.IZZY_LICENSE_KEY = VALID_KEY
    const ace = await makeAce(fs.baseUrl)
    const command = await ace.create(IzzyAdd, ['select'])
    await command.exec()
    command.assertFailed()
    command.assertLogMatches(/old one-file-per-part layout/)
    await assert.fileNotExists(`${VIEWS}/form-field.edge`)
    assertKeyNeverPrinted(assert, command)
  })

  test('network errors are readable', async ({ fs, assert }) => {
    process.env.IZZY_LICENSE_KEY = VALID_KEY
    await registry.close()
    process.env.IZZY_REGISTRY_URL = registry.url // closed port
    const ace = await makeAce(fs.baseUrl)
    const command = await ace.create(IzzyAdd, ['select'])
    await command.exec()
    command.assertFailed()
    command.assertLogMatches(
      /Could not reach the Izzy UI registry at http:\/\/127\.0\.0\.1:\d+ \(ECONNREFUSED\)/
    )
    await assert.fileNotExists(`${VIEWS}/form-field.edge`)
    assertKeyNeverPrinted(assert, command)
    registry = await startMockRegistry() // for the teardown
  })

  test('installs Pro templates laid out as a folder per family', async ({ fs, assert }) => {
    process.env.IZZY_LICENSE_KEY = VALID_KEY
    const ace = await makeAce(fs.baseUrl)
    const command = await ace.create(IzzyAdd, ['timeline.item'])
    await command.exec()
    command.assertSucceeded()
    await assert.fileExists(`${VIEWS}/timeline/index.edge`)
    await assert.fileExists(`${VIEWS}/timeline/item.edge`)
  })

  test('refuses a folder layout when the flat root file already gives the tag', async ({
    fs,
    assert,
  }) => {
    process.env.IZZY_LICENSE_KEY = VALID_KEY
    await fs.create(`${VIEWS}/timeline.edge`, '<ol>mine</ol>')
    const ace = await makeAce(fs.baseUrl)
    const command = await ace.create(IzzyAdd, ['timeline'])
    await command.exec()
    command.assertFailed()
    command.assertLogMatches(/timeline\/index\.edge and timeline\.edge give the same tag/)
    await assert.fileNotExists(`${VIEWS}/timeline/index.edge`)
    await assert.fileNotExists(`${VIEWS}/timeline/item.edge`)
    assert.equal(
      await readFile(join(fs.basePath, VIEWS, 'timeline.edge'), 'utf-8'),
      '<ol>mine</ol>'
    )
  })

  test('refuses registry paths that escape the target directories', async ({ fs, assert }) => {
    process.env.IZZY_LICENSE_KEY = VALID_KEY
    const ace = await makeAce(fs.baseUrl)
    const command = await ace.create(IzzyAdd, ['stat'])
    await command.exec()
    command.assertFailed()
    command.assertLogMatches(/Refusing unsafe path/)
    await assert.fileNotExists('resources/evil.edge')
  })

  test('syncProEntry lists installed elements only', async ({ fs, assert }) => {
    const jsDir = join(fs.basePath, 'js')
    assert.equal((await syncProEntry(jsDir)).status, 'created')
    await mkdir(join(jsDir, 'elements'), { recursive: true })
    await writeFile(join(jsDir, 'elements/otp.js'), '')
    await writeFile(join(jsDir, 'elements/notes.txt'), '')
    const updated = await syncProEntry(jsDir)
    assert.equal(updated.status, 'updated')
    assert.deepEqual(updated.elements, ['otp'])
    assert.equal((await syncProEntry(jsDir)).status, 'unchanged')
  })
})
