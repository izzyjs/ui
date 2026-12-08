/*
 * Hand-written commands loader consumed by `adonisrc.ts` → `commands: [() => import('@izzyjs/ui/commands')]`.
 */
import type { CommandMetaData } from '@adonisjs/core/types/ace'

const loaders: Record<string, () => Promise<{ default: any }>> = {
  'izzy:add': () => import('./izzy_add.js'),
  'izzy:login': () => import('./izzy_login.js'),
  'izzy:logout': () => import('./izzy_logout.js'),
  'izzy:whoami': () => import('./izzy_whoami.js'),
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
