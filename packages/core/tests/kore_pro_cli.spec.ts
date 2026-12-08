import { test } from '@japa/runner'
import { AceFactory } from '@adonisjs/core/factories'
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import KoreAdd from '../commands/kore_add.js'
import KoreLogin from '../commands/kore_login.js'
import KoreLogout from '../commands/kore_logout.js'
import KoreWhoami from '../commands/kore_whoami.js'
import { authFilePath, maskKey, resolveLicenseKey, resolveRegistryUrl } from '../src/auth.js'
import { syncProEntry } from '../src/installer.js'
import { EXPIRED_KEY, startMockRegistry, VALID_KEY, type MockRegistry } from './mock_registry.js'

const VIEWS = 'resources/views/components/kore'
const JS = 'resources/js/kore'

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
    process.env.KORE_REGISTRY_URL = registry.url
    delete process.env.KORE_LICENSE_KEY
    return async () => {
      await registry.close()
      process.env = { ...savedEnv }
    }
  })
}

test.group('auth helpers', () => {
  test('auth file location, env overrides and masking', async ({ assert }) => {
    assert.equal(authFilePath({ XDG_CONFIG_HOME: '/x' }), join('/x', 'kore-ui', 'auth.json'))
    assert.equal(resolveRegistryUrl('https://a.test/', {}), 'https://a.test')
    assert.equal(
      resolveRegistryUrl('https://a.test', { KORE_REGISTRY_URL: 'http://b.test' }),
      'http://b.test'
    )
    assert.equal(resolveRegistryUrl(undefined, {}), 'https://koreui.dev')
    assert.deepEqual(
      await resolveLicenseKey({ KORE_LICENSE_KEY: VALID_KEY, XDG_CONFIG_HOME: '/nope' }),
      {
        key: VALID_KEY,
        source: 'env',
      }
    )
    assert.equal(maskKey(VALID_KEY), 'kore_pro_…cdef')
  })
})

test.group('kore:login / whoami / logout', (group) => {
  useEnv(group)

  test('login with --key verifies and stores the key with mode 0600', async ({ fs, assert }) => {
    const ace = await makeAce(fs.baseUrl)
    const command = await ace.create(KoreLogin, ['--key', VALID_KEY])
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
    const command = await ace.create(KoreLogin, [])
    command.prompt.trap('Kore UI Pro license key').replyWith(VALID_KEY)
    await command.exec()
    command.assertSucceeded()
    assert.equal((await resolveLicenseKey())?.key, VALID_KEY)
    assertKeyNeverPrinted(assert, command)
  })

  test('login rejects malformed and unknown keys without storing them', async ({ fs, assert }) => {
    const ace = await makeAce(fs.baseUrl)
    const malformed = await ace.create(KoreLogin, ['--key', 'abc'])
    await malformed.exec()
    malformed.assertFailed()
    malformed.assertLogMatches(/does not look like a Kore UI Pro license key/)
    assert.lengthOf(registry.requests, 0)

    const rejected = await ace.create(KoreLogin, ['--key', EXPIRED_KEY])
    await rejected.exec()
    rejected.assertFailed()
    rejected.assertLogMatches(/invalid, revoked or expired.*pricing/)
    assert.isNull(await resolveLicenseKey())
    assertKeyNeverPrinted(assert, rejected)
  })

  test('whoami shows the license with a masked key; logout removes it', async ({ fs, assert }) => {
    const ace = await makeAce(fs.baseUrl)
    const anonymous = await ace.create(KoreWhoami, [])
    await anonymous.exec()
    anonymous.assertSucceeded()
    anonymous.assertLogMatches(/Not logged in/)

    await (await ace.create(KoreLogin, ['--key', VALID_KEY])).exec()
    const whoami = await ace.create(KoreWhoami, [])
    await whoami.exec()
    whoami.assertSucceeded()
    whoami.assertLogMatches(/Dev Example <dev@example.com> \(@dev\)/)
    whoami.assertLogMatches(/kore_pro_…cdef \(stored key\)/)
    assertKeyNeverPrinted(assert, whoami)

    const logout = await ace.create(KoreLogout, [])
    await logout.exec()
    logout.assertSucceeded()
    await assert.fileNotExists('.config/kore-ui/auth.json')
  })

  test('whoami reports an expired env key without printing it', async ({ fs, assert }) => {
    process.env.KORE_LICENSE_KEY = EXPIRED_KEY
    const ace = await makeAce(fs.baseUrl)
    const whoami = await ace.create(KoreWhoami, [])
    await whoami.exec()
    whoami.assertFailed()
    whoami.assertLogMatches(/KORE_LICENSE_KEY \(kore_pro_…ffff\) is invalid/)
    assertKeyNeverPrinted(assert, whoami)
  })
})

