/*
 * `node ace configure @izzyjs/ui [--stack=livewire|alpine]`
 */
import type ConfigureCommand from '@adonisjs/core/commands/configure'
import { stubsRoot } from './stubs/main.js'
import { STACKS, type IzzyStack } from './src/define_config.js'

export { STACKS }

export const CSS_SNIPPET =
  '@import "@izzyjs/ui/css";   /* after @import "tailwindcss"; */\n@source "../views";'

export const JS_SNIPPETS: Record<IzzyStack, string> = {
  livewire:
    "import '@izzyjs/ui/client'   // Alpine comes with Livewire: do not install or start it",
  alpine: [
    "import Alpine from 'alpinejs'",
    "import '@izzyjs/ui/client'",
    '',
    'window.Alpine = Alpine',
    'Alpine.start()',
  ].join('\n'),
}

/**
 * @deprecated use `JS_SNIPPETS[stack]`
 */
export const JS_SNIPPET = "import '@izzyjs/ui/client'"

function isStack(value: unknown): value is IzzyStack {
  return typeof value === 'string' && (STACKS as readonly string[]).includes(value)
}

/**
 * Reads `--stack` or asks for it. Without a TTY (CI), falls back to "alpine",
 * unless adonisjs-livewire is already installed.
 */
async function resolveStack(
  command: ConfigureCommand,
  installed: Record<string, string>
): Promise<IzzyStack | null> {
  const flag = command.parsedFlags?.stack
  if (flag !== undefined) {
    if (isStack(flag)) return flag
    command.logger.error(`Invalid --stack "${flag}". Use one of: ${STACKS.join(', ')}`)
    command.exitCode = 1
    return null
  }

  const detected: IzzyStack = installed['adonisjs-livewire'] ? 'livewire' : 'alpine'
  return command.prompt.choice(
    'Which stack does this app use?',
    [
      { name: 'livewire', message: 'Livewire (adonisjs-livewire, with its bundled Alpine.js)' },
      { name: 'alpine', message: 'Alpine.js only (no Livewire)' },
    ],
    { default: detected }
  ) as Promise<IzzyStack>
}

export async function configure(command: ConfigureCommand) {
  const pkgPath = command.app.makePath('package.json')
  let installed: Record<string, string> = {}
  try {
    const { readFile } = await import('node:fs/promises')
    const pkg = JSON.parse(await readFile(pkgPath, 'utf-8'))
    installed = { ...pkg.dependencies, ...pkg.devDependencies }
  } catch {}

  const stack = await resolveStack(command, installed)
  if (!stack) return

  const codemods = await command.createCodemods()

  await codemods.makeUsingStub(stubsRoot, 'config/ui.stub', { stack })

  await codemods.updateRcFile((rcFile) => {
    rcFile.addProvider('@izzyjs/ui/ui_provider')
    rcFile.addCommand('@izzyjs/ui/commands')
  })

  const wanted = [
    { name: 'tailwind-variants', isDevDependency: false },
    { name: 'tailwind-merge', isDevDependency: false },
    { name: '@iconify-json/lucide', isDevDependency: false },
    { name: 'tailwindcss@^4', isDevDependency: true, check: 'tailwindcss' },
    ...(stack === 'livewire'
      ? [{ name: 'adonisjs-livewire', isDevDependency: false }]
      : [{ name: 'alpinejs', isDevDependency: false }]),
  ].filter((dep) => !installed[dep.check ?? dep.name])

  if (wanted.length) {
    await codemods.installPackages(
      wanted.map(({ name, isDevDependency }) => ({ name, isDevDependency }))
    )
  }

  /*
   * Livewire was just installed: run its own configure hook (config/livewire.ts,
   * providers, commands). If that is not possible, tell the user how to do it.
   */
  if (stack === 'livewire' && !installed['adonisjs-livewire']) {
    const kernel = (command as any).kernel
    try {
      if (!kernel?.exec) throw new Error('no kernel')
      const child = await kernel.exec('configure', ['adonisjs-livewire'])
      if (child?.exitCode) throw new Error('configure failed')
    } catch {
      command.logger.warning('Finish the Livewire setup with: node ace configure adonisjs-livewire')
    }
  }

  command.logger.info('Add the Izzy styles to your CSS entry (e.g. resources/css/app.css):')
  command.logger.log(CSS_SNIPPET)
  command.logger.info('Register the Izzy elements in your JS entry (e.g. resources/js/app.js):')
  command.logger.log(JS_SNIPPETS[stack])
  if (stack === 'livewire') {
    command.logger.info(
      'Keep @livewireStyles and @livewireScripts in your layout (see the adonisjs-livewire docs).'
    )
  }
  command.logger.info(
    'Izzy UI Pro: run "node ace ui:login", then "node ace ui:add <name>"; import ./izzy/pro.js once from your JS entry.'
  )
}
