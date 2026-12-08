/*
 * Hand-written commands loader consumed by `adonisrc.ts` → `commands: [() => import('@kore-ui/core/commands')]`.
 */
import type { CommandMetaData } from '@adonisjs/core/types/ace'

const loaders: Record<string, () => Promise<{ default: any }>> = {
  'kore:add': () => import('./kore_add.js'),
  'kore:login': () => import('./kore_login.js'),
  'kore:logout': () => import('./kore_logout.js'),
  'kore:whoami': () => import('./kore_whoami.js'),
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