test.group('kore:add (Pro, registry)', (group) => {
  useEnv(group)

  test('fetches a Pro item with its cross-tier deps and maintains pro.js', async ({
    fs,
    assert,
  }) => {
    process.env.KORE_LICENSE_KEY = VALID_KEY
    const ace = await makeAce(fs.baseUrl)
    const command = await ace.create(KoreAdd, ['date-picker'])
    await command.exec()
    command.assertSucceeded()

    // Free dep from the bundled templates, Pro dep + item from the registry
    assert.include(
      await readFile(join(fs.basePath, VIEWS, 'form-field.edge'), 'utf-8'),
      'Kore UI · form-field'
    )
    await assert.fileExists(`${VIEWS}/calendar.edge`)
    await assert.fileExists(`${VIEWS}/date-picker.edge`)
    assert.include(
      await readFile(join(fs.basePath, JS, 'elements/date-picker.js'), 'utf-8'),
      "from '@kore-ui/core/client/runtime'"
    )
    const proJs = await readFile(join(fs.basePath, JS, 'pro.js'), 'utf-8')
    assert.include(proJs, "import './elements/calendar.js'\nimport './elements/date-picker.js'\n")
    command.assertLogMatches(/create resources\/js\/kore\/pro\.js/)

    const auth = registry.requests.filter((req) => req.url.startsWith('/api/v1/registry/pro/'))
    assert.deepEqual(
      auth.map((req) => req.url),
      ['/api/v1/registry/pro/date-picker.json', '/api/v1/registry/pro/calendar.json']
    )
    assert.isTrue(auth.every((req) => req.authorization === `Bearer ${VALID_KEY}`))
    assertKeyNeverPrinted(assert, command)

    // A second Pro item appends to pro.js; existing files are skipped
    const second = await ace.create(KoreAdd, ['select', 'calendar'])
    await second.exec()
    second.assertSucceeded()
    second.assertLogMatches(/create .*calendar\.edge.*skipped \(exists\)/)
    assert.equal(
      await readFile(join(fs.basePath, JS, 'pro.js'), 'utf-8'),
      [
        '// Generated by `node ace kore:add`: one import per installed Kore UI Pro element.',
        "// Import it once from your JS entry, after '@kore-ui/core/client'.",
        "import './elements/calendar.js'",
        "import './elements/date-picker.js'",
        "import './elements/select.js'",
        '',
      ].join('\n')
    )
  })

  test('uses the key stored by kore:login and --force overwrites Pro files', async ({
    fs,
    assert,
  }) => {
    const ace = await makeAce(fs.baseUrl)
    await (await ace.create(KoreLogin, ['--key', VALID_KEY])).exec()
    await mkdir(join(fs.basePath, VIEWS), { recursive: true })
    await writeFile(join(fs.basePath, VIEWS, 'select.edge'), 'MINE')

    const kept = await ace.create(KoreAdd, ['select'])
    await kept.exec()
    kept.assertSucceeded()
    assert.equal(await readFile(join(fs.basePath, VIEWS, 'select.edge'), 'utf-8'), 'MINE')

    const forced = await ace.create(KoreAdd, ['select-option', '--force'])
    await forced.exec()
    forced.assertSucceeded()
    assert.include(
      await readFile(join(fs.basePath, VIEWS, 'select.edge'), 'utf-8'),
      'data-kore="select"'
    )
  })

  test('without a key: clear message, exit 1, nothing written, no request', async ({
    fs,
    assert,
  }) => {
    const ace = await makeAce(fs.baseUrl)
    const command = await ace.create(KoreAdd, ['button', 'select'])
    await command.exec()
    command.assertFailed()
    command.assertLogMatches(/select is part of Kore UI Pro/)
    command.assertLogMatches(/node ace kore:login/)
    command.assertLogMatches(/https:\/\/koreui\.dev\/pricing/)
    await assert.fileNotExists(`${VIEWS}/button.edge`)
    assert.lengthOf(registry.requests, 0)
  })

  test('401 from the registry: readable error, nothing written, key scrubbed', async ({
    fs,
    assert,
  }) => {
    process.env.KORE_LICENSE_KEY = EXPIRED_KEY
    const ace = await makeAce(fs.baseUrl)
    const command = await ace.create(KoreAdd, ['select'])
    await command.exec()
    command.assertFailed()
    command.assertLogMatches(/rejected your license key/)
    command.assertLogMatches(/KORE_LICENSE_KEY/)
    assert.include(allLogs(command), '[redacted]')
    await assert.fileNotExists(`${VIEWS}/form-field.edge`)
    assertKeyNeverPrinted(assert, command)
  })

  test('404 from the registry names the component', async ({ fs, assert }) => {
    process.env.KORE_LICENSE_KEY = VALID_KEY
    const ace = await makeAce(fs.baseUrl)
    const command = await ace.create(KoreAdd, ['chart'])
    await command.exec()
    command.assertFailed()
    command.assertLogMatches(/Pro component "chart" was not found in the registry/)
    assertKeyNeverPrinted(assert, command)
  })

  test('429 asks to retry later', async ({ fs, assert }) => {
    await registry.close()
    registry = await startMockRegistry({ rateLimit: true })
    process.env.KORE_REGISTRY_URL = registry.url
    process.env.KORE_LICENSE_KEY = VALID_KEY
    const ace = await makeAce(fs.baseUrl)
    const command = await ace.create(KoreAdd, ['select'])
    await command.exec()
    command.assertFailed()
    command.assertLogMatches(/Too many requests/)
    assertKeyNeverPrinted(assert, command)
  })

  test('network errors are readable', async ({ fs, assert }) => {
    process.env.KORE_LICENSE_KEY = VALID_KEY
    await registry.close()
    process.env.KORE_REGISTRY_URL = registry.url // closed port
    const ace = await makeAce(fs.baseUrl)
    const command = await ace.create(KoreAdd, ['select'])
    await command.exec()
    command.assertFailed()
    command.assertLogMatches(
      /Could not reach the Kore UI registry at http:\/\/127\.0\.0\.1:\d+ \(ECONNREFUSED\)/
    )
    await assert.fileNotExists(`${VIEWS}/form-field.edge`)
    assertKeyNeverPrinted(assert, command)
    registry = await startMockRegistry() // for the teardown
  })

  test('refuses registry paths that escape the target directories', async ({ fs, assert }) => {
    process.env.KORE_LICENSE_KEY = VALID_KEY
    const ace = await makeAce(fs.baseUrl)
    const command = await ace.create(KoreAdd, ['stat'])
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
