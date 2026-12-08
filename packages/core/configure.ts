/*
 * `node ace configure @kore-ui/core`
 */
import type ConfigureCommand from '@adonisjs/core/commands/configure'
import { stubsRoot } from './stubs/main.js'

export const CSS_SNIPPET =
  '@import "@kore-ui/core/css";   /* after @import "tailwindcss"; */\n@source "../views";'
export const JS_SNIPPET = "import '@kore-ui/core/client'"

export async function configure(command: ConfigureCommand) {
  const codemods = await command.createCodemods()

  await codemods.makeUsingStub(stubsRoot, 'config/kore.stub', {})

  await codemods.updateRcFile((rcFile) => {
    rcFile.addProvider('@kore-ui/core/kore_provider')
    rcFile.addCommand('@kore-ui/core/commands')
  })

  const pkgPath = command.app.makePath('package.json')
  let installed: Record<string, string> = {}
  try {
    const { readFile } = await import('node:fs/promises')
    const pkg = JSON.parse(await readFile(pkgPath, 'utf-8'))
    installed = { ...pkg.dependencies, ...pkg.devDependencies }
  } catch {}

  const wanted = [
    { name: 'tailwind-variants', isDevDependency: false },
    { name: 'tailwind-merge', isDevDependency: false },
    { name: '@iconify-json/lucide', isDevDependency: false },
    { name: 'tailwindcss@^4', isDevDependency: true, check: 'tailwindcss' },
  ].filter((dep) => !installed[dep.check ?? dep.name])

  if (wanted.length) {
    await codemods.installPackages(
      wanted.map(({ name, isDevDependency }) => ({ name, isDevDependency }))
    )
  }

  command.logger.info('Add the Kore styles to your CSS entry (e.g. resources/css/app.css):')
  command.logger.log(CSS_SNIPPET)
  command.logger.info('Register the Kore elements in your JS entry (e.g. resources/js/app.js):')
  command.logger.log(JS_SNIPPET)
  command.logger.info(
    'Kore UI Pro: run "node ace kore:login", then "node ace kore:add <name>"; import ./kore/pro.js once from your JS entry.'
  )
}
