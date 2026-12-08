/*
 * `node ace configure @izzyjs/ui`
 */
import type ConfigureCommand from '@adonisjs/core/commands/configure'
import { stubsRoot } from './stubs/main.js'

export const CSS_SNIPPET =
  '@import "@izzyjs/ui/css";   /* after @import "tailwindcss"; */\n@source "../views";'
export const JS_SNIPPET = "import '@izzyjs/ui/client'"

export async function configure(command: ConfigureCommand) {
  const codemods = await command.createCodemods()

  await codemods.makeUsingStub(stubsRoot, 'config/izzy.stub', {})

  await codemods.updateRcFile((rcFile) => {
    rcFile.addProvider('@izzyjs/ui/izzy_provider')
    rcFile.addCommand('@izzyjs/ui/commands')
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

  command.logger.info('Add the Izzy styles to your CSS entry (e.g. resources/css/app.css):')
  command.logger.log(CSS_SNIPPET)
  command.logger.info('Register the Izzy elements in your JS entry (e.g. resources/js/app.js):')
  command.logger.log(JS_SNIPPET)
  command.logger.info(
    'Izzy UI Pro: run "node ace izzy:login", then "node ace izzy:add <name>"; import ./izzy/pro.js once from your JS entry.'
  )
}
