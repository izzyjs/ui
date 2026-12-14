/*
 * Hand-written commands loader consumed by `adonisrc.ts` → `commands: [() => import('@izzyjs/ui/commands')]`.
 */
import type { CommandMetaData } from '@adonisjs/core/types/ace'

const loaders: Record<string, () => Promise<{ default: any }>> = {
  'ui:add': () => import('./ui_add.js'),
  'ui:login': () => import('./ui_login.js'),
  'ui:logout': () => import('./ui_logout.js'),
  'ui:migrate': () => import('./ui_migrate.js'),
  'ui:whoami': () => import('./ui_whoami.js'),
}

export async function getMetaData(): Promise<CommandMetaData[]> {
  const metas: CommandMetaData[] = []
  for (const load of Object.values(loaders)) {
    const { default: command } = await load()
    metas.push(command.serialize())
  }
  return metas
}

export async function getCommand(metaData: CommandMetaData) {
  const load = loaders[metaData.commandName]
  if (!load) return null
  const { default: command } = await load()
  return command
}
